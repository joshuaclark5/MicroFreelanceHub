# M26-004 — local implementation receipt

- Date: 2026-12-27
- Owned branch: `requirement/M26-004-ec61e2dd`
- Base: `92aaf3ab7f081808f217a3da3cdc5c07f8f3f401`
- Scope: M26-004 only. Queue item and canonical requirements.json read; no canonical status edits.
- Result: bounded UI implementation complete for coordinator review, not a release/full-gate claim.

## Implementation

- Retains all 15 canonical workspace destinations and existing active-page mapping.
- Shows the current location with the menu closed and open; adds the existing /create “New agreement” entry point outside the menu on phone and desktop.
- Keeps native details/summary disclosure semantics, names its trigger “Workspace menu,” and provides normal Tab/Shift+Tab traversal, Close and Escape focus return, outside-pointer dismissal, and support-link dismissal.
- Keeps current location/primary action above the expanded menu. Uses a regular details box rather than display:contents so expanded content has predictable placement.
- Closing for navigation restores trigger focus immediately, then preserves the existing committed/delayed destination-heading handoff.
- Protects modal focus ownership and account disclosure Escape behavior; closes mobile disclosures on a desktop breakpoint and moves hidden mobile focus to the visible desktop current destination.
- Scopes workspace-menu styling separately from account-menu styling.

## Verification

PASS: `scripts/test-mobile-workspace-navigation.cjs` — 11 focused synthetic groups, final run completed 18:44 UTC.

Coverage: 320/390/900/901/1440 widths; exact destination/label parity; all 13 supported active locations; visible /create primary action; keyboard Enter/Space/Tab/Shift+Tab, explicit Close, Escape, outside click and trigger focus return; support dismissal; Edge native accessibility-tree trigger name and expanded state; normal/enlarged text overflow and non-overlap; primary/location above the expanded navigation; 200% computed text size; mobile-to-desktop focus; same-route and delayed heading handoff; modal guards; account disclosure Escape. Zero component browser errors or unexpected/mutation requests.

Harness runs actual WorkspaceNav, WorkspaceNavigationFocus, Brand, icons and local styles with real React/Edge; Next Link/router and account state are synthetic. All document/image requests are intercepted locally. No network server, real authentication, API calls, customer records or external browser operations.

Reproduce with existing local dependencies (read-only):
```powershell
$env:QA_NODE_MODULES='C:\Users\joshu\mfh-checklist-20261125\node_modules'
$env:PLAYWRIGHT_MODULE='C:\Users\joshu\AppData\Roaming\npm\node_modules\openclaw\node_modules\playwright-core'
node scripts\test-mobile-workspace-navigation.cjs
```

Local untracked evidence: `artifacts/m26-004/results.json`, five viewport screenshots, and `navigation-text-200.png`.

Also passed:
- Strict focused TypeScript program for both changed TSX components and their imports: zero diagnostics (existing local dependencies, noEmit, skipLibCheck).
- `node --check scripts/test-mobile-workspace-navigation.cjs`.
- `git diff --check`.
- Changed UI copy scan: no prohibited legal-outcome wording.

## Acceptance gaps / coordinator handoff

No known missing UI functionality within the assigned scope. Full combined-tree production build/type/browser/SEO gates, real Next route integration across all consuming screens, and full changed-screen accessibility/assistive-technology validation remain with the coordinator. Native Edge accessibility-tree checks are not a complete screen-reader or cross-browser audit. The primary action exposed here is the canonical agreement entry point, not newly implemented module-specific actions.

No Workspace.tsx, shared shell, routes, access rules, APIs, auth, billing, permissions, bookingDocument, or timezone files changed. PR112 timezone work remains untouched. No locks, child workers, publication, push, deployment, spend, or user notifications.
