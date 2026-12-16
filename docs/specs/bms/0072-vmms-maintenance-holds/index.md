# 0072: VMMS maintenance holds (Flow B, routes B1 to B6)

**Status:** B1 to B6 merged; the schedule feed (added 2026-12-11, branch `BMS/vmms-schedule-feed`) is merged and switched off. It asks for `maintenance.schedule.read` (restored 2026-12-16); switching it on needs that grant applied in each environment and the VMMS feed verified.

B1 to B6: Backend and web branch `BMS/vmms-maintenance-holds`; spec branch `docs/bms-vmms-maintenance-holds`.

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

## Schedule feed and review (added 2026-12-11)

VMMS saves and owns its schedules without calling BMS. BMS reads them and blocks its own dispatch. BMS never writes to VMMS. The contract is VMMS's ([vmms/0045](../../vmms/0045-bms-maintenance-hold-caller/index.md), route B7 in the [integration document](../../../integration/bms-vmms-integration.md)).

B1 to B6 are superseded by it. BMS keeps them until holds already made are settled.

### What BMS does

- Every minute, reads every page of `GET /vmms/integrations/bms/maintenance-schedules` with a `maintenance.schedule.read` token for audience `VMMS`. A failed page changes nothing.
- A new or moved schedule blocks the truck on its `serviceDate` at once, as **pending**: assignment is refused (409 `VEHICLE_MAINTENANCE_PENDING`), booked trips are not touched yet, and Operations is notified.
- Admin or Operations review it on the Scheduling page ("Maintenance to review").
  - **Approve:** a confirmed block, as in B4: booked trips are flagged, and staff and customers are told.
  - **Reject** (reason required): only the reason is saved. The truck stays blocked until VMMS changes the schedule. Staff tell VMMS themselves.
- **Moved:** the new date is pending; an approved block on the old date stays until the new one is approved.
- **Cancelled, completed or deleted:** the block is removed and trips are checked again.
- An older or repeated version is ignored. A schedule missing from the feed is left as it is. A live schedule with no truck or date is skipped and logged.
- **Out of date:** after 5 minutes without a successful read, the Scheduling page warns staff to check with VMMS. Known blocks stay and assignment stays allowed. The last read time is kept in memory.

### Needed before switching on

1. Apply the `maintenance.schedule.read` grant for client `bms`, audience `VMMS` (in welinc-auth's client seed since 2026-12-14) in each environment; Flow A continues to use `fleet.read`.
2. VMMS's feed verified and deployed.
3. Dispatch migration `20261211120000_vmms_schedule_review`; rebuild dispatch, booking (new notification category, spec 0077) and web.
4. `BMS_VMMS_SCHEDULE_FEED_ENABLED=true` on dispatch.

### Open with VMMS

- Whether a job lasting several days should block every day (the feed also sends start and expected return dates).
- Their document asks BMS to reconcile before accepting assignments while the feed is out of date; BMS only warns, so that a VMMS outage does not stop dispatch.
