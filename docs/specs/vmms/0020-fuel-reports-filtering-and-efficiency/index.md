# 0020. Fuel reports filtering and efficiency

**Status**: Implemented; production builds pass, runtime acceptance remains pending
**Scope**: [Reports and fleet dashboard](../../../scope/vmms/index.md#7-reports-and-fleet-dashboard)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Keep the existing fleet-wide, per-vehicle, anomaly, and fuel-log report views
while applying consistent date bounds, weighted fuel efficiency, audited
exports, and explicit data states. The core VMMS fuel service remains the
authority for fuel records and access.

## Source requirements and related specifications

- VMMS Module 7, BR-23 to BR-26, FR-23.* to FR-26.*, SC-14, and SC-15.
- Fuel calculation, voiding, and role behavior from [Module 5](../../../scope/vmms/index.md#5-fuel-expenses-and-anomaly-handling)
  and [0005 Fuel receipt scanning](../0005-fuel-receipt-scanning/index.md).
- Existing scheduled summaries remain defined by the
  [scheduled reports specification](../../../../welinc-backend-vmms/docs/specs/vmms/scheduled-reports-and-escalations/index.md).

## Implemented behavior

### Period filters and data states

- Treat the selected period as inclusive calendar dates on fuel-entry date.
  The Maintenance Reports fuel tab uses shared Manila date-only ranges and
  sends the bounds to `GET /fuel/report`; Fuel Management sends its selected
  bounds to `GET /fuel`. Database `entryDate` remains date-only.
- Fleet-wide, per-vehicle, and anomaly views share the report period. The
  per-vehicle view no longer has a competing local date picker. The anomaly
  report filters by linked fill-up date and displays detection time
  separately; the operational anomaly endpoint remains unbounded by default.
- Fuel Management exposes refresh errors and disables exports while data is
  refreshing or stale. Maintenance Reports clears the previous report during
  a period load, distinguishes loading/failure/empty states, and disables
  exports unless current data is available.
- The report views retain filtered rows and period context in their exports;
  no all-history client-side filtering is used for Maintenance Reports.

### Efficiency

- Exclude voided entries and use only efficiency values produced by the
  existing full-tank-cycle calculation.
- Define fleet efficiency as total valid distance divided by total valid fuel
  for eligible cycles, not a simple average of per-fill-up km/L values.
- Backend report totals/summaries and web fuel summaries use weighted
  distance/fuel across valid full-tank cycles. They show valid cycle counts,
  label km/L, and preserve `Insufficient Data` rather than reporting zero.

### UI/UX, exports, and audit

- CSV, PDF, and Excel export are available for fleet-wide, per-vehicle, and
  anomaly reports; Fuel Log also offers CSV alongside PDF/XLSX. Export rows
  match the current period and visible subfilters, with voided rows excluded.
- Every export is gated on successful audit authorization. The existing
  `REPORT_EXPORTED` event records format, view, effective bounds, actor, and
  bounded filter metadata only; it stores no report rows or sensitive values.
- Export authorization failures are displayed in the report context. Tables
  retain responsive overflow and the existing VMMS report styling.
- Do not add a new audit store or log report data values.

## API, data, and migration impact

- Added optional `from`/`to` parameters to the anomaly endpoint; omitting them
  preserves its existing operational workflow. `GET /fuel/report` returns
  period-bounded anomalies and valid-cycle aggregate fields.
- The existing fuel audit JSON stores the view and bounded filters; no
  schema migration or new audit store was needed for this spec.
- No fuel-record authority moved to the analytics service.

## Security and failure behavior

- Preserve Admin/Operations report access and backend authorization.
- Keep voided records out of operational totals and exports.
- Surface invalid date ranges and API/export failures explicitly; do not
  silently substitute all-time results or present retained stale data as
  current.
- Export only authorized, filtered fields; exclude income/profit data.

## Affected repositories

- `welinc-web-vmms`: shared report filters/context, anomaly period membership,
  weighted efficiency presentation, CSV export, stale/error/empty states, and
  export metadata.
- `welinc-backend-vmms`: bounded anomaly filtering, weighted report
  aggregates, date validation, and bounded export-audit metadata.
- No shared service, portal, gateway, analytics authority, mobile, or
  cross-system change is included.

## Acceptance criteria

1. Period filtering uses Manila entry-date boundaries and applies to all report
   views and exports.
2. Anomaly rows are filtered by linked fill-up date and separately show their
   detection date.
3. Fuel summaries exclude voided records and aggregate valid full-tank-cycle
   distance and fuel consistently; insufficient data remains explicit.
4. CSV/PDF/Excel results match the visible filtered report and selected view.
5. Export audit events record the approved effective period, view, format, and
   actor without storing report contents.
6. Loading, error, empty, and invalid-range states are distinguishable; API
   failure never appears as a successful empty report.
7. Admin/Operations access and existing fuel-entry, voiding, anomaly, and
   escalation rules remain unchanged.

## Implementation and verification status

- The web and backend production builds pass. No tests were run in accordance
  with VMMS repository guidance.
- Browser-level date-boundary, export-file, audit persistence, and
  responsive/accessibility acceptance checks remain outstanding; see
  [verify.md](verify.md).
- Do not mark runtime acceptance complete based on build success alone.
