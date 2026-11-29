-- Candidate only. Private operation until ALL admission paths are integrated.
begin;
alter table public.workspace_projects drop constraint workspace_projects_status_check;
alter table public.workspace_projects add constraint workspace_projects_status_check
 check (status in ('active','archived','completed','cancelled'));

create function public.mfh_transition_project(
 p_owner uuid, p_project uuid, p_expected_updated_at timestamptz, p_status text
) returns public.workspace_projects
language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare
 capacity record;
 project public.workspace_projects;
 after_used bigint;
begin
 if p_status is null or p_status not in ('active','archived','completed','cancelled') then
  raise exception 'Invalid project status' using errcode='22023';
 end if;
 -- Lock owner/profile BEFORE project to match every future admission operation.
 select * into capacity from public.mfh_lock_job_capacity(p_owner);
 select * into project from public.workspace_projects
  where id=p_project and owner_id=p_owner for update;
 if not found then raise exception 'Project unavailable' using errcode='42501'; end if;
 if p_expected_updated_at is null or project.updated_at is distinct from p_expected_updated_at then
  raise exception 'Project changed; reload before updating' using errcode='40001';
 end if;
 -- Replay does not bump version or consume another slot.
 if project.status=p_status then return project; end if;
 after_used := capacity.used_jobs
  - case when project.status in ('active','archived') then 1 else 0 end
  + case when p_status in ('active','archived') then 1 else 0 end;
 -- Existing excess usage may be reduced or maintained, never increased.
 if capacity.job_limit is not null and after_used > capacity.job_limit
    and after_used > capacity.used_jobs then
  raise exception 'Starter supports one unfinished job. Complete or cancel another job before reopening this project.'
   using errcode='P0001';
 end if;
 update public.workspace_projects set status=p_status
  where id=p_project and owner_id=p_owner returning * into project;
 return project;
end;
$$;
revoke all on function public.mfh_transition_project(uuid,uuid,timestamptz,text)
 from public,anon,authenticated,service_role;
commit;
