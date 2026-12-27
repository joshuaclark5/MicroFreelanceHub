# M19-036 — local implementation receipt

Date: 2026-12-27. Owned worktree: `C:/Users/joshu/mfh-q4120-calendar-1826`.
Baseline: `92aaf3ab7f081808f217a3da3cdc5c07f8f3f401` (PR112).
Branch: `requirement/M19-036-c1b0b3ec`.
Authority: M19-036 in the supplied ready queue and canonical checklist requirements.
No canonical checklist, queue, publication or deployment status was changed.

## Implemented

- Separate **Loading calendar**, **No events in this range**, **No events match filters**, and **Could not load calendar** states.
- Empty-range classification uses the displayed month in the selected timezone, not the API's surrounding UTC envelope. Canceled-only and attendee-filtered ranges are distinguished from genuinely empty data.
- While loading or failed, withhold the day grid, appointment counts and working-hour signals entirely; explicitly describe availability as unknown.
- Reject truncated, missing or malformed display records before rendering them. Existing account/month and stale-response guards remain.
- Keep filter controls and the last verified actor mounted through retry. Search, canceled-event selection and display timezone survive failures, including temporary choices when browser storage is denied. PR112's preference helper and stored records are unchanged.
- Keyboard-operable Retry calendar and Show all events; the latter returns focus to the attendee filter.
- Replace the empty-day “breathing room” implication with neutral event/filter wording and an explicit statement that an empty agenda does not confirm availability.

## Verification actually run

- `node scripts/test-calendar-load-states-browser.cjs` — PASS, exit 0.
  Actual CalendarPage, SchedulingCalendar, timezone selector and preference hook; all requests intercepted with fictional fixtures, no external requests or writes. 390px and 1440px: delayed/empty/filtered/canceled/error/recovery, UTC-envelope range boundary, partial and malformed records, account/month mismatch, stale response, keyboard retry/reset, focus recovery, filter retention and saved/temporary timezone retention.
  Axe WCAG 2 A/AA + 2.1 AA: zero violations in loading, empty, filtered-empty, error and ready states at both widths. Calendar screenshots inspected; no horizontal overflow or page errors.
- `node scripts/test-calendar-display-preference.cjs` — PASS, exit 0. Existing PR112 helper/hook/component regression coverage, including UTC/DST/fractional offsets, per-actor storage, denied storage and immutable records.
- `node node_modules/typescript/bin/tsc --noEmit --incremental false --pretty false` — PASS, exit 0 on final UI sources.
- `node --check` for both browser scripts — PASS; final new script also executed successfully.
- `git diff --check` — PASS. Restricted legal-claim phrase scan of changed UI sources: no matches.

Local evidence: `artifacts/calendar-load-states/result.json`, `error-390.png`, `error-1440.png`, `ready-390.png`, `ready-1440.png`.
Dependencies reused read-only through an ignored worktree-local `node_modules` junction to `C:/Users/joshu/mfh-checklist-20261125/node_modules`; no installation or other-worktree edits.

## Review / acceptance gaps

This is local synthetic evidence, **not live verification or full gates**. The isolated browser harness stubs adjacent WorkspaceNav, task and booking-link components; full application-shell accessibility, build, common browser/SEO gates and real provider integration remain for the coordinator. Existing `test-calendar-day-browser.cjs` expectations were adjusted for retained controls, grid withholding and the Retry label, but that server-backed suite was not executed here. Existing disclosure that external events and time-off blocks are not shown is retained; no provider integration was added.

No API, provider, auth, permissions, billing, customer-record, Workspace.tsx, shared shell, M21-007 or bookingDocument changes. No network publication, pushes, deployment, spend, nested workers or locks. No sensitive implementation blocker encountered within the assigned calendar-page scope.
