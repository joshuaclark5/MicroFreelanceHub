-- LOCAL CANDIDATE. Do not release independently of atomic agreement admission.
-- Enforce project/mapping REST paths as well as private operations. Existing
-- RLS, composite ownership FKs and server-managed integer versions stay intact.
begin;
create function public.mfh_guard_workspace_job_capacity() returns trigger
language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare
 actor uuid;
 capacity record;
 delta bigint := 0;
 destination_status text;
begin
 if tg_op='DELETE' then actor:=old.owner_id; else actor:=new.owner_id; end if;
 if tg_op='UPDATE' and new.owner_id is distinct from old.owner_id then
  raise exception 'Workspace ownership is immutable' using errcode='42501';
 end if;
 if current_setting('role') in ('anon','authenticated') and actor is distinct from auth.uid() then
  raise exception 'Job owner must match authenticated account' using errcode='42501';
 end if;
 -- A REST UPDATE/DELETE may already hold a tuple lock. Never wait for an owner
 -- lock held by an owner-first RPC that may need that tuple: fail/retry instead.
 -- Reentrant acquisition by an owner-first operation succeeds immediately.
 if not pg_try_advisory_xact_lock(hashtextextended('saved-agreements:'||actor::text,0)) then
  raise exception 'Workspace is changing; retry the operation' using errcode='40001';
 end if;
 select * into capacity from public.mfh_lock_job_capacity(actor);
 if tg_table_name='workspace_projects' then
  if tg_op='INSERT' then
   delta:=case when new.status in ('active','archived') then 1 else 0 end;
  elsif tg_op='UPDATE' then
   delta:=case when new.status in ('active','archived') then 1 else 0 end
    -case when old.status in ('active','archived') then 1 else 0 end;
  end if;
  -- DELETE cannot strand mappings: the existing restrictive FK is retained.
 else
  if tg_op='UPDATE' and new.agreement_id is distinct from old.agreement_id then
   raise exception 'Agreement link identity is immutable' using errcode='42501';
  end if;
  if tg_op='DELETE' then
   -- Cascade after an eligible document deletion does not create a standalone
   -- job. A normal unlink does. Never bypass document/signature retention.
   if exists(select 1 from public.sow_documents where id=old.agreement_id and user_id=actor) then delta:=1; end if;
  elsif tg_op='INSERT' or new.project_id is distinct from old.project_id then
   select status into destination_status from public.workspace_projects where id=new.project_id and owner_id=actor;
   if not found then raise exception 'Project unavailable' using errcode='42501'; end if;
   if destination_status in ('completed','cancelled') then
    raise exception 'Reopen this project before linking new work' using errcode='P0001';
   end if;
   if tg_op='INSERT' then delta:=-1; end if;
  end if;
 end if;
 if capacity.job_limit is not null and delta>0 and capacity.used_jobs+delta>capacity.job_limit then
  raise exception 'Starter supports one unfinished job. Complete or cancel another job before adding work.' using errcode='P0001';
 end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end;
$$;
revoke all on function public.mfh_guard_workspace_job_capacity() from public,anon,authenticated,service_role;
create trigger mfh_job_capacity_guard before insert or update or delete on public.workspace_projects
 for each row execute function public.mfh_guard_workspace_job_capacity();
create trigger mfh_job_capacity_guard before insert or update or delete on public.workspace_agreements
 for each row execute function public.mfh_guard_workspace_job_capacity();
commit;
