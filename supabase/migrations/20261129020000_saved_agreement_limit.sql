-- Candidate only: rehearse against deployed schema before installation.
-- All inserts (editor, import, duplicate, API) share the same owner lock.
begin;
create function public.guard_saved_agreement_limit() returns trigger
language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare paid boolean;
begin
 if tg_op='UPDATE' then
  if new.user_id is distinct from old.user_id then
   raise exception 'Agreement ownership cannot be reassigned' using errcode='42501';
  end if;
  return new;
 end if;
 -- Check browser ownership before privileged counting; do not disclose another
 -- owner's quota through a trigger error before RLS checks the insert.
 if current_setting('role') in ('anon','authenticated') and
    (auth.uid() is null or new.user_id is distinct from auth.uid()) then
  raise exception 'Agreement owner must match the authenticated account' using errcode='42501';
 end if;
 -- Only trusted system-template writes may have no owner.
 if new.user_id is null then return new; end if;
 -- A waiting READ COMMITTED transaction must count the preceding commit.
 -- Refuse snapshot isolation rather than enforce against a stale count.
 if current_setting('transaction_isolation') <> 'read committed' then
  raise exception 'Agreement creation requires read committed isolation' using errcode='40001';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('saved-agreements:'||new.user_id::text,0));
 select is_pro into paid from public.profiles where id=new.user_id for update;
 -- Keep primary-key retry semantics even at quota. Never overwrite the record.
 if exists(select 1 from public.sow_documents where id=new.id and user_id=new.user_id) then
  return new;
 end if;
 if not coalesce(paid,false) and
    (select count(*) from public.sow_documents where user_id=new.user_id)>=3 then
  raise exception 'Free includes three currently saved agreements, including drafts and archives. Delete an eligible agreement or upgrade to save another.' using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function public.guard_saved_agreement_limit() from public,anon,authenticated;
create trigger guard_saved_agreement_limit before insert or update of user_id on public.sow_documents
 for each row execute function public.guard_saved_agreement_limit();
commit;
