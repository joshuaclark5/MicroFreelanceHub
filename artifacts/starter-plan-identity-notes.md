# Starter identity prerequisite — candidate only

The private SQL helper matches Starter only when the existing paid profile and server-owned subscription state refer to the same subscription. Missing/stale state and legacy/Professional/Agency plans do not become Starter. It does not grant access, reconcile billing, or enable any capacity restrictions. Status is deliberately not an independent entitlement decision: the current profile remains authoritative, including existing grace behavior.

Actual isolated PostgreSQL tests against the previously restored full staging schema passed; all fixture changes and the helper were rolled back. No hosted writes. No app source changed; settled app build/type/browser evidence is reused, not proof of a completed release.

Next: invoke this helper from shared transactionally serialized project/link/unlink/standalone admission, lock profile before deciding, implement completed/cancelled/reopen semantics, and test all capacity transitions. Do not install/enable a partial Starter restriction. Existing signed records and grandfathered subscriptions remain untouched. Hosted backup/recovery/concurrency and publication/exact deployment gates remain open.
