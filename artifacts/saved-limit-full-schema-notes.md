# Full staging-schema Free-limit rehearsal — 2026-11-28

PASS, local only. Read-only export of staging lfzaivnvoyvdmvvijnoq public/auth schemas restored into an isolated PostgreSQL container (network none, no ports). No customer data exported. Candidate migration installed and rolled back; original verified-field and signed-history trigger definitions preserved exactly. Trigger order verified.

Real overlapping transactions with the authenticated role and actual staging RLS: only one final-slot save succeeds. Same-ID replay at quota preserves duplicate-key semantics. Cross-owner writes denied; paid four-save access preserved; edits and eligible delete/replacement work at quota; signed deletion and signed-term editing denied. Candidate removed after rehearsal; container stopped. No hosted writes or migrations.

Receipts: saved-limit-staging-triggers.json, saved-limit-schema-rehearsal.json, saved-limit-full-schema-tests.json. Schema SQL stays in private backups. This is full-schema local compatibility/concurrency evidence, NOT a hosted backup/data restore or hosted concurrency proof. No production readiness/deployment claim.

Remaining release gates: affected Create/Duplicate/import browser acceptance; fresh staging data backup/restore and hosted concurrency; Starter lifecycle/allowance; release custody/exact deployment verification. Preserve prior unchanged policy browser evidence. Build99327 disappeared without exit receipt after static-generation start; do not label it PASS. Replacement build14391 uses retry-final-build.log and retry-final-build-exit.txt. No other app source changes this run.

Build follow-up: replacement npm run build exit0 and subsequent npx tsc --noEmit exit0, both settled. Durable receipts retry-final-build-exit.txt and retry-final-types-exit.txt. These verify4a8227e application source;75453ef adds rehearsal tests/evidence only. No production readiness claim until outstanding browser/staging/release gates close.
