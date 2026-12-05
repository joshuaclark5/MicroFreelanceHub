# Direct workspace admission candidate — 2026-11-29

## Result
Local-only migration `20261129051000_workspace_job_guards.sql` covers direct project INSERT/UPDATE/DELETE and agreement-mapping INSERT/UPDATE/DELETE, not just private helpers. Existing ownership RLS/composite FKs, timestamp guards and integer version advancement are unchanged. Starter excess usage may be maintained/reduced, never increased. New terminal-project links and mapping agreement-identity swaps are rejected. Eligible agreement deletion still cascades its mapping without falsely counting a new standalone job.

## Verification
`node scripts/test-workspace-job-guards.cjs` PASS against an isolated clone of the complete restored staging schema, with synthetic fixtures only. Receipt: `workspace-job-guards-tests.json`. Includes authenticated owner/foreign-owner checks, excess maintenance/reduction, project/reopen refusal, link/unlink/terminal/identity checks, linked-project deletion protection, stale integer-version predicate, retained document JSON, cascade deletion, atomic multirow rollback and actual overlapping direct updates. Clone removed by harness after run; no hosted writes.

## Concurrency review
A row-level UPDATE/DELETE trigger can run after PostgreSQL has acquired its tuple lock. Blocking on the owner lock here would invert the private operations' owner-first order. The guard therefore uses a reentrant nonblocking advisory lock and raises SQLSTATE 40001 if another owner operation holds it. The actual overlapping test confirms prompt refusal without deadlock/timeouts, followed by capacity refusal when the caller retries after the winning commit. No client-controlled flag or trigger-disabling bypass is used.

## Release boundary / next
NOT independently releasable. Agreement insertion still needs atomic project-bound admission (including retry replay), so a save into an existing job is not rejected as a transient standalone job. Project creation combined with grouping existing standalone work also needs a deliberate transaction path if supported. Complete application lifecycle/status UI and friendly conflict handling, then one combined acceptance pass and hosted backup/recovery/concurrency before release. Do not apply this partial migration alone. No app source changed; settled app build/types/browser evidence reused, not claimed to prove this SQL candidate production-ready. No billing/key/entitlement changes; matched-current Starter identification preserves grandfathered paid access. Launch remains 3/12; no ads or spending.
