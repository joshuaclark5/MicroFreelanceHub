# AD02 integrated project agreement and lifecycle candidate

Local candidate only; not deployed or whole-packet acceptance.

- Authenticated, security-invoker RPC saves the document and project mapping in one transaction. Existing RLS, signed-history and quota triggers remain authoritative. Explicit document field allowlist excludes signatures and payment receipts.
- Retained request includes original project/client context; older retained requests adopt context before sending. A replay returns the existing document only if still linked to the same project; never overwrites or silently relinks it.
- Create uses this RPC for project-bound work, standalone Create/Duplicate/import behavior retained.
- Project UI/API now accept completed/cancelled as well as active/archived. Generic REST guards retain optimistic versions and enforce admission. Capacity, terminal-project and serialization conflicts have readable API responses.
- Success UI recognizes an existing atomic link instead of asking for a duplicate manual link.

## Evidence
- atomic-project-agreement-tests.json: real isolated restored-schema PostgreSQL, authenticated role, quota grouping, owner/client/project refusal, field allowlist, terminal replay/new-save refusal, removed-link refusal, and overlapping same-request calls preserve one original document/link. Original document snapshot unchanged; disposable database dropped and container stopped. No hosted writes.
- atomic-workspace-api.json: 872/872 mocked SDK handler/validator checks passed, including new lifecycle statuses/conflict mapping; not hosted RLS proof.
- test-agreement-insert-retry.cjs and test-create-insert-retry.cjs passed. Project retry test verifies RPC-only path, original payload, lost response, cached-quota replay, context mismatch and older pending context adoption.
- Build20035 and independent typecheck70238 both exit0 PASS. Receipts atomic-project-{build,types}-exit.txt. The compiled workspace chunk includes final success wording and was exercised by the browser run.
- scripts/test-atomic-project-browser.cjs: all mobile390/desktop1440 assertions PASS, durable handoff-browser.json and six screenshots saved. Includes lifecycle options, atomic handoff, lost-response retry, readback, anonymous preview and revoked-project refusal. Both handoff screenshots visually reviewed. Browser close stalled after PASS output; owned fixture runner terminated after the browser process had disappeared. Harness exit is NOT a clean exit0; no application assertion failed. Local server stopped. This is synthetic browser evidence, not hosted proof.
- Changed copy risk scan clear; diff check passes with repository CRLF whitespace handling.

## Remaining acceptance
Next perform coherent hosted recovery/schema/admission checks and exact release verification. Resolve browser-control cleanup before actual dashboard use; do not repeat unchanged failed attachment attempts. Existing unaffected evidence is retained. Do not install only this last migration: all prior admission candidates are prerequisites. Reconcile existing staging configuration/access through permitted controls before hosted writes. No production billing keys, entitlement, customer, ad, or spend changes.

## Access follow-up
Existing Facebook session could not list tabs: Chrome MCP subprocess tree cleanup could not be verified. No retry upload/publication; contractor video still unconfirmed. Vercel login had been verified previously, but this run did not access its dashboard.
