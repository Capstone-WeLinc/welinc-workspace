# Verification — 0049 Maintenance cost threshold overrides

## Backend

- [ ] Admin can list global and vehicle threshold settings; non-Admin access
  is rejected.
- [ ] Admin can set, replace, and clear a vehicle override; non-Admin writes
  are rejected.
- [ ] Missing/soft-deleted vehicle IDs, invalid amounts, excessive precision,
  and unexpected properties are rejected without writes.
- [ ] No threshold disables flags; global fallback and vehicle override affect
  only the intended truck; equality is not flagged.
- [ ] The recurring-candidate rule uses each vehicle's effective threshold for
  all three consecutive monthly totals.
- [ ] Response and XLSX threshold/source fields match the calculation.
- [ ] Set and clear create append-only audit rows; existing global threshold
  audit behavior remains unchanged.
- [ ] Apply the additive migration to a local database and confirm existing
  global settings and audits are preserved.

## Web

- [ ] Admin Settings shows the fleet default and searchable vehicle list with
  inherited/override state.
- [ ] Save and reset update the correct vehicle; failure retains the draft and
  gives an actionable message.
- [ ] Narrow viewport keeps vehicle identity, amount, and edit/reset controls
  usable.
- [ ] Operations can read costing reports but cannot access threshold
  administration.
- [ ] Maintenance Costing displays the effective threshold/source and routes
  Admins to Settings; filters, flags, period totals, and exports remain usable.

## Delivery status

- Backend and web implementation is present in the working tree. Automated
  checks were not run for this change. All checklist items remain unchecked
  until their specified automated, migration, or interactive verification is
  completed.
- The migration is authored but has not been applied to a database. Browser
  acceptance and role-based runtime verification remain pending.

