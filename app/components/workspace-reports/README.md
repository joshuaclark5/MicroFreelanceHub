# M16-028 local comparison candidate

Display-only implementation using the unchanged workspace-reports GET endpoint. No API, auth, permission, billing or record-write changes.

## Behavior
- None / Previous same-length period / Previous calendar period.
- Inclusive UTC boundaries. Calendar comparison is the full preceding month for This month and Last month, explicitly disclosed even when current month is incomplete.
- Custom edits and rolling 30-day quick range disable/reset calendar comparison.
- Both exact ranges visible. Currency, current status and time billability groups remain distinct. Running timers excluded from comparisons.
- Exact integer money aggregation and rounded percentage display; zero previous values say No baseline. Prior-only groups retained.
- Both periods fully paginated independently, at most 100 pages each. Unknown/inconsistent counts, duplicates/order errors, changed actor/range, failed loads and superseded requests withhold results. Render request keys prevent stale comparisons being labeled with new filters.
- Current-state/non-snapshot disclosure remains. CSV remains current selected period only.

## Local verification (2026-12-27)
- PASS: node scripts/test-report-comparison.cjs — six actual-source test groups covering ranges, exact metric grouping, zero baseline, pagination, failures, limits, and component handlers.
- PASS: node scripts/test-report-comparison-browser.cjs — actual component rendered with React in offline Edge, synthetic GET responses, 390 and 1440 widths. Twelve independently axe-audited comparison/error/time surfaces, screenshots, keyboard selection, custom reset, current/prior errors, unknown prior count, actor mismatch, stale responses, no horizontal overflow, GET-only calls.
- PASS: existing scripts/test-workspace-reports-api.cjs — ten actual-route synthetic regression groups.
- PASS: existing scripts/test-report-periods.cjs.
- PASS: targeted TypeScript --noEmit for reportComparison.ts and ReportsWorkspace.tsx (ES2017, dependencies/typeRoots from C:/Users/joshu/mfh-archive-release-20261225/node_modules).
- PASS: git -c core.whitespace=cr-at-eol diff --check. Existing mixed line endings preserved.

Browser/API receipts and PNG captures remain local in scripts/report-comparison-evidence/. Tests use existing installed dependencies; no installs or external network access.

## Limits / next release gates
This is a local candidate, not full acceptance or live verification. Offline browser navigation is mocked; it is not the complete Next route/shell. Production build, full-project typecheck, normal integrated browser/SEO gates, full changed-route accessibility in the integration build, deployment and live authenticated acceptance remain with the release lead. No publication or push performed.

Count checks cannot detect every same-count concurrent edit; unchanged endpoint provides current records, not transaction-isolated snapshots. This is disclosed, not represented as historical accounting data.
