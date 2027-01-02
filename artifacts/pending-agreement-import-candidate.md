# Pending browser draft import retry candidate

Local only; not deployed. Dashboard uses importPendingAgreement for both older drafts and version-two handoff. Older drafts receive a UUID persisted with the importing owner before any database request; existing v2 IDs, prices, recipient and schedule fields remain unchanged. Owner-scoped shared recovery checks before insert and after uncertain transport; no update/upsert. Draft storage clears only after confirmation and only if no newer draft replaced it. Wrong-owner retry and storage failure fail closed.

Focused actual-helper/mock-transport tests PASS: legacy lost-response/reload recovery at quota, owner denial before database access, storage failure, v2 identity and content retention, newer draft preservation. Existing create, duplicate/helper and legacy route test suites PASS. TypeScript exited0 before build (sequential, no generated-types race). Copy scan and diff check clear. Prior legacy build durable exit receipt is0; that verifies 005ca8f, not this changed source.

Current production build artifacts/import-retry-build.log; durable exit in import-retry-build-exit.txt when complete. Affected browser acceptance, complete staging-schema rehearsal/backup/restore/concurrency and Starter project lifecycle still pending. Migration not installed. No customer, Stripe key, billing or entitlement changes. Launch3/12.
