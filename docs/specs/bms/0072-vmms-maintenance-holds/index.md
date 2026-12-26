# 0072: VMMMS maintenance holds (Flow B, routes B1 to B6)

**Status:** B1 to B6 merged; the schedule feed is merged and switched off. It asks for `maintenance.schedule.read`; switching it on needs that grant applied in each environment and the VMMMS feed verified. Acknowledge in place of Approve and Reject, flagging on ingest and per trip resolution are built locally (2026-12-17), tested against the local VMMMS feed, and merged. The confirmation dialog on Acknowledge is merged (2026-12-25). The collapsible banner is merged (2026-12-26). Its button restyle is built locally, not yet in a pull request.

B1 to B6: Backend and web branch `BMS/vmms-maintenance-holds`; spec branch `docs/bms-vmms-maintenance-holds`.

Touches only `welinc-backend-bms` (dispatch), `welinc-web-bms` and BMS's parts of `docs/integration/bms-vmms-integration.md`.

## Problem

VMMMS had no way to see a truck's trips or reserve its maintenance dates in BMS. Repair and maintenance come first, so the booking is what has to move.

## What it does

- **B1** upcoming schedule, **B2** date check (preview only).
- **B3** hold: 15 minutes. Booked trips don't stop it and are listed. Another schedule's hold or block does.
- **B4** confirm: the hold becomes the block, replacing the schedule's earlier one. **B5** release.
- An expired hold stops counting straight away.
- Assigning a truck on a held or blocked date is refused. Hold and assignment share a per-truck database lock (new).
- The scheduling calendar shows "Maintenance scheduled (VMMMS WO-…)" (Admin only since 2026-12-21: Operations' calendar shows bookings only, see [0082](../0082-scheduling-calendar-redesign/index.md)).
- On confirm, each confirmed trip on those dates: Booking "Needs Reschedule", Job Order "Pending", "Clashes with maintenance WO-…". Operations and Customer Support are notified, and the customer gets the existing "needs reschedule" email (spec 0067, worded "under maintenance").
- Customer Support's booking table shows "Clashes with maintenance WO-…" under the status.
- **B6** cancel: removes the block and checks the trips again. Statuses already set stay until staff resolve them.
- New table `vmms_maintenance_holds`.

## Testing

See [verify.md](verify.md).

## Deploy notes

- Run the dispatch migration `20261208120000_vmms_maintenance_holds`.
- VMMMS can't call these routes until welinc-auth grants client `vmms` the scopes `schedule.read` and `maintenance.write` on audience `BMS`.

## Schedule feed, acknowledgment and resolution (added 2026-12-11, revised 2026-12-16)

VMMMS saves and owns its schedules without calling BMS. BMS reads them and blocks its own dispatch. BMS never writes to VMMMS. The contract is VMMMS's ([vmms/0045](../../vmms/0045-bms-maintenance-hold-caller/index.md), route B7 in the [integration document](../../../integration/bms-vmms-integration.md)).

B1 to B6 are superseded by it. BMS keeps them until holds already made are settled.

### What BMS does

This is the target behaviour. It follows [the integration document](../../../integration/bms-vmms-integration.md#flow-b-versioned-maintenance-schedule-feed-vmmms--bms).

**Reading the feed (unchanged)**

- Every minute, reads every page of `GET /vmms/integrations/bms/maintenance-schedules` with a `maintenance.schedule.read` token for audience `VMMS`. A failed page changes nothing.
- An older or repeated version is ignored. A schedule missing from the feed is left as it is. A live schedule with no truck or date is skipped and logged.
- **Out of date:** after 5 minutes without a successful read, the Scheduling page warns staff to check with VMMMS. Known blocks stay and assignment stays allowed. The last read time is kept in memory.

**On ingesting an active schedule, without waiting for anyone**

- The truck is blocked on `serviceDate` with a local provisional block. Assigning it is refused (409 `VEHICLE_MAINTENANCE_PENDING`, "This truck is blocked for maintenance on this date (VMMMS WO-…).").
- Every existing trip that overlaps is found and flagged: Booking "Needs Reschedule", Job Order "Pending", "Clashes with maintenance WO-…".
- Operations and Customer Support are notified, including when no trip overlaps (Operations only).

**Acknowledge**

- The only action on a schedule, in "Maintenance to review" on the Scheduling page, for Operations. There is no Approve, Accept or Reject.
- Clicking it opens a confirmation dialog first (added 2026-12-25), with **Acknowledge** and **Cancel**. The dialog shows the truck, work order and maintenance dates, and every affected booking date (trips not yet Resolved) with its booking number, client and status. With none it says "There are no affected booking dates during the set maintenance schedule." Acknowledge saves as before; Cancel closes the dialog and changes nothing. The booking rows in the list no longer repeat the service date. Layout (redesigned 2026-12-25 from a reference image): a maintenance card with the truck, date range and number of days, then "Affected bookings" with a count and one card per booking (date tile, client, booking number, status).
- Records who acknowledged which schedule version and when. It changes no block, booking, Job Order or conflict, and nothing is sent to VMMMS.
- Admin sees the schedule, its acknowledgment and its conflicts, but does not acknowledge.
- A new truck or date starts again at Not acknowledged.

**Resolving affected trips**

- After acknowledging, Operations resolves each trip by assigning another available truck (the date stays) or by rescheduling it through the existing reschedule process.
- With no replacement truck, the trip shows that Customer Support must reschedule the booking first ([0056](../0056-needs-reschedule-job-order-exclusion/index.md)). Operations assigns a truck once the new date is in effect.
- Resolution is tracked per trip, apart from acknowledgment: **Open**, **Waiting for Customer Support**, **Resolved**. An acknowledged schedule with an open or waiting trip stays in the list. Since 2026-12-26 the banner lists only unacknowledged schedules, so an acknowledged one leaves it at once, even with a trip open or waiting. Those trips stay flagged "Needs Reschedule" in the booking lists.

**When VMMMS publishes a newer version**

- The block stays until a newer version moves, cancels, completes or deletes the schedule.
- **Moved:** the block moves to the new truck and date at once, trips are checked for both, and the schedule needs a new acknowledgment.
- **Cancelled, completed or deleted:** the block is removed, trips are checked again and the conflicts it caused are cleared. Statuses already set stay until staff resolve them.

### Acceptance criteria

1. A newly read active schedule blocks the truck and date, and flags every overlapping trip, before anyone acts.
2. The only schedule action offered is Acknowledge; Approve and Reject are gone from the page and the API.
3. Acknowledging records the user, time and version, and changes nothing else. Nothing is written to VMMMS.
4. Acknowledgment and resolution are stored separately. The banner starts collapsed (its toggle button looks like the Filters button, with a chevron, and its border turns black on hover and keyboard focus), shows the number of unacknowledged schedules, and hides when there are none (unless the feed is out of date).
5. A trip is resolved by a replacement truck or a new date. With no replacement truck, only Customer Support can move it forward.
6. Only a newer moved, cancelled, completed or deleted version releases a block.
7. VMMMS saves schedules with BMS stopped, unacknowledged or unavailable.
8. Nothing is acknowledged until the user confirms in the dialog; the dialog lists the affected booking dates or says there are none.

### As built (2026-12-17)

- A feed block stays `PENDING` in `vmms_maintenance_holds` and counts like a confirmed one; acknowledging records `acknowledged_version` with who and when.
- `vmms_maintenance_conflicts` remembers each trip a block clashed with. Resolution is worked out when the list is read: Resolved once the trip has left that truck or date.
- "Waiting for Customer Support" means no other AVAILABLE truck of the customer's type is free and unblocked that day.
- `DONE` is read as closed, with `CANCELLED`, `COMPLETED` and deleted.
- Customer email (decided 2026-12-18): flagging a trip sends nothing. `markNeedsReschedule` emails only when the caller passes `notify: true`, which nothing does. The customer is emailed by the existing reschedule flow when staff move the booking to another date; a truck swap sends no email.
- Stale feed (decided 2026-12-18): a warning on the Maintenance panel after 5 minutes without a successful read, and a "Maintenance schedule not recently verified" note in the assign window. Trucks with known or provisional blocks stay refused; other assignments are allowed. The next successful poll (every minute) re-applies and validates the schedules.
- Old B1-B6 routes: left in place. Nothing calls them and the local database has no old holds. Before removing them, check staging for holds in state HELD or CONFIRMED with no schedule version.

### Needed before switching on

1. Apply the `maintenance.schedule.read` grant for client `bms`, audience `VMMS` (in welinc-auth's client seed since 2026-12-14) in each environment; Flow A continues to use `fleet.read`.
2. VMMMS's feed verified and deployed.
3. Dispatch migrations `20261211120000_vmms_schedule_review` and `20261217120000_vmms_maintenance_acknowledge`; rebuild dispatch, booking (new notification category, spec 0077) and web.
4. `BMS_VMMS_SCHEDULE_FEED_ENABLED=true` on dispatch.

### Open with VMMMS

- Whether a job lasting several days should block every day (the feed also sends start and expected return dates).
- Their spec 0045 still says BMS confirms or rejects; VMMMS needs to align it.
- Their document asks BMS to reconcile before accepting assignments while the feed is out of date; BMS warns and keeps refusing only trucks with known blocks, so that a VMMMS outage does not stop dispatch. VMMMS to confirm.
