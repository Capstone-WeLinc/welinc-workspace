# 0019. Maintenance report accuracy and exports

**Status**: Accuracy and UX implementation is in code; migration deployment and runtime acceptance remain pending
**Scope**: [Reports and fleet dashboard](../../../scope/vmms/index.md#7-reports-and-fleet-dashboard)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Use canonical completed-cost records, clearly scoped operational metrics,
consistent Manila date filtering, audited exports, and explicit failure and
empty states. Keep upcoming maintenance and scheduled snapshot views; do not
present client-side estimates as verified historical results.

## Source requirements and related specifications

- VMMS Module 7, BR-23 to BR-26, FR-23.* to FR-26.*, SC-14, and SC-15.
- Cost eligibility and role rules from [Module 6](../../../scope/vmms/index.md#6-maintenance-costing).
- Related proposals: [0015 Fleet dashboard enhancement](../0015-fleet-dashboard-enhancement/index.md)
  and [0018 Maintenance costing exports and analysis](../0018-maintenance-costing-exports-and-analysis/index.md).
- Scheduled daily/monthly reports continue to follow the approved
  [scheduled reports specification](../../../../welinc-backend-vmms/docs/specs/vmms/scheduled-reports-and-escalations/index.md).

## Approved behavior

### Pre-change implementation baseline

- The web report page loads schedules, vehicles, and garages from the dashboard
  APIs, then derives maintenance KPIs and report rows in the browser. The
  selected time filter uses schedule reference/due dates; date matching uses
  the browser's local timezone, not an explicit Manila calendar boundary.
- A canonical Admin/Operations-only maintenance-costing API already exists.
  It filters `COMPLETED` and `VERIFIED` work by `completedAt` and returns
  parts, labor, and total costs. The Maintenance Reports page does not consume
  that API for its maintenance-cost KPI or exports.
- The current report's maintenance-cost KPI and export rows sum parts costs
  from schedule progress for every schedule in the selected schedule-date
  range. They do not require completed/verified status, use completion date,
  or include canonical labor cost.
- The page provides CSV, Excel, and PDF export for the selected period's
  schedule rows. Exports use the same parts-only row calculator but do not
  include the upcoming-table search and filters, and the Maintenance Reports
  export action does not write an audit event. The separate maintenance
  costing export endpoints have their own scope and audit behavior.
- `Vehicle Downtime` counts distinct vehicles with due, in-progress, or
  overdue schedules. `Fleet Performance` compares that count with all loaded
  vehicles. The downtime trend multiplies active schedule counts by a fixed
  eight hours. These values are not measured downtime or an approved fleet
  availability definition.
- The main maintenance-report load failure is only written to the browser
  console; the page falls through to the same empty presentation used for
  successful empty data. Scheduled-report history has its own loading,
  visible error, refresh, and empty states.

### Cost and time attribution

- Use the canonical VMMS maintenance-costing data for completed-cost KPIs and
  exports. Include eligible completed/verified work with parts and labor, and
  attribute it by completion date.
- Keep upcoming and active maintenance in its operational schedule view; do
  not count those records as completed maintenance expense.
- Apply the selected period consistently to maintenance costs and export rows,
  using Manila calendar-date boundaries.
- Keep operational schedule-date filters distinct from completed-cost
  completion-date filters, and label each date basis where both appear.

### Downtime and fleet metric

- Remove the synthetic conversion of active work-order counts into downtime
  hours. Until valid start/end duration data is available, show a labeled
  count of VMMS maintenance work in progress instead of claiming actual
  downtime hours.
- Replace or rename the ambiguous Fleet Performance percentage. The proposed
  interim metric is **VMMS Maintenance Availability Estimate**, with only
  active vehicles on an `IN_PROGRESS` VMMS maintenance order counted as
  unavailable. It is not total fleet roadworthiness and does not include VRMS
  repair state.
- If an approved definition or reliable duration data is unavailable, omit the
  percentage and duration trend rather than present them as exact.

### UI/UX, exports, and states

- Keep operational maintenance and completed-cost reporting visibly distinct.
  Label the date basis and eligibility for each KPI; do not imply that
  schedule due dates or progress parts are verified historical expense.
- Make the applied report period and export scope visible. Separate the global
  period control from upcoming-table search/status/vehicle/mechanic filters,
  and clearly state which filters affect each export.
- Present current in-progress VMMS work as a count until reliable duration
  data exists. The VMMS Maintenance Availability Estimate uses active vehicles
  as its denominator and only current `IN_PROGRESS` VMMS maintenance orders
  as unavailable; it does not claim roadworthiness or include VRMS repair
  state.
- Provide distinct loading, refresh, empty, no-match, invalid-range, and
  request-error states. Offer a retry for source failures, identify retained
  values as stale, and prevent stale/partial data from being exported as
  current.
- Preserve the existing scheduled snapshot history and upcoming-maintenance
  workflows. Keep filters, table overflow, and export controls usable at narrow
  widths, with labeled controls, keyboard access, and visible focus.

### Exports and audit

- Keep PDF, CSV, and Excel exports, but make maintenance outputs contain only
  canonical maintenance report rows and the selected period's data.
- Ensure displayed cost totals, row-level costs, date filters, and exports use
  the same canonical source and eligibility rules.
- Record the effective date range, export view, format, active export filters,
  and actor in an approved audit event without storing report contents.

## Approval record

The user authorized implementation of specs 0018, 0019, and 0020 in order.
This authorizes the canonical completion-date cost rules, replacement of
synthetic downtime with a VMMS in-progress count, the VMMS-only availability
estimate, Manila date boundaries, and the stated export and failure behavior.

## API, data, and migration impact

- Reuse the existing Admin/Operations-only maintenance-costing API for
  eligible completed costs and completion dates. Its `all=true` option
  returns the all-time range without using a fabricated early date.
- The additive export-audit migration adds report view and filter metadata and
  permits CSV/XLS report exports in the existing append-only audit table.
  Audit records contain the effective date range, view, format, fixed export
  filter scope, and actor; report contents are not stored.
- Operational status remains sourced from VMMS schedules. Do not infer
  completion time or downtime duration from due dates or use analytics as the
  authority for operational or access state.

## Security and failure behavior

- Preserve Admin/Operations report access and backend authorization.
- Keep cost fields within existing role boundaries and exclude income, profit,
  revenue, VRMS repair costs, and fuel costs.
- On a source failure, show an explicit error and do not export partial or
  stale data as though it were complete.

## Affected repositories

- `welinc-web-vmms`: consume canonical maintenance-costing data; correct
  date/metric semantics; improve filter scope, states, and exports.
- `welinc-backend-vmms`: add all-time query support and report-export audit
  metadata to the existing costing API and append-only audit store.
- No shared service, portal, gateway, analytics authority, mobile, or
  cross-system change is included.

## Acceptance criteria

1. Completed-cost KPIs and exports use the canonical eligible completed/
   verified set, include parts and labor, and use completion-date filtering.
2. Upcoming and active work does not inflate completed-maintenance costs.
3. No synthetic eight-hour downtime value is presented as actual downtime;
   work-in-progress counts and any availability estimate follow the approved
   labels and definitions.
4. The selected period and Manila date boundaries match across summaries,
   details, and PDF/CSV/Excel exports.
5. Loading, error/retry, and empty states are visible and do not produce
   success-shaped partial results.
6. Existing roles, scheduled snapshot history, and no-profit boundaries remain
   unchanged.

## Implementation and verification status

- The implementation is present in the web and backend code. Both production
  builds passed after these changes; no tests were run for this request.
- The additive audit migration is authored and has not been applied.
  Browser-level export parity, responsive/accessibility checks, and runtime
  audit acceptance remain open; see [verify.md](verify.md).
