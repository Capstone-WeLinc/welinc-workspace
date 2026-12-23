> Historical decision record. The current contract is [Module 7](../0015-fleet-dashboard-enhancement/index.md), based on VMMS repository behavior.

# Rationale — 0019 Maintenance report accuracy and exports

## Context

The Maintenance Reports page is implemented with upcoming work, schedule-based
KPIs, scheduled snapshots, and CSV/Excel/PDF exports. Its selected period
currently filters by schedule reference/due date and browser-local calendar
time. Maintenance costs are calculated client-side from parts-only progress
data across the filtered schedules; those totals are not the completed and
verified cost set.

The separate canonical maintenance-costing API already selects completed,
verified work by `completedAt` and returns parts, labor, and total cost. The
reports page does not currently use it for the maintenance-cost KPI or
exports. The current downtime chart multiplies active schedule counts by a
fixed eight hours, and the Fleet Performance percentage uses due/in-progress/
overdue schedules against all loaded vehicles; neither establishes measured
downtime or total fleet availability.

The page also handles its main report-source failure by logging it to the
console, then displaying an empty-looking view. This needs an explicit
recoverable state, distinct from an actual empty result.

## Forces

- Cost and completion-date attribution must match the costing domain and
  scheduled monthly summary.
- Due or overdue status does not by itself prove a vehicle is unavailable.
- VMMS has no authority over VRMS repair state and must not imply complete
  fleet roadworthiness without that data.
- The applied period and date basis must be clear when operational schedules
  and completed-cost data use different dates.
- Exports must match their stated scope and the data the UI displays.
- Reports should remain useful when exact duration data is unavailable without
  inventing hours.
- Loading, failure, stale, empty, and no-match states must communicate the
  source result rather than imply success after an error.

## Options considered

1. **Use canonical cost data and honest operational counts (recommended).**
   Reuse the costing source; remove synthetic downtime hours and show clearly
   labeled in-progress counts. Keep operational schedule filters distinct
   from completed-cost filters and make export scope visible.
2. **Keep the existing estimates with stronger labels.** Lowest effort, but
   the eight-hour constant and availability denominator remain difficult to
   interpret or compare.
3. **Add actual downtime tracking.** More accurate but requires a settled
   definition and reliable start/end data, potentially involving changes to
   maintenance workflow capture.

## Approved decision

Use Option 1. Attribute completed/verified costs by completion date using the
existing costing API, include parts and labor, and do not claim actual
downtime until explicit duration data exists. The VMMS Maintenance
Availability Estimate uses active vehicles as its denominator and current
`IN_PROGRESS` VMMS maintenance orders as unavailable; it does not represent
roadworthiness and excludes VRMS repair state. Improve filter context, export
scope, responsive controls, and recoverable error states without replacing
the existing report page or scheduled snapshot history.

## Tradeoffs

- **Benefits:** report figures can be reconciled to costing records and
  exports, with fewer misleading estimates and clearer user expectations.
- **Limitations:** no actual duration trend is available until the workflow
  records reliable downtime start/end events. Filtered schedule exports and
  canonical completed-cost reports have different date bases and must be
  labeled distinctly.
- **Excluded:** VRMS repair-state integration, income/profit, predictive
  failure claims, and new downtime persistence.

## Approval record

The user authorized implementation of specs 0018, 0019, and 0020 in order.
The decisions above were therefore treated as approved for implementation.
Verification remains separate from approval: builds passed, while browser,
runtime audit, migration deployment, responsive, and accessibility checks
remain open pending local acceptance.
