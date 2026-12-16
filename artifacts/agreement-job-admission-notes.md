# Agreement job admission — local candidate, not deployed

Final isolated PostgreSQL receipt: agreement-job-admission-tests.json (PASS).

Adds deferred Starter admission for newly inserted standalone documents. The existing BEFORE Free guard holds the shared owner lock from insertion through commit. The deferred check permits an atomic document-plus-project-link transaction without temporarily consuming another job. Direct standalone inserts at capacity fail at commit; mixed batches roll back documents and links together. Terminal project refusal and original agreement records remain intact. Stale subscription metadata retains grandfathered access.

Real independent concurrent backends compete for the final standalone slot: exactly one commits. Initial concurrency run exposed an incomplete fixture (the source schema had rolled back the prior Free guard). Corrected fixture installs the complete prerequisite chain. Final migration additionally refuses installation without the enabled saved-agreement guard. Final passing receipt supersedes the incomplete-fixture run.

Review: no client-controlled session flag or privileged bypass; helper execution revoked. Existing direct project/mapping guards enforce unlink and terminal admission. Constraints may be forced immediate (more restrictive, not a bypass). Existing-over-limit linked additions do not create standalone jobs. Local clone dropped; container stopped after testing. No hosted rows or billing touched.

NOT independently releasable: app currently saves then separately offers project linking. Add an authenticated atomic project-bound save RPC, retained request/project identity and client adoption before installing this chain. Include lost-response replay, owner/project authorization, project lifecycle UI/conflict behavior and hosted backup/recovery/concurrency before release. Existing app build/browser evidence reused because app source unchanged; no production-ready claim.
