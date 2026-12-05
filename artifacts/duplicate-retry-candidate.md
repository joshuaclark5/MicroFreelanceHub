# Duplicate retry identity — candidate, 2026-11-28

The dashboard Duplicate action now retains an owner/source-scoped operation in sessionStorage before sending an insert. The saved payload and UUID survive a lost response and same-tab reload; source edits do not alter a pending copy. Storage failure prevents the insert. A synchronous ref prevents overlapping clicks. Confirmed success clears the operation and deduplicates the local list by ID.

The shared helper reads by owner + UUID before insertion and after any rejected/uncertain response. It never upserts or modifies existing rows. Existing UI Free count remains as a preflight for genuinely new copies; an existing retry is resolved first even at quota. The candidate database guard remains required for concurrent clients. Paid entitlement logic is unchanged.

Focused test: `node scripts/test-agreement-insert-retry.cjs` PASS. Tests cover original payload/identity across retries, owner mismatch, unavailable storage, committed insert with lost response, replay at quota, cross-owner record not recovered, new quota denial and ordinary success. This is a mocked transport test, not hosted DB/browser acceptance. Initial test harness brace typo corrected before the passing run.

Pending: build/type result, affected browser acceptance, authenticated create and legacy API adoption, full staging schema rehearsal/concurrency, release and live verification. No hosted migration or deployment. Do not count AD02 complete. Diagnostic/account files remain excluded from publication.
