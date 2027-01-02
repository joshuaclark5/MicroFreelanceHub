# Starter lifecycle/mapping concurrency review

Result: PASS in isolated PostgreSQL using a cloned restored staging schema and synthetic fixtures. See `job-admission-concurrency-tests.json`; reproduce with `node scripts/test-job-admission-concurrency.cjs` after starting the existing local rehearsal container.

The leader holds the owner lock and reaches observable `PgSleep` before the contender starts. Independent connections test both orderings of reopen/unlink, competing project reopens, and completion against a new destination link. The waiter sees committed capacity/terminal state and is rejected without deadlock or timeout. Failed mutations preserve the mapping/status, and all agreement JSON remains identical. The temporary clone is dropped in `finally`; the original rehearsal database is untouched.

Existing verified source protections are reused: owner checks, private grants, optimistic versions, current-subscription Starter matching and signed-document retention. No app change occurred, so settled app build/types/browser evidence is reused, not rerun.

This closes the missing **private-operation concurrency** evidence, not AD02 or production readiness. Generic workspace REST writes still bypass these private operations. Agreement creation still inserts before separately linking a project; integrating a quota check on standalone insert alone would incorrectly reject new documents for an existing job at capacity. Required next packet: one transactional project-bound save and all project/mapping mutation entry points under shared admission, retaining REST integer version preconditions (private helpers currently accept timestamps). Do not expose helpers or install a partial one-job guard before this integration and affected tests. Hosted recovery/concurrency, UI lifecycle acceptance and exact deployment remain pending.

No hosted writes, customer data, billing, entitlements, Stripe keys, advertising or spending changed. Launch remains 3/12; $200 total ceiling and launch hold unchanged.
