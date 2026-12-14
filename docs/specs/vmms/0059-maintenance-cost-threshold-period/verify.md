# Verify: maintenance cost threshold period · spec 0059

Checklist derived from [acceptance criteria](index.md).

## API and data

- [ ] Apply the migration to a database with existing fleet and vehicle
  thresholds; verify amounts are preserved and periods become `MONTHLY` ->
  AC-3.
- [ ] Verify threshold DTOs accept only `MONTHLY` and `ANNUAL`, preserve stored
  cadence for legacy amount-only updates, and default new settings to monthly
  -> AC-1, AC-3, AC-9.
- [ ] Verify threshold reads return fleet, override, and effective cadence
  values with existing source and amount fields -> AC-4.
- [ ] Verify monthly and annual flags use full Asia/Manila calendar buckets
  touched by the report range while report totals and records stay bounded ->
  AC-5.
- [ ] Verify recurrence requires the last three consecutive buckets at the
  effective cadence -> AC-6.
- [ ] Verify fleet and vehicle audit rows capture previous/new amount and
  cadence; unauthorized roles remain denied -> AC-8, AC-9.

## Web

- [ ] Verify Admins can select and save fleet Monthly/Annual cadence with the
  threshold amount -> AC-1.
- [ ] Verify Admin vehicle override rows save cadence with the amount, show
  inherited fleet cadence for empty overrides, and restore both amount and
  cadence when cleared -> AC-1, AC-2.
- [ ] Verify costing rows and exports display the effective threshold cadence
  alongside its amount -> AC-7.
- [ ] Verify report totals, date filters, export restrictions, errors, and
  existing fuel settings remain unchanged -> AC-9.

## Checks

- [ ] Run backend build/type checks and the focused maintenance costing tests.
- [ ] Run web type/build checks.
- [ ] Record database migration execution and interactive API/UI acceptance
  separately from compile evidence.
