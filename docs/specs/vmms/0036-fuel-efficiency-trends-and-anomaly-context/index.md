# 0036. Fuel efficiency trends and anomaly context

**Status**: Implemented; production builds pass; database/browser verification pending  
**Scope**: [VMMS fuel expenses and anomaly handling](../../../scope/vmms/index.md#5-fuel-expenses-and-anomaly-handling) and [reports](../../../scope/vmms/index.md#7-reports-and-fleet-dashboard)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Make Fuel Management's efficiency view show period-based change over time and
keep its metrics independent of Fuel Log's local search and station filters.
Make anomaly findings explainable and reviewable over time by preserving the
detection threshold and baseline sample count with each finding, and by
allowing users to review open and resolved findings for the selected period.

## Contract

- The page's applied Manila entry-date range defines the data shown in both
  Efficiency Trends and Anomaly Detection. All Records means all dates.
- Fuel Log's local search, station, and vehicle filters apply only to Fuel Log.
- Efficiency uses valid, non-voided full-tank cycles. Show time buckets,
  weighted km/L, cycle counts, and an explicit insufficient-data state.
- Preserve the existing per-vehicle comparison and filters alongside the
  period trend, using the same applied-period fuel data.
- At anomaly creation, persist the configured threshold percentage and the
  number of valid prior cycle efficiencies used for that finding's rolling
  average. These values describe the original decision and never change when
  the setting changes later.
- Existing anomaly records may have null snapshot fields; the UI labels their
  detection context as unavailable instead of inventing historical values.
- The anomaly list supports Open, Resolved, and All statuses within the
  selected period. Keep the existing role, resolution, referral, and attachment
  rules.
- Extend the existing `FuelAnomaly` response additively with optional
  `thresholdPercent` and `baselineSamples` fields. Existing clients and
  unbounded operational callers remain compatible.

## Repositories

- `welinc-web-vmms`: shared KPI label wrapping; period-scoped trend buckets;
  isolate fuel log filters; anomaly status selection and decision context.
- `welinc-backend-vmms`: nullable anomaly snapshot columns, write-on-detection,
  and additive anomaly response fields.

## Acceptance criteria

1. Long KPI titles wrap without overlapping their icons or values.
2. Trend summaries and time buckets use only the selected period and valid
   non-voided full-tank cycles, independent of Fuel Log local filters.
3. Anomaly rows follow the selected period and can be viewed by Open,
   Resolved, or All status.
4. New anomaly rows preserve the exact threshold and baseline sample count
   used at detection; legacy rows do not claim unavailable metadata.
5. Anomaly detail shows actual efficiency, its baseline, percentage deviation,
   threshold, sample count, entry date, and separate detection date.
6. Existing exports, permissions, notifications, repairs/referrals, and
   maintenance/fuel record ownership remain unchanged.

## Implementation and verification status

- Implemented in VMMS web and core backend. Both production builds pass.
- The backend migration is authored but was not applied to any database.
- Browser behavior, data migration, and staging acceptance remain pending;
  see [verify.md](verify.md). No runtime acceptance is implied by build success.
