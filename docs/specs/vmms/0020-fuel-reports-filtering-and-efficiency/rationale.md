> Historical decision record. The current contract is [Module 7](../0015-fleet-dashboard-enhancement/index.md), based on VMMS repository behavior.

# Rationale — 0020 Fuel reports filtering and efficiency

## Context

Before this implementation, the VMMS web experience already had period
selection, date-bounded fuel-entry requests, filtered KPIs, and PDF/XLSX
exports. The Fuel Log also supports vehicle, date, station, and text filters.
These filters and the selected period are applied to fuel-entry data; anomaly
records are fetched separately and do not follow the selected period. The web
UI does not offer CSV, weighted fleet efficiency, or complete
report-view/filter context in export audits.

Fuel calculations are based on valid consecutive full-tank cycles, and voided
records are excluded from operational totals. Existing summaries average
available per-fill-up efficiency values; a simple mean can differ from total
valid distance divided by total valid fuel. The existing page shows errors but
can retain prior data after refresh failure without identifying that data as
stale.

## Forces

- The core VMMS fuel service owns fuel records, void status, and access rules.
- Fuel entry dates are stored as date-only values. Anomaly detection can occur
  after its linked fill-up date, so the report must show and distinguish both.
- Efficiency must preserve the existing full-tank validation and
  insufficient-data rules.
- Export contents, audit metadata, and the visible report context must match
  what the user selected, including preset periods and subfilters.
- Analytics remains a derived read model, not the authority for current fuel
  records or authorization.
- The enhancement should fit the existing report surfaces rather than
  introducing a separate reporting workflow.

## Options considered

1. **Use entry-date periods, linked-fill-up anomaly filtering, and
   distance/fuel-weighted efficiency (recommended).** Aligns reports to the
   fuel transaction and existing cycle-based calculation. Present one clear
   report toolbar with visible active filters, consistent across views.
2. **Filter anomalies by detection date and average displayed efficiency
   values.** Simple but can show anomalies whose fuel event falls outside the
   selected period and can skew fleet efficiency.
3. **Keep all filtering client-side.** Simpler for the current page but can
   transfer unnecessary history and makes API failure/stale states harder to
   manage.

## Decision

Option 1 was selected for implementation. Preserve inclusive date-only
fuel-entry periods, filter report anomalies by linked fill-up date, show
detection time separately, and calculate fleet efficiency from valid cycle
distance and fuel. Use the existing server-side date filters and add the
bounded anomaly query and report aggregates. Keep the report UI in its
existing VMMS surfaces, with shared period context and explicit
stale/error/empty states.

## Tradeoffs

- **Benefits:** comparable period totals, consistent anomaly context, less
  unnecessary data transfer, more meaningful fleet efficiency, and clearer
  report-to-export parity.
- **Costs/limits:** the additive anomaly query, weighted report aggregates,
  CSV generation, and richer audit context extend both VMMS API and web work.
- **Excluded:** new anomaly escalation policy, new fuel data model, analytics
  service authority, and income/profit reporting.

## Implemented choices

- Fuel-entry date defines period membership; linked fill-up date defines
  anomaly membership, while detection time remains separately displayed.
- Weighted efficiency uses valid full-tank cycles only. Voided, partial, and
  invalid cycles do not contribute; missing cycles remain `Insufficient Data`.
- CSV is available for the three report views and Fuel Log. The export audit
  records the view, format, effective dates, actor, and bounded filter
  metadata, without report contents.
- Refresh failures are visible and prevent exporting stale data. Report
  failures remain distinct from an empty result.
- Maintenance Reports uses the shared period control rather than duplicating
  a per-vehicle date picker.
