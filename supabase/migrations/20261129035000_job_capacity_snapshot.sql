-- Private admission building block only. No trigger or public RPC is enabled.
begin;
create function public.mfh_lock_job_capacity(p_owner uuid)
returns table(used_jobs bigint, job_limit bigint)
language plpgsql volatile security definer set search_path=pg_catalog,public as $$
begin
 if p_owner is null then
  raise exception 'Job owner required' using errcode='42501';
 end if;
 if current_setting('role') in ('anon','authenticated') and
    p_owner is distinct from auth.uid() then
  raise exception 'Job owner must match authenticated account' using errcode='42501';
 end if;
 if current_setting('transaction_isolation') <> 'read committed' then
  raise exception 'Job admission requires read committed isolation' using errcode='40001';
 end if;
 -- Identical lock/order to saved-agreement admission. Call BEFORE any project,
 -- mapping or agreement mutation; hold through the entire logical operation.
 perform pg_advisory_xact_lock(hashtextextended('saved-agreements:'||p_owner::text,0));
 perform 1 from public.profiles where id=p_owner for update;
 if not found then raise exception 'Job owner unavailable' using errcode='42501'; end if;
 return query select
  (select count(*) from public.workspace_projects p
   where p.owner_id=p_owner and p.status not in ('completed','cancelled')) +
  (select count(*) from public.sow_documents d
   where d.user_id=p_owner and not exists
    (select 1 from public.workspace_agreements a
     where a.agreement_id=d.id and a.owner_id=p_owner)),
  case when public.mfh_has_current_starter_plan(p_owner) then 1::bigint else null::bigint end;
 -- Archive, signatures and payment/deposit state do NOT complete a job.
 -- Terminal project states require a separate lifecycle migration/integration.
 -- NULL limit means this helper imposes no Starter restriction, not Free access.
end;
$$;
revoke all on function public.mfh_lock_job_capacity(uuid) from public,anon,authenticated,service_role;
commit;
