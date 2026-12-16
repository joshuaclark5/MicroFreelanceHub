# Legacy agreement API retry candidate

Local candidate only. POST /api/sow requires a caller-retained UUID v4 request_id, binds ownership to authenticated session, and uses owner-scoped existing-record recovery before insert and after uncertain transport. Replays return original slug without overwrite, including at quota. Missing identity fails closed (400); quota is 409; uncertain save is sanitized 503. No current application caller found by source search; external legacy callers must adopt request_id.

Verification: scripts/test-legacy-sow-retry.cjs executes transpiled actual route and shared helper with mocked auth/database transport. PASS auth, invalid identity, lost response, owner binding, original contents, replay at quota, cross-owner denial and sanitized errors. Shared helper tests PASS. This is not hosted DB/browser acceptance.

Build: artifacts/legacy-retry-build.log, with durable exit code written to legacy-retry-build-exit.txt on completion. Prior create build log reached route summary but process receipt unavailable; no inferred exit code. Independent TypeScript collided with Next regeneration of .next/types (TS6053 missing generated files); rerun sequentially AFTER build, not in parallel.

Additional insert-path inventory: app/dashboard/page.tsx pendingSOW import retains UUID only for version2. Older-format pendingSOW still lacks stable identity, can duplicate after lost response, and must be upgraded locally before insert with owner-bound recovery. Existing version2 recovery only handles 23505, not immediate transport loss. This newly observed gap remains open; do not claim all paths complete. Preserve existing v2 UUID and payload, signed history and owner scope. Source-level audit found direct insertion here and in shared helper; continue checking SQL/RPC paths against full staging schema.

Other gates unchanged: affected Create/Duplicate browser acceptance, full staging schema/backup/restore/concurrency, Starter lifecycle, managed publication and exact live verification. Atomic migration remains uninstalled. No production/customer/billing/entitlement writes.
