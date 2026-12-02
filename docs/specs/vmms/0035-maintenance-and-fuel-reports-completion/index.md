# 0035. Maintenance and fuel reports completion

**Status**: Implemented in local VMMS web and backend seed; interactive browser acceptance pending
**Scope**: [Cost and reporting](../../../scope/vmms/index.md#6-cost-and-reporting)

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## Summary

Make the existing maintenance and fuel reports useful for reviewing individual
records and period trends. Show completed, verified maintenance costs in a
searchable and sortable table, summarize parts and labor, add a monthly fuel
spend view, and include the efficiency change behind each fuel anomaly with a
link to the anomaly queue. Keep current VMMS tabs, date controls, tables, export
behavior, and visual language.

## Sources and decisions

- VMMS requirements FR-23.3, FR-24.1, and FR-26.1 to FR-26.3 in the [VMMS scope](../../../scope/vmms/index.md).
- Existing VMMS reporting endpoints and their current `reportPeriod`, verified
  maintenance-cost records, fuel fill-ups, and anomaly efficiency baselines.
- VRMS reporting conventions for clear period context and sectioned data views.
  VMMS remains the visual and interaction authority for its own screens.
- User request to recommend and complete the Maintenance Reports and Fuel
  Reports experience and seed realistic fuel report and anomaly data.

## Behavior

### Maintenance report

- Show individual completed and verified maintenance-cost rows for the
  selected report period, including work order, vehicle, completed date,
  service type, mechanic, parts, labor, and total.
- Provide text search, completion-date or total-cost sorting, and pagination.
- Summarize parts and labor separately. Existing authorized exports continue
  to represent the full selected report period.

### Fuel report

- Show monthly fuel spend for the selected period, based on non-voided entries,
  alongside existing fleet-wide and per-vehicle cost and efficiency reports.
- Show anomaly count with open/resolved status context.
- The anomaly log includes the recorded efficiency, rolling average, percent
  drop, severity, status, station, and note. Its review action opens the Fuel
  Management anomaly queue; it does not grant workflow access.
- Exported anomaly rows include the same measured values displayed in the log.

### Demo fuel history

- Seed 24 full-tank fill-ups for each of the 36 demo vehicles over a rolling
  twelve-month period, assigned to a station near the vehicle's garage.
- Use deterministic fixture IDs, plausible class-specific distance and fuel
  values, variable diesel prices, and totals calculated from liters multiplied
  by price per liter.
- Seed six anomalies (open and resolved examples) using the persisted threshold
  and the same fuel-efficiency rule as the service. Each anomaly links to its
  fill-up and has corresponding immutable audit history.
- Keep existing manual integration rows, attachment metadata, and unrelated
  operational data outside the automated seed, per [spec 0027](../0027-complete-vmms-demo-seed/index.md)
  and [demo-data.md](../../../integration/demo-data.md).

## API and data impact

- No API contract or database schema changes.
- Fuel report calculations use the existing filtered report response; cost
  records use the existing completion-date costing response.
- Only VMMS web code, VMMS seed code, and VMMS-owned documentation are changed.

## Acceptance criteria

1. Maintenance managers can inspect, search, sort, and page through completed
   verified cost rows for the selected period and distinguish parts from labor.
2. Fuel managers can compare monthly spend and see the efficiency drop that
   caused an anomaly, its workflow status, and where to review it.
3. Fuel report views show meaningful records over the rolling year across the
   full demo fleet, not only a small history for one vehicle.
4. Re-running the seed refreshes only deterministic fixtures and leaves
   protected records and attachment/integration exclusions intact.
5. The web and backend builds pass; persisted seed coverage and fuel arithmetic,
   odometer ordering, and anomaly threshold rules are verified in local
   development data.

## Verification status

See [verify.md](verify.md). Build and local fuel-data checks passed. Interactive
browser acceptance and a second run of the expanded seed remain pending.
