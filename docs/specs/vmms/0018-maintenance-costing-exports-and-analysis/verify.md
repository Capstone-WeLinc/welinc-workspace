# Verification — 0018 Maintenance costing exports and analysis

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

The feature is approved and implemented. Automated evidence below is complete;
runtime deployment and interactive acceptance checks remain open. Checks are
derived from the acceptance criteria in [index.md](index.md).

## Existing implementation baseline

The following is code-inspection evidence, not a browser acceptance result.
These checks were not rerun as part of this documentation update.

- [x] The costing service filters non-deleted `COMPLETED` and `VERIFIED`
  schedules by `completedAt` and returns parts, labor, total costs, flags,
  period, and work-order detail. See the
  [costing service](../../../../welinc-backend-vmms/src/modules/vmms/maintenance-costing/maintenance-costing.service.ts).
- [x] The web page contains period controls, selected/preceding period
  comparison, type and current-garage breakdowns, truck selection and detail,
  PDF and `.xlsx` actions, and the Admin-only threshold form. See
  [MaintenanceCosting.tsx](../../../../welinc-web-vmms/src/pages/MaintenanceCosting/MaintenanceCosting.tsx).
- [x] The page has a loading message, a visible alert on request/export
  failure, disabled export controls without loaded data, and table-level empty
  messages. The 2026-11-29 implementation adds retry, last-successful-refresh
  context, stale labeling after a failed background refresh, and export gating
  until the next successful refresh.
- [x] The workbook export and export-audit implementation are present in
  source. The migration is authored; migration deployment and runtime audit
  acceptance remain pending.

## Data and period correctness

- [ ] Use a fixed set of eligible completed records and confirm fleet and
  truck totals for monthly, bimonthly, semiannual, annual, and custom periods
  → AC-2, AC-3
- [ ] Confirm records outside the period and ineligible statuses are excluded
  from KPIs, breakdowns, and exports → AC-2, AC-3
- [x] Unit tests verify preceding month, two-month block, half-year, annual,
  and same-inclusive-day custom comparison ranges → AC-3
- [x] Breakdown tests verify cost/count grouping and preserve missing type and
  garage values as unclassified; UI and workbook label current garage
  attribution accurately → AC-4

## Export and audit

- [ ] With local component/API fixtures, export PDF and `.xlsx`; compare summary totals, detail rows,
  flags, date range, and truck-selection scope with the screen → AC-1, AC-2
- [x] Backend workbook test verifies two sheets, selected-truck scope, totals,
  high-cost flag, completed-work detail, and exclusion of income/profit/revenue,
  repair, and fuel data → AC-2, AC-7
- [x] API/service tests verify PDF/XLSX export authorization and append-only
  audit metadata; the Admin audit endpoint maps export records without amounts
  → AC-5
- [x] Page views and background refreshes create no events by design → AC-5
- [ ] Apply the new database migration and verify export records appear in the
  deployed Admin business-audit view → AC-5

## Authorization and compatibility

- [x] Backend role tests verify Admin/Operations read and export access,
  denied mechanic roles, and Admin-only threshold updates → AC-6
- [x] Service test verifies Admin threshold updates persist and use the existing
  threshold audit path; live database acceptance remains pending → AC-6
- [ ] With local API success/failure fixtures, verify failure states do not show partial totals as
  successful output and existing PDF/drill-down remain compatible → AC-1, AC-2

## UI/UX verification

- [ ] At narrow, intermediate, and wide widths, verify period controls,
  comparison context, selected truck scope, and export actions remain visible
  and usable; wide tables remain accessible through intentional horizontal
  scrolling → UX-1.
- [ ] Verify keyboard operation, logical focus order, visible focus, and
  accessible announcements for loading, errors, and status changes → UX-2.
- [ ] Verify loading, valid empty, no-match, invalid-period, and request/export
  errors are distinct; initial load failure offers retry → UX-3.
- [ ] Simulate a failed background refresh after a successful load. Verify the
  prior result is labeled stale with its last-successful-refresh time and
  exports remain unavailable until refresh succeeds → UX-4.
- [ ] Verify period, comparison period, selected truck scope, and current
  garage assignment are clear in the relevant analysis and export context
  → UX-1.

## Automated evidence

- Backend: costing service/controller and audit controller tests passed
  (20 tests); backend production build and Prisma Client generation passed.
- Web: period and breakdown tests passed (5 tests); production build passed.
- Migration is authored but has not been applied. Browser/runtime acceptance
  has not been performed.
- `npm run build` in `welinc-web-vmms` passed after the 2026-11-29 UI state
  changes. No tests were run for this implementation request.

## Acceptance-criteria coverage

| AC | Evidence/status |
| --- | --- |
| AC-1–AC-2 | Automated workbook and role checks passed; browser parity pending |
| AC-3–AC-4 | Period/breakdown unit tests passed; runtime data parity pending |
| AC-5 | Audit API/service coverage passed; migration deployment pending |
| AC-6 | Role and threshold API tests passed; runtime acceptance pending |
| AC-7 | Workbook exclusion assertions passed; browser export review pending |

| Proposed UX criterion | Verification |
| --- | --- |
| UX-1 | Visible period/comparison/truck/export context and responsive tables |
| UX-2 | Keyboard, focus, and accessible status/error feedback |
| UX-3 | Distinct loading/empty/error states and initial-load retry |
| UX-4 | Labeled stale data and export gating after refresh failure |

The approved feature and UI/UX changes are implemented in code. Prior
automated evidence and the current web build do not replace migration
deployment, browser export parity, or responsive/accessibility acceptance.
Those checks remain open.
