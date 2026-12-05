-- Candidate prerequisite only; no capacity trigger enabled by this migration.
-- Preserve the profile's existing paid authority. Missing/stale state must never
-- reinterpret grandfathered access as Starter. Call only from trusted admission
-- code after acquiring the shared owner lock and locking the profile row.
begin;
create function public.mfh_has_current_starter_plan(p_owner uuid) returns boolean
language sql stable security definer set search_path=pg_catalog,public as $$
 select exists (
  select 1 from public.profiles p
  join public.mfh_subscription_state s on s.owner_id=p.id
    and s.subscription_id=p.subscription_id
  where p.id=p_owner and p.is_pro is true and s.plan='starter'
 );
$$;
-- Internal helper, not a user-callable billing lookup or entitlement mutation.
revoke all on function public.mfh_has_current_starter_plan(uuid) from public,anon,authenticated,service_role;
commit;
