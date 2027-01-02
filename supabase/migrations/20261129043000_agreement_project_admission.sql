-- Local candidate: private until all direct mutation paths share admission.
begin;
create function public.mfh_set_agreement_project(
 p_owner uuid, p_agreement uuid, p_project uuid, p_expected_updated_at timestamptz
) returns public.workspace_agreements
language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare
 capacity record;
 mapping public.workspace_agreements;
 project public.workspace_projects;
 was_linked boolean;
 after_used bigint;
begin
 select * into capacity from public.mfh_lock_job_capacity(p_owner);
 -- Same owner lock serializes lifecycle and mapping operations.
 if p_project is not null then
  select * into project from public.workspace_projects
   where id=p_project and owner_id=p_owner for update;
  if not found then raise exception 'Project unavailable' using errcode='42501'; end if;
 end if;
 perform 1 from public.sow_documents where id=p_agreement and user_id=p_owner for update;
 if not found then raise exception 'Agreement unavailable' using errcode='42501'; end if;
 select * into mapping from public.workspace_agreements
  where agreement_id=p_agreement and owner_id=p_owner for update;
 was_linked := found;
 if (was_linked and (p_expected_updated_at is null or mapping.updated_at is distinct from p_expected_updated_at))
    or (not was_linked and p_expected_updated_at is not null) then
  raise exception 'Agreement link changed; reload before updating' using errcode='40001';
 end if;
 -- Existing terminal links may be read/replayed, but never newly attached.
 if was_linked and mapping.project_id=p_project then return mapping; end if;
 if not was_linked and p_project is null then return null; end if;
 if p_project is not null and project.status in ('completed','cancelled') then
  raise exception 'Reopen this project before linking new work' using errcode='P0001';
 end if;
 after_used := capacity.used_jobs
  - case when not was_linked then 1 else 0 end
  + case when p_project is null then 1 else 0 end;
 if capacity.job_limit is not null and after_used > capacity.job_limit and after_used > capacity.used_jobs then
  raise exception 'Starter supports one unfinished job. Complete or cancel another job before unlinking this agreement.' using errcode='P0001';
 end if;
 if p_project is null then
  delete from public.workspace_agreements where id=mapping.id and owner_id=p_owner;
  return null;
 elsif was_linked then
  update public.workspace_agreements set project_id=p_project
   where id=mapping.id and owner_id=p_owner returning * into mapping;
 else
  insert into public.workspace_agreements(owner_id,agreement_id,project_id)
   values(p_owner,p_agreement,p_project) returning * into mapping;
 end if;
 return mapping;
end;
$$;
revoke all on function public.mfh_set_agreement_project(uuid,uuid,uuid,timestamptz)
 from public,anon,authenticated,service_role;
commit;
