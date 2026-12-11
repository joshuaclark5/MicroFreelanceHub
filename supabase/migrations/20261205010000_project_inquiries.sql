-- Standalone inquiry links: no appointment, client, paid project or marketing opt-in is created on submission.
begin;
create table public.workspace_inquiry_links (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id),
 intake_id uuid not null, publish_operation uuid not null,
 handle text not null unique default replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),
 form_snapshot jsonb not null, title text not null, active boolean not null default true, created_at timestamptz not null default clock_timestamp(),
 unique(id,owner_id), unique(owner_id,publish_operation),
 foreign key(intake_id,owner_id) references public.workspace_scheduling_intakes(id,owner_id)
);
create unique index workspace_inquiry_live_intake on public.workspace_inquiry_links(owner_id,intake_id) where active;
create table public.workspace_inquiries (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id), link_id uuid not null, operation_id uuid not null,
 name text not null, email text not null, brief text not null, answers jsonb not null, form_snapshot jsonb not null,
 created_at timestamptz not null default clock_timestamp(), status text not null default 'new',
 opportunity_id uuid, accepted_client uuid, accepted_title text, accepted_at timestamptz,
 unique(link_id,operation_id),
 foreign key(link_id,owner_id) references public.workspace_inquiry_links(id,owner_id),
 foreign key(opportunity_id,owner_id) references public.workspace_crm_opportunities(id,owner_id),
 check((status='new' and opportunity_id is null and accepted_client is null and accepted_title is null and accepted_at is null)
    or (status='accepted' and opportunity_id is not null and accepted_client is not null and accepted_title is not null and accepted_at is not null))
);
create index workspace_inquiry_received on public.workspace_inquiries(owner_id,created_at desc,id);
create index workspace_inquiry_link_count on public.workspace_inquiries(link_id,created_at desc);
create table public.workspace_inquiry_limits(
 link_id uuid not null references public.workspace_inquiry_links(id), bucket text not null,
 expires_at timestamptz not null, hits int not null check(hits>=1), primary key(link_id,bucket)
);

alter table public.workspace_inquiry_links enable row level security;
alter table public.workspace_inquiry_links force row level security;
alter table public.workspace_inquiries enable row level security;
alter table public.workspace_inquiries force row level security;
alter table public.workspace_inquiry_limits enable row level security;
alter table public.workspace_inquiry_limits force row level security;
revoke all on public.workspace_inquiry_links,public.workspace_inquiries,public.workspace_inquiry_limits from public,anon,authenticated,service_role;
grant select on public.workspace_inquiry_links,public.workspace_inquiries to authenticated;
create policy inquiry_links_owner_read on public.workspace_inquiry_links for select to authenticated using(owner_id=(select auth.uid()));
create policy inquiries_owner_read on public.workspace_inquiries for select to authenticated using(owner_id=(select auth.uid()));

-- Standalone inquiry consent is not scheduling consent. The link and each submission
-- pin the public definition, so future policy edits cannot change what either party saw.
create function public.workspace_inquiry_preview(intake_id uuid) returns jsonb
language plpgsql stable security invoker set search_path=pg_catalog,public as $$
declare preview jsonb;
begin
 if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
 select jsonb_build_object('title',i.title,'fields',i.fields,'version',i.version,'consentVersion',1,'consent',
   'I agree to share my name, reply email and project details with the business that shared this form so it can review and respond to this inquiry.')
 into preview from public.workspace_scheduling_intakes i where i.id=$1 and i.owner_id=auth.uid();
 if not found then raise exception 'Form unavailable' using errcode='P0002'; end if;
 return preview;
end $$;

create function public.workspace_inquiry_snapshot_guard() returns trigger
language plpgsql set search_path=pg_catalog,public as $$
begin
 if old.form_snapshot is distinct from new.form_snapshot then raise exception 'Published inquiry snapshots cannot be rewritten' using errcode='23514'; end if;
 return new;
end $$;
create trigger inquiry_link_snapshot_guard before update on public.workspace_inquiry_links for each row execute function public.workspace_inquiry_snapshot_guard();
create trigger inquiry_receipt_snapshot_guard before update on public.workspace_inquiries for each row execute function public.workspace_inquiry_snapshot_guard();
revoke all on function public.workspace_inquiry_snapshot_guard() from public,anon,authenticated,service_role;

create function public.workspace_inquiry_manage(payload jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public as $$
declare actor uuid:=auth.uid(); action text:=payload->>'action'; keys text[];
 preview jsonb; link public.workspace_inquiry_links; inquiry public.workspace_inquiries;
 chosen uuid; summary text; result jsonb;
begin
 if actor is null then raise exception 'Sign in required' using errcode='42501'; end if;
 if jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>4096 then raise exception 'Invalid input' using errcode='22023'; end if;
 if payload->>'expectedActorId' is distinct from actor::text then raise exception 'Account changed' using errcode='40001'; end if;
 keys:=array['action','expectedActorId']||case action when 'publish' then array['intakeId','operationId','expectedVersion','consentVersion'] when 'disable' then array['linkId'] when 'accept' then array['inquiryId','clientId','title'] else array[]::text[] end;
 if not(payload ?& keys) or (payload-keys)<>'{}'::jsonb or exists(select 1 from jsonb_each(payload) where jsonb_typeof(value)<>case when key in ('expectedVersion','consentVersion') then 'number' else 'string' end) then raise exception 'Invalid fields' using errcode='22023'; end if;
 if action='publish' then
   perform pg_advisory_xact_lock(hashtextextended('inquiry-publish:'||actor::text,0));
   select * into link from public.workspace_inquiry_links where owner_id=actor and publish_operation=(payload->>'operationId')::uuid;
   if found then
     if link.intake_id<>(payload->>'intakeId')::uuid or link.form_snapshot->'version' is distinct from payload->'expectedVersion'
       or link.form_snapshot->'consentVersion' is distinct from payload->'consentVersion' then raise exception 'Operation changed' using errcode='40001'; end if;
   else
     preview:=public.workspace_inquiry_preview((payload->>'intakeId')::uuid);
     if preview->'version' is distinct from payload->'expectedVersion' or preview->'consentVersion' is distinct from payload->'consentVersion' then
       raise exception 'Preview changed; review the current form' using errcode='40001';
     end if;
     insert into public.workspace_inquiry_links(owner_id,intake_id,publish_operation,title,form_snapshot)
       values(actor,(payload->>'intakeId')::uuid,(payload->>'operationId')::uuid,preview->>'title',preview) returning * into link;
   end if;
   return jsonb_build_object('id',link.id,'handle',link.handle,'active',link.active);
 elsif action='disable' then
   update public.workspace_inquiry_links set active=false where id=(payload->>'linkId')::uuid and owner_id=actor returning * into link;
   if not found then raise exception 'Link unavailable' using errcode='P0002'; end if;
   return jsonb_build_object('id',link.id,'active',false);
 elsif action='accept' then
   chosen:=(payload->>'clientId')::uuid; summary:=btrim(payload->>'title');
   if length(summary) not between 1 and 160 then raise exception 'Invalid title' using errcode='22023'; end if;
   select * into inquiry from public.workspace_inquiries where id=(payload->>'inquiryId')::uuid and owner_id=actor for update;
   if not found then raise exception 'Inquiry unavailable' using errcode='P0002'; end if;
   if inquiry.status='accepted' then
     if inquiry.accepted_client<>chosen or inquiry.accepted_title<>summary then raise exception 'Already accepted with other details' using errcode='40001'; end if;
     return jsonb_build_object('opportunity_id',inquiry.opportunity_id,'status','accepted');
   end if;
   -- Existing CRM action checks client ownership, creates one opportunity & its history atomically.
   result:=public.workspace_crm_mutate(jsonb_build_object('action','create','expectedActorId',actor,'operationId',gen_random_uuid(),
       'record',jsonb_build_object('clientId',chosen,'title',summary,'stage','lead','amountMinor',null,'currency','USD',
                                  'expectedClose',null,'followUp',null,'reason','')));
   update public.workspace_inquiries set status='accepted',opportunity_id=(result->>'id')::uuid,accepted_client=chosen,accepted_title=summary,accepted_at=clock_timestamp()
    where id=inquiry.id;
   return jsonb_build_object('opportunity_id',result->>'id','status','accepted');
 end if;
 raise exception 'Unsupported action' using errcode='22023';
end $$;

-- Bounded row growth: a full link-wide bucket rejects before creating any new identity bucket.
create function public.public_inquiry_throttle(handle text,identity_hash text,writing boolean) returns boolean
language plpgsql security definer set search_path=pg_catalog,public as $$
declare target uuid; key text; prefix text; cap integer; moment timestamptz; until_at timestamptz; n integer;
begin
 if handle is null or handle!~'^[a-f0-9]{64}$' or identity_hash is null or identity_hash!~'^[a-f0-9]{64}$' or writing is null then return false; end if;
 select l.id into target from public.workspace_inquiry_links l where l.handle=$1 and l.active;
 if not found then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended('inquiry-rate:'||target::text,0));
 moment:=clock_timestamp(); prefix:=case when writing then 'w:' else 'r:' end;
 delete from public.workspace_inquiry_limits where link_id=target and expires_at<=moment;
 until_at:=moment+case when writing then interval '1 hour' else interval '1 minute' end;
 foreach key in array array[prefix||'all',prefix||identity_hash] loop
   cap:=case when writing then case when key=prefix||'all' then 60 else 10 end else case when key=prefix||'all' then 120 else 30 end end;
   insert into public.workspace_inquiry_limits as s(link_id,bucket,expires_at,hits) values(target,key,until_at,1)
    on conflict(link_id,bucket) do update set hits=s.hits+1 where s.hits<cap returning hits into n;
   if not found then return false; end if;
 end loop;
 return true;
end $$;

create function public.public_inquiry_service(handle text,payload jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public as $$
declare link public.workspace_inquiry_links; submitted public.workspace_inquiries;
 snapshot jsonb; keys text[]:=array['operationId','version','consentVersion','name','email','brief','answers','consented'];
 q jsonb; a jsonb; n text; e text; b text; operation uuid;
begin
 if payload is null then
   select * into link from public.workspace_inquiry_links l where l.handle=$1 and l.active;
 else
   -- Serializes duplicate recovery, rate-cap admission and disable versus a new submission.
   select * into link from public.workspace_inquiry_links l where l.handle=$1 and l.active for update;
 end if;
 if not found then raise exception 'Link unavailable' using errcode='P0002'; end if;
 snapshot:=link.form_snapshot;
 if payload is null then return snapshot; end if;
 if jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>100000 or not(payload ?& keys)
    or (payload-keys)<>'{}'::jsonb or jsonb_typeof(payload->'operationId') is distinct from 'string'
    or jsonb_typeof(payload->'name') is distinct from 'string' or jsonb_typeof(payload->'email') is distinct from 'string'
    or jsonb_typeof(payload->'brief') is distinct from 'string' or jsonb_typeof(payload->'answers') is distinct from 'object'
    or payload->'consented' is distinct from 'true'::jsonb then raise exception 'Invalid submission' using errcode='22023'; end if;
 if payload->'version' is distinct from snapshot->'version' or payload->'consentVersion' is distinct from snapshot->'consentVersion' then raise exception 'Form changed' using errcode='40001'; end if;
 operation:=(payload->>'operationId')::uuid; n:=btrim(payload->>'name'); e:=btrim(payload->>'email'); b:=btrim(payload->>'brief'); a:=payload->'answers';
 if length(n) not between 1 and 160 or length(e)>254 or e!~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or length(b) not between 1 and 2000 then raise exception 'Invalid submission' using errcode='22023'; end if;
 if exists(select 1 from jsonb_each(a) v where jsonb_typeof(v.value)<>'string' or length(a->>v.key)>2000
           or not exists(select 1 from jsonb_array_elements(snapshot->'fields') f where f->>'id'=v.key)) then raise exception 'Invalid answers' using errcode='22023'; end if;
 for q in select value from jsonb_array_elements(snapshot->'fields') loop
   if (q->>'required')::boolean and coalesce(a->>(q->>'id'),'') !~ '[^[:space:]]' then raise exception 'Missing answer' using errcode='22023'; end if;
 end loop;
 if n !~ '[^[:space:]]' or b !~ '[^[:space:]]' then raise exception 'Missing text' using errcode='22023'; end if;
 select * into submitted from public.workspace_inquiries where link_id=link.id and operation_id=operation;
 if found then
   if (submitted.name,submitted.email,submitted.brief,submitted.answers) is distinct from (n,e,b,a) then raise exception 'Operation changed' using errcode='40001'; end if;
 else
   if (select count(*) from public.workspace_inquiries where link_id=link.id and created_at>=clock_timestamp()-interval '1 hour')>=30 then raise exception 'Try later' using errcode='53300'; end if;
   insert into public.workspace_inquiries(owner_id,link_id,operation_id,name,email,brief,answers,form_snapshot)
     values(link.owner_id,link.id,operation,n,e,b,a,snapshot);
 end if;
 return jsonb_build_object('received',true);
end $$;

revoke all on function public.workspace_inquiry_preview(uuid),public.workspace_inquiry_manage(jsonb),public.public_inquiry_service(text,jsonb),public.public_inquiry_throttle(text,text,boolean)
 from public,anon,authenticated,service_role;
grant execute on function public.workspace_inquiry_preview(uuid),public.workspace_inquiry_manage(jsonb) to authenticated;
grant execute on function public.public_inquiry_service(text,jsonb),public.public_inquiry_throttle(text,text,boolean) to service_role;
commit;
