-- Local candidate; release together with atomic project-bound save adoption.
-- The existing BEFORE guard obtains the owner lock and preserves Free limits.
-- Check Starter at transaction end so an atomic document+link is one job.
begin;
do $$ begin
 if not exists(select 1 from pg_trigger where tgrelid='public.sow_documents'::regclass
   and tgname='guard_saved_agreement_limit' and tgenabled='O' and not tgisinternal) then
  raise exception 'Install the owner-serialized saved-agreement guard first';
 end if;
end $$;
create function public.mfh_guard_new_agreement_job() returns trigger
language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare capacity record;
begin
 if new.user_id is null then return null; end if;
 -- Deleted-in-transaction or project-linked documents add no standalone job.
 if not exists(select 1 from public.sow_documents where id=new.id and user_id=new.user_id)
    or exists(select 1 from public.workspace_agreements where agreement_id=new.id and owner_id=new.user_id) then
  return null;
 end if;
 select * into capacity from public.mfh_lock_job_capacity(new.user_id);
 if capacity.job_limit is not null and capacity.used_jobs>capacity.job_limit then
  raise exception 'Starter supports one unfinished job. Complete or cancel another job before adding work.' using errcode='P0001';
 end if;
 return null;
end;
$$;
revoke all on function public.mfh_guard_new_agreement_job() from public,anon,authenticated,service_role;
create constraint trigger mfh_new_agreement_job_guard after insert on public.sow_documents
 deferrable initially deferred for each row execute function public.mfh_guard_new_agreement_job();
commit;
