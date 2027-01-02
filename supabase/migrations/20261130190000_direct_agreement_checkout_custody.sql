begin;

-- Server-owned immutable merchant scope. No existing payments/accounts are migrated.
create table public.agreement_checkout_attempts (
  operation_id uuid primary key default gen_random_uuid(),
  sow_id uuid not null references public.sow_documents(id),
  owner_id uuid not null references auth.users(id),
  merchant_account text not null check (merchant_account ~ '^acct_[A-Za-z0-9]+$'),
  document_version bigint not null check (document_version > 0),
  received_before bigint not null check (received_before >= 0),
  amount_cents bigint not null check (amount_cents > 0),
  currency text not null check (currency = 'usd'),
  livemode boolean not null,
  request jsonb not null check (jsonb_typeof(request) = 'object'),
  session_id text unique check (session_id ~ '^cs_[A-Za-z0-9_]+$'),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  expired_at timestamptz,
  check (not (completed_at is not null and expired_at is not null))
);
create unique index agreement_checkout_one_pending on public.agreement_checkout_attempts(sow_id)
  where completed_at is null and expired_at is null;
alter table public.agreement_checkout_attempts enable row level security;
revoke all on public.agreement_checkout_attempts from public, anon, authenticated;
grant select,insert,update on public.agreement_checkout_attempts to service_role;

create function public.mfh_agreement_checkout_attempt(
  p_sow uuid, p_owner uuid, p_merchant text, p_version bigint, p_received bigint,
  p_amount bigint, p_currency text, p_live boolean, p_request jsonb,
  p_expired_operation uuid default null
) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare
  d public.sow_documents%rowtype;
  a public.agreement_checkout_attempts%rowtype;
  merchant text;
  total bigint;
  due bigint;
  installment bigint;
begin
  select * into d from public.sow_documents where id=p_sow for update;
  if not found or d.user_id is distinct from p_owner or d.document_version is distinct from p_version
    or d.payment_received_cents is distinct from p_received or nullif(d.signed_by,'') is null
    or nullif(d.provider_sign,'') is null or d.payment_type in ('none','monthly')
    or d.status in ('Paid','Cancelled','Canceled') then raise exception 'Agreement changed or not payable'; end if;
  select stripe_account_id into merchant from public.profiles where id=p_owner for share;
  if merchant is null or merchant is distinct from p_merchant then raise exception 'Merchant scope changed'; end if;
  total:=round(d.price::numeric*100)::bigint;
  due:=total-p_received;
  if d.payment_schedule_structured->>'type'='split' or (p_received=0 and d.payment_schedule_structured->>'type' in ('50','fixed')) then
    installment:=round((d.payment_schedule_structured->>'depositAmount')::numeric*100)::bigint;
    if installment is null or installment<=0 or installment>total then raise exception 'Invalid payment schedule'; end if;
    due:=least(due,installment);
  end if;
  if p_amount is null or p_amount<=0 or p_received is null or p_received<0 or due is null or due<=0
    or p_amount<>due or p_currency is distinct from 'usd' or p_live is null
    or p_request is null or jsonb_typeof(p_request)<>'object' or pg_column_size(p_request)>32768 then raise exception 'Invalid checkout snapshot'; end if;
  select * into a from public.agreement_checkout_attempts where sow_id=p_sow and completed_at is null and expired_at is null for update;
  if found and p_expired_operation is not null then
    if a.operation_id=p_expired_operation and a.session_id is not null then
      update public.agreement_checkout_attempts set expired_at=now() where operation_id=a.operation_id;
      a:=null;
    elsif not exists(select 1 from public.agreement_checkout_attempts where operation_id=p_expired_operation and sow_id=p_sow and expired_at is not null) then
      raise exception 'Expired checkout mismatch';
    end if;
  elsif p_expired_operation is not null then
    -- Another concurrent request may already have replaced the expired attempt.
    if not exists(select 1 from public.agreement_checkout_attempts where operation_id=p_expired_operation and sow_id=p_sow and expired_at is not null) then
      raise exception 'Expired checkout unknown';
    end if;
  end if;
  if a.operation_id is null then
    insert into public.agreement_checkout_attempts(sow_id,owner_id,merchant_account,document_version,received_before,amount_cents,currency,livemode,request)
    values(p_sow,p_owner,p_merchant,p_version,p_received,p_amount,p_currency,p_live,p_request) returning * into a;
  end if;
  return to_jsonb(a)||jsonb_build_object('matches',a.owner_id=p_owner and a.merchant_account=p_merchant and a.document_version=p_version
    and a.received_before=p_received and a.amount_cents=p_amount and a.currency=p_currency and a.livemode=p_live and a.request=p_request);
end $$;

create function public.mfh_agreement_checkout_record(p_operation uuid,p_session text,p_merchant text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare a public.agreement_checkout_attempts%rowtype;
begin
  select * into a from public.agreement_checkout_attempts where operation_id=p_operation for update;
  if not found or a.merchant_account is distinct from p_merchant or p_session is null or p_session !~ '^cs_[A-Za-z0-9_]+$'
    or (a.session_id is not null and a.session_id<>p_session) then raise exception 'Checkout ownership conflict'; end if;
  update public.agreement_checkout_attempts set session_id=p_session where operation_id=p_operation returning * into a;
  return to_jsonb(a);
end $$;

create function public.record_direct_agreement_payment(p_operation uuid,p_session text,p_merchant text,p_amount bigint,p_currency text,p_live boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare a public.agreement_checkout_attempts%rowtype; d public.sow_documents%rowtype;
begin
  -- Same document-first lock order as creation and the existing receipt function.
  select * into a from public.agreement_checkout_attempts where operation_id=p_operation;
  if not found then raise exception 'Checkout unknown'; end if;
  select * into d from public.sow_documents where id=a.sow_id for update;
  if not found then raise exception 'Agreement unknown'; end if;
  select * into a from public.agreement_checkout_attempts where operation_id=p_operation for update;
  if a.merchant_account is distinct from p_merchant or a.amount_cents is distinct from p_amount
    or a.currency is distinct from p_currency or a.livemode is distinct from p_live or p_session is null
    or p_session !~ '^cs_[A-Za-z0-9_]+$' or (a.session_id is not null and a.session_id<>p_session)
    or a.expired_at is not null then raise exception 'Receipt ownership conflict'; end if;
  if a.completed_at is null and (d.document_version is distinct from a.document_version or d.user_id is distinct from a.owner_id
    or d.payment_received_cents is distinct from a.received_before or nullif(d.signed_by,'') is null or nullif(d.provider_sign,'') is null) then
    raise exception 'Agreement changed before receipt';
  end if;
  perform public.record_agreement_payment(a.sow_id,p_session,p_amount,p_currency);
  update public.agreement_checkout_attempts set session_id=p_session,completed_at=coalesce(completed_at,now()) where operation_id=p_operation;
end $$;

revoke all on function public.mfh_agreement_checkout_attempt(uuid,uuid,text,bigint,bigint,bigint,text,boolean,jsonb,uuid) from public,anon,authenticated;
revoke all on function public.mfh_agreement_checkout_record(uuid,text,text) from public,anon,authenticated;
revoke all on function public.record_direct_agreement_payment(uuid,text,text,bigint,text,boolean) from public,anon,authenticated;
grant execute on function public.mfh_agreement_checkout_attempt(uuid,uuid,text,bigint,bigint,bigint,text,boolean,jsonb,uuid) to service_role;
grant execute on function public.mfh_agreement_checkout_record(uuid,text,text) to service_role;
grant execute on function public.record_direct_agreement_payment(uuid,text,text,bigint,text,boolean) to service_role;
commit;
