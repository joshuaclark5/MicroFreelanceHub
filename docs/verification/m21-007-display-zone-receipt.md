# M21-007 — client booking display timezone

- Date: 2026-12-27. Owned worktree: `mfh-q4120-booking-1826`.
- Base: `92aaf3ab7f081808f217a3da3cdc5c07f8f3f401` (PR112 timezone work preserved).
- Sources read: workspace AGENTS.md / PROJECT_CONTEXT.md, exact M21-007 in queue ready.json and canonical requirements.json.
- Result: scoped client-rendering implementation and synthetic focused verification complete; not a live/full-gate claim.

## Implementation

Only `app/lib/server/bookingDocument.ts` product code changed. Browser timezone detection has an explicit UTC fallback label. A labelled search input filters IANA names into a native keyboard-operable select outside the booking form. Modern Intl timezone enumeration is supplemented with UTC, host/current zones and valid exact-name aliases; older Intl implementations support common zones plus exact valid IANA input. Empty/invalid searches retain the current zone.

Changing display zone relabels existing slot options and review text without replacing option UTC values or their selected index. Host time/zone remains visible in the selected-time review and existing host-date navigation. Preferences stay in memory: no storage, API, availability, form input, payload, token, auth, permission, billing, server or shared shell changes. Existing confirmation/retry/calendar-export logic is unchanged.

## Verification

Read-only local dependency reuse via NODE_PATH; no installation or edits in dependency worktrees.

- `NODE_PATH=C:\Users\joshu\mfh-checklist-20261125\node_modules node scripts/test-booking-display-zone.cjs`: **13 grouped checks passed** in headless Edge, 320px and 1440px.
- Actual generated document under nonce CSP; every request intercepted with synthetic data. Two initial GETs only; timezone interactions cause zero further requests or writes.
- Browser detection and labels; native keyboard search/select; host review; US spring DST and each repeated autumn UTC instant; half/quarter-hour offsets; date rollover; blank selection; search/no-match/unsafe-text handling; UTC/older-Intl fallback; unchanged answers/consent/host date range and slot values/index; no page errors or horizontal overflow; no storage/cookie writes.
- Isolated TypeScript check: `node <read-only-dependencies>/typescript/lib/tsc.js --noEmit --skipLibCheck --target es2022 --module commonjs app/lib/server/bookingDocument.ts`: passed.
- `git diff --check`: passed.
- Scoped legal-risk copy scan: no matches (PowerShell Select-String; rg unavailable).

## Acceptance gaps / handoff

No known missing behavior within M21-007's authorized client-rendering scope. Full application build, combined-tree gates, API/database integration, real-device/assistive-technology and non-Edge browser verification were not run; coordinator owns combined review/full gates. No live verification, publication, deployment, paid activity, customer operations, canonical status updates, nested workers or lock changes occurred.

Files: bookingDocument.ts, scripts/test-booking-display-zone.cjs, this receipt.
