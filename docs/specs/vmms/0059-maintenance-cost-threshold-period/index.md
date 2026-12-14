# 0059. Maintenance cost threshold period

**Status**: Approved for implementation  
**Scope**: [Maintenance costing and reports](../../../scope/vmms/index.md#6-maintenance-costing-and-reports)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Let Admins set the maintenance high-cost threshold as a monthly or annual
amount, for both the fleet default and vehicle-specific overrides. Apply each
threshold against completed, Chief Mechanic-approved maintenance costs in
matching Manila calendar periods.

## Behavior

- Threshold cadence is `MONTHLY` or `ANNUAL` and belongs to each threshold
  amount. The fleet default and every vehicle override can have independent
  cadences.
- Existing thresholds migrate as `MONTHLY`, preserving their current meaning.
- Admin Settings lets Admins select a cadence when saving the fleet default or
  a vehicle override. Clearing a vehicle override restores both the fleet
  amount and its cadence. The vehicle override cadence is shown as inherited
  until an override amount is saved.
- A vehicle uses its override amount and cadence when configured; otherwise it
  uses the fleet default amount and cadence.
- Monthly limits are evaluated against full calendar-month totals; annual
  limits are evaluated against full calendar-year totals. Buckets use
  `Asia/Manila`. A truck is flagged when any bucket touched by the selected
  report range exceeds its effective threshold. The report's displayed costs
  and records remain bounded by its selected dates.
- A recurring high-cost candidate has three consecutive cadence buckets above
  the effective threshold, ending in the bucket containing the report's end
  date. This means three months for a monthly threshold and three years for an
  annual threshold.
- Admin threshold writes remain audited with the previous and new amount and
  cadence. Existing Admin-only authorization and positive PHP validation stay
  in effect.
- Existing API clients that omit cadence remain compatible: updates preserve
  the stored cadence; a newly created threshold defaults to `MONTHLY`.

## Acceptance criteria

1. Fleet default and vehicle override forms offer Monthly and Annual cadence
   choices and persist the choice with the amount.
2. An empty vehicle override inherits the fleet amount and cadence; clearing a
   saved override restores both.
3. Existing stored thresholds retain their amount and are treated as monthly
   after migration.
4. Threshold reads return fleet cadence and, for each vehicle, override and
   effective cadence alongside the matching amounts and source.
5. A monthly threshold is compared with full Manila calendar-month totals; an
   annual threshold is compared with full Manila calendar-year totals. A
   report flags a truck when any bucket touched by its selected range exceeds
   the effective threshold, while report totals and records stay date-bounded.
6. Recurring high-cost uses three consecutive monthly or annual buckets,
   according to the effective cadence, ending at the report end date.
7. Costing table and exports identify the effective cadence with the threshold
   amount.
8. Audit entries record the prior and new threshold amount and cadence for
   fleet and vehicle updates.
9. Admin-only writes, threshold validation, audit behavior, report filtering,
   and unrelated settings remain unchanged.

## API, data, and migration impact

- `MaintenanceCostingSetting` and `MaintenanceCostingVehicleThreshold` gain a
  cadence column defaulting to `MONTHLY`; a forward-only migration constrains
  values to `MONTHLY` and `ANNUAL`.
- Fleet and vehicle threshold audit rows gain previous/new cadence fields.
- `PATCH /maintenance-costing/threshold` and
  `PATCH /maintenance-costing/thresholds/:vehicleId` accept an optional
  `period` (`MONTHLY` or `ANNUAL`).
- `GET /maintenance-costing/thresholds` returns `fleetThresholdPeriod`, plus
  `overrideThresholdPeriod` and `effectiveThresholdPeriod` per vehicle.
- Maintenance costing dashboard responses return the effective cadence for
  each truck and the fleet cadence with the fleet default.
- No shared service, gateway, BMS, VRMS, or mobile contract changes.

## Affected repositories

- `welinc-backend-vmms`: persist, validate, audit, calculate cadence-based
  flags, and return the cadence in costing APIs and exports.
- `welinc-web-vmms`: Admin cadence selectors, inherited/effective cadence
  display, and cadence-aware threshold labels.
- Workspace VMMS specification: this contract and acceptance plan.

## Verification

See [verify.md](verify.md). Build/type checks do not demonstrate interactive
API or database acceptance.
