# One-time project payment correction ? staged, not live

The real parent TEST provider proof found destination-charge processing costs of $6.40 versus a $2 MFH fee on a $50/$150 job. Merchant-scoped direct TEST charges preserve MFH's 1% fee and deduct processor fees from the merchant. This is provider evidence, not profitability or deployed acceptance.

## Compatibility and custody

- Only one-time project payments are eligible. Existing destination sessions and monthly agreements/subscriptions keep their original scope. No customer/account/subscription migration.
- A service-only SQL attempt binds immutable document version, owner, merchant, amount, previous receipts, provider environment and request. Concurrent callers reuse the operation and Stripe idempotency key. Expired checkouts rotate only after scoped provider readback. Ambiguous creation older than 23 hours stops for reconciliation.
- Signed connected-account events require immutable operation/account custody and authoritative scoped Checkout retrieval; browser confirmation requires recipient/owner RLS before any provider access. Receipt replay is atomic.
- Live direct charges accept Standard merchants only; legacy Custom is permitted solely for TEST proof. No live account conversion.

## Mandatory rollout gates

1. Vercel owner completes normal reauthentication; correct Preview-only Supabase key, exact redeployment and affected app acceptance. No challenge bypass.
2. Install the new custody migration through fresh recovery/rehearsal and staging acceptance. The existing eight-migration production packet does NOT include this ninth migration; do not submit it as sufficient.
3. Verify the intended parent platform and connected merchant in TEST and deployed configuration. Configure a Connect TEST endpoint with checkout.session.completed and checkout.session.async_payment_succeeded, install its own signing secret securely, and verify real delivered events including retries. Preserve existing platform subscription endpoint and secret.
4. Run hosted authenticated owner/recipient checkout, deposit/balance, duplicate/retry and full/partial refund/account-scoped provider reconciliation. Complete merchant/customer totals and operator refund evidence. Local/provider tests do not replace this.
5. Review exact diff, build/types, migration readback/data preservation, explicit environment mapping, exact deployment and live affected checks before declaring release.

## Switch / rollback

Before first rollout the flag is absent and legacy one-time checkout remains unchanged. Enable only with MFH_DIRECT_AGREEMENT_PAYMENTS=enabled plus STRIPE_CONNECT_WEBHOOK_SECRET after the gates above. Enabled without a signing secret fails closed, never silently falls back to destination charging.

After any direct checkout exists, pause with MFH_DIRECT_AGREEMENT_PAYMENTS=paused. Do NOT unset the flag, remove Connect signing secret, or roll code back to legacy-only checkout: doing so could open a second destination payment while a direct checkout remains payable. Keep confirmations/webhooks/custody active and reconcile or expire every open attempt in its immutable account before considering rollback. Never drop receipt/custody data after payment activity. Paused blocks new one-time checkout while preserving confirmations and existing subscription handling.

## Evidence boundaries

Actual local PGlite SQL + helpers + signed webhook/confirmation tests pass. A separate full-schema, network-isolated recovery-clone test now proves four overlapping independent PostgreSQL backend pairs: checkout creation, expiry replacement, deposit replay and balance replay. Conflicting amounts and browser custody access are denied. See artifacts/direct-payment-postgres-concurrency.json. This is not hosted or provider-event delivery acceptance. Actual Stripe TEST Checkout create/retry/scoped-read/expired rotation passed, both sessions expired without payment. Independent provider direct-charge/payment/refund financial proof is retained separately; not the app's full hosted journey. All production financial behavior unchanged.
