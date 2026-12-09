# 0072: VMMS maintenance holds (Flow B, routes B1 to B6)

**Status:** merged. Backend and web branch `BMS/vmms-maintenance-holds`; spec branch `docs/bms-vmms-maintenance-holds`.

Touches only `welinc-backend-bms` (dispatch), `welinc-web-bms` and BMS's parts of `docs/integration/bms-vmms-integration.md`.

## Problem

VMMS had no way to see a truck's trips or reserve its maintenance dates in BMS. Repair and maintenance come first, so the booking is what has to move.

## What it does

- **B1** upcoming schedule, **B2** date check (preview only).
- **B3** hold: 15 minutes. Booked trips don't stop it and are listed. Another schedule's hold or block does.
- **B4** confirm: the hold becomes the block, replacing the schedule's earlier one. **B5** release.
- An expired hold stops counting straight away.
- Assigning a truck on a held or blocked date is refused. Hold and assignment share a per-truck database lock (new).
- The scheduling calendar shows "Maintenance scheduled (VMMS WO-…)".
- On confirm, each confirmed trip on those dates: Booking "Needs Reschedule", Job Order "Pending", "Clashes with maintenance WO-…". Operations and Customer Support are notified, and the customer gets the existing "needs reschedule" email (spec 0067, worded "under maintenance").
- Customer Support's booking table shows "Clashes with maintenance WO-…" under the status.
- **B6** cancel: removes the block and checks the trips again. Statuses already set stay until staff resolve them.
- New table `vmms_maintenance_holds`.

## Testing

See [verify.md](verify.md).

## Deploy notes

- Run the dispatch migration `20261208120000_vmms_maintenance_holds`.
- VMMS can't call these routes until welinc-auth grants client `vmms` the scopes `schedule.read` and `maintenance.write` on audience `BMS`.
