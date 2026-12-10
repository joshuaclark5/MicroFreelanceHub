# Project brief in the owner workspace

Open **Projects ? Open project brief** (or choose a project in the pipeline). The brief uses the same account-checked, paginated snapshot as the existing project record. It matches client, stage, agreement links and tasks by exact identifiers, never names. The primary action opens the earliest dated open task, the agreement setup or editor, or task planning. Archived projects get a review action, and partial loads do not get a suggested next step. A project-hour link preserves the project filter in Time. Following a link does not send, sign, charge, create or mark anything complete.

No new storage, public route, API, billing dependency, or customer-facing portal is introduced. A project stage is not evidence of a signature or a received payment. The existing pipeline, task updates, project editing and agreement creation/linking remain authoritative.

Test the model with `node scripts/test-project-brief.cjs`. The browser proof requires a local fixture build, Playwright Core and Microsoft Edge. Set `QA_BASE_URL` to the loopback app origin, `QA_SUPABASE_HOST` to its synthetic auth hostname and (if necessary) `PLAYWRIGHT_CORE` to the installed module. Then run `node scripts/test-project-brief-browser.cjs`. These tests do not write hosted records.
