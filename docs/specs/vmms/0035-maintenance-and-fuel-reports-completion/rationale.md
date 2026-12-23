> Historical decision record. The current contract is [Module 7](../0015-fleet-dashboard-enhancement/index.md), based on VMMS repository behavior.

# 0035. Maintenance and fuel reports completion: rationale

Decision record for [index.md](index.md).

## Context

The report page already showed aggregate maintenance costs and supported
period-based exports, but the verified work-order cost records were not
visible. Users could see the total without seeing which vehicle, repair, parts,
and labor made it up. The fuel report had fleet and per-vehicle summaries, but
no view of monthly spend movement, and its anomaly log omitted the measured
efficiency and rolling baseline that explain why an entry was flagged.

The existing fuel seed wrote four fill-ups for TGD 908 and one anomaly. That
single-vehicle sample could not populate fleet, vehicle, or monthly views over
the twelve-month demo period. VMMS and demo-data.md describe a 36-truck fleet,
so fuel history should share that footprint and use the application anomaly
rule.

## Options considered

### Add full-page charts and a new reporting API

Deferred. The current API already returns verified completed-cost records,
fuel dates, station names, and anomaly baselines. Recomputing or duplicating
these rules in a new endpoint would increase contract and drift risk without
adding needed data.

### Add report detail to the existing page and reuse existing services (chosen)

Render the existing maintenance-cost rows with bounded search, sorting, and
pagination; aggregate returned non-voided fuel rows by month; show the existing
anomaly efficiency and rolling average with a derived percent drop. Keep export
authorization and selected-period boundaries intact.

**Advantages**:

- Users can trace maintenance totals to completed work orders and cost
  components without leaving the report.
- Fuel cost movement is visible by month and fuel anomalies are explainable
  from the values already used by detection.
- The UI remains consistent with VMMS and adds no API or schema surface.
- A review link sends the user to the existing anomaly queue and lets its
  existing role checks govern access.

**Tradeoffs**:

- The completed-cost table adds another dense report section. Search and
  pagination keep large periods usable; a separate detail route is not needed
  for the existing record fields.
- Monthly fuel bars are a period comparison, not a forecast or budget measure.
- Counts, arithmetic, and seed relationships were checked against local data;
  interactive role-specific browser acceptance remains outstanding.

## Seed decisions

- Generate 24 deterministic full-tank events per demo vehicle on a rolling
  twelve-month window, with 24 sequential odometer points per vehicle.
- Vary expected efficiency and fuel price by vehicle class and date. Anomaly
  liters are deliberately abnormal; persisted efficiency, rolling average,
  and threshold still use the application's existing helper.
- Seed recent open anomalies plus resolved historical cases so both report and
  triage workflow states are represented. Store corresponding audit fixtures
  idempotently and leave existing audit rows immutable.
- Keep the four earlier TGD 908 fill-up IDs stable while assigning new IDs to
  additional history. Preserve the existing seed's behavior for unrelated
  operational rows, partner integrations, and upload-owned attachment tables.

## Future enhancement

If the users need cost control beyond review, add fuel cost-per-kilometer and
maintenance cost-per-kilometer comparisons by vehicle and month, with an
explicit operational target. That decision needs approved fleet targets and
complete odometer coverage; a simple comparison to an invented benchmark would
be misleading.
