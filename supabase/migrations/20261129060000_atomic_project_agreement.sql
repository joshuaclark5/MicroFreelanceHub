-- Install with the complete admission migration set, before client adoption.
begin;
create function public.mfh_create_project_agreement(p_document jsonb, p_project uuid, p_client uuid)
returns public.sow_documents
language plpgsql volatile security invoker set search_path=pg_catalog,public as $$
declare
 owner_id uuid := auth.uid();
 draft public.sow_documents;
 saved public.sow_documents;
 project public.workspace_projects;
begin
 if owner_id is null or p_project is null or p_client is null
    or jsonb_typeof(p_document) is distinct from 'object'
    or (p_document->>'user_id')::uuid is distinct from owner_id then
  raise exception 'Agreement owner must match the authenticated account' using errcode='42501';
 end if;
 if current_setting('transaction_isolation') <> 'read committed' then
  raise exception 'Retry this save with a current transaction' using errcode='40001';
 end if;
 -- Owner-first ordering matches document creation and workspace guards.
 perform pg_advisory_xact_lock(hashtextextended('saved-agreements:'||owner_id::text,0));
 select * into draft from jsonb_populate_record(null::public.sow_documents,p_document);
 if draft.id is null then raise exception 'Retained agreement identity required' using errcode='22023'; end if;
 select * into saved from public.sow_documents where id=draft.id and user_id=owner_id;
 if found then
  -- Never relink or overwrite a saved/signed document during retry recovery.
  if not exists(select 1 from public.workspace_agreements
    where agreement_id=saved.id and workspace_agreements.owner_id=auth.uid() and project_id=p_project) then
   raise exception 'Saved agreement link changed; review it in your workspace' using errcode='40001';
  end if;
  return saved;
 end if;
 select * into project from public.workspace_projects
  where id=p_project and workspace_projects.owner_id=auth.uid() for update;
 if not found or project.client_id is distinct from p_client then
  raise exception 'Project context changed; reload before saving' using errcode='42501';
 end if;
 if project.status in ('completed','cancelled') then
  raise exception 'Reopen this project before adding new work' using errcode='P0001';
 end if;
 -- Explicit creation allowlist: provider state, signatures and financial receipts
 -- cannot be copied from arbitrary JSON. Defaults retain their existing behavior.
 insert into public.sow_documents(id,user_id,client_name,client_data,title,price,
   line_items,deliverables,due_date,dunning_enabled,status,payment_type,payment_schedule_structured)
 values(draft.id,owner_id,draft.client_name,draft.client_data,draft.title,draft.price,
   draft.line_items,draft.deliverables,draft.due_date,coalesce(draft.dunning_enabled,false),
   'Draft',draft.payment_type,draft.payment_schedule_structured) returning * into saved;
 insert into public.workspace_agreements(owner_id,agreement_id,project_id)
  values(auth.uid(),saved.id,p_project);
 return saved;
end;
$$;
revoke all on function public.mfh_create_project_agreement(jsonb,uuid,uuid) from public,anon,service_role;
grant execute on function public.mfh_create_project_agreement(jsonb,uuid,uuid) to authenticated;
commit;
