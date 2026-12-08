# Verification — 0019 Maintenance report accuracy and exports

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

Checks map to the acceptance criteria in [index.md](index.md). Source/build
evidence is separated from runtime and browser acceptance.

## Pre-change implementation baseline

The following describes behavior inspected before implementation. It is
retained as a traceable baseline, not a statement of current behavior.

- [x] A canonical Admin/Operations-only maintenance-costing endpoint exists.
  It selects non-deleted `COMPLETED` and `VERIFIED` schedules by
  `completedAt`, returns parts/labor/total cost, and has focused service tests.
  The Maintenance Reports page does not consume it for its maintenance-cost
  KPI or exports → source exists for AC-1.
- [x] The current maintenance report derives schedule KPIs and rows from
  `getVmmsDashboardData`; its schedule period uses `startReferenceDate` or
  schedule date and browser-local time.
- [x] Current maintenance-cost KPI and export values sum parts-only progress
  data for schedules in the selected schedule-date period. The current set is
  not restricted to completed/verified work and does not use completion date
  or canonical labor cost → AC-1–AC-2 remain unmet.
- [x] Current `Vehicle Downtime` is a distinct-vehicle count for due,
  in-progress, or overdue schedules; `Fleet Performance` uses all loaded
  vehicles in its denominator. The six-month downtime trend multiplies active
  schedule counts by eight hours → AC-3 remains unmet.
- [x] Maintenance report exports offer CSV, Excel, and PDF for the selected
  schedule-date period. They use the same parts-only row calculation but do
  not include upcoming-table filters and do not write an audit event → AC-4
  remains partial.
- [x] The main report's source error is logged to the console and is not
  presented as a retryable state; scheduled-report history has separate
  loading/error/refresh/empty handling.
- [x] The page preserves scheduled snapshot history and has an upcoming
  maintenance table with search, status, date, vehicle, and mechanic filters.
  No targeted MaintenanceReports component test was found during inspection.

## Implementation present in code

- [x] The report uses the canonical costing response for completed/verified
  service counts, parts/labor totals, and export rows; schedule statuses do
  not enter completed-cost totals → AC-1–AC-2.
- [x] Manila calendar date ranges apply to operational schedule rows and
  canonical completion-date costs. The all-time costing request uses the
  explicit `all=true` API option; no synthetic early date is used → AC-4.
- [x] The report labels the separate date bases and makes clear that
  upcoming-table filters do not affect completed-cost exports → AC-1, AC-4.
- [x] The eight-hour downtime estimate is removed. Current VMMS
  `IN_PROGRESS` work is counted, and the availability estimate uses active
  vehicles with current in-progress VMMS work marked unavailable; VRMS state
  is explicitly excluded → AC-3.
- [x] The costing API validates all-time query usage and supports audit
  records for report view, effective date range, format, fixed filter scope,
  and actor without report contents. The additive migration is authored and
  not applied → AC-4, AC-6.
- [x] Source loading and costing failures are visible with retry, invalid
  custom ranges are rejected, completed-cost exports are disabled without
  current canonical data, and a successful empty period is identified → AC-5.

## Runtime and browser acceptance still required

- [ ] With known records, compare parts, labor, and total cost from the
  canonical costing API with report KPIs, detail rows, and each export format
  → AC-1.
- [ ] Verify due, overdue, in-progress, cancelled, and unverified schedules
  do not inflate completed/verified cost totals → AC-1–AC-2.
- [ ] Verify inclusive first/last dates for Manila calendar periods across
  summaries, details, and exports → AC-4.
- [ ] At narrow, intermediate, and wide widths, verify the global period and
  upcoming-table filters are distinct, labeled, and do not obscure the
  content; ensure the export scope is visible → AC-4–AC-5.
- [ ] Verify keyboard access, logical focus order, visible focus, and clear
  filter/reset behavior → AC-5.
- [ ] Verify loading, successful empty, no-match, invalid-range, source error,
  and retry states. Confirm stale or partial data cannot be exported as
  current → AC-5.
- [ ] Compare CSV, Excel, and PDF rows/totals to the stated report scope and
  selected period; verify upcoming-table filters are not included → AC-4.
- [ ] Apply the migration and verify export audit metadata records the
  effective date range, view, format, filter scope, and actor without report
  contents → AC-4, AC-6.
- [ ] Verify Admin/Operations authorization, cost-field restrictions,
  scheduled snapshot history, upcoming maintenance, and no-profit boundaries
  remain unchanged → AC-6.

## Build evidence

- VMMS web: `npm run build` passed (`tsc -b` and Vite production build).
- VMMS backend: `npm run build` passed, including Prisma Client generation.
- No tests were run for this implementation request. The additive migration
  has not been applied.

## Acceptance-criteria coverage

| AC | Verification |
| --- | --- |
| AC-1 | Canonical completed/verified costs implemented; data parity pending |
| AC-2 | Eligibility implemented; runtime exclusion check pending |
| AC-3 | VMMS-only metric semantics implemented; browser acceptance pending |
| AC-4 | Manila ranges and export audit implemented; migration/parity pending |
| AC-5 | Loading/error/empty/retry implemented; responsive/accessibility pending |
| AC-6 | Existing roles and no-profit boundary retained; regression pending |

## Status

The approved source changes are implemented and both production builds pass.
Migration deployment, runtime data parity, audited export acceptance,
responsive layout, keyboard access, and browser error/empty-state checks
remain open.
