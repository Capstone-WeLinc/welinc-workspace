# BMS with VMMS (trucks and maintenance)

How BMS works with the trucks system. VMMS owns the trucks and plans maintenance. BMS plans bookings and Job Orders around them. Two flows: **A**, the fleet list and truck availability (VMMS > BMS); and **B**, maintenance dates that bookings move around, protected by a short hold (VMMS <> BMS). Your checklist is first. The exact routes and payloads are in the [reference](#reference) below.

The rules every call follows (tokens, duplicates, the retry rule) are in [how every call works](#how-every-call-works) below. Repairs with VRMS are in [bms-vrms-integration.md](bms-vrms-integration.md).

## BMS checklist

Flow A's VMMS fleet reads and outbound availability/fleet-change events are implemented locally. The shared runtime acceptance items below remain separate from source and unit-test completion.

**Flow A, fleet and availability:**

- [x] **Read the fleet from VMMS** (route A1), with the list cached 30 s. Built: `bms-dispatch-service/src/fleet/vmms-fleet.provider.ts`.
- [x] **Check the truck fresh before assigning:** refuse a truck that isn't Available or is deleted with 409 `VEHICLE_UNAVAILABLE`, and answer 503 `FLEET_UNAVAILABLE` when VMMS is offline. Built: `vmms-fleet.provider.ts` and `fleet.service.ts`.
- [x] **Route your gateway:** add `/bms/integrations/vmms/*` to `bms-gateway/src/routes.ts`. Built ([BMS spec 0025](../specs/bms/0025-vmms-fleet-receivers/index.md)): dispatch checks the service token, the scope and client `vmms`.
- [x] **Receive truck status changes** ([route A2](#route-a2-truck-status-vmms-sends-bms-receives)). Built (spec 0025): BMS keeps the latest status per truck, highest version only. BMS receiver was checked live; the current VMMS sender fix still needs joint runtime acceptance.
- [x] **Receive fleet changes** ([route A3](#route-a3-fleet-change-vmms-sends-bms-receives)) and read the record fresh (route A1), like VRMS does. Built (spec 0025): BMS drops its cached lists, so the next read goes to VMMS. BMS handles `VEHICLE_DEACTIVATED` and `VEHICLE_DELETED` by flagging the truck's upcoming work.
- [x] **Flag only the affected work:** unavailable trucks set affected assigned Bookings to "Needs Reschedule" and corresponding Job Orders to "Pending", and notify Operations and Customer Support. A Job Order remains stored but is hidden from Operations and driver/helper Job Order lists while its Booking needs rescheduling; it returns through the normal flow after staff reschedule the Booking and confirm a complete assignment. Trip-impact windows continue to use a future `expectedBackAt` in BMS's vehicle dispatch profile when present; otherwise they use the next 7 Manila calendar days. Deactivated or deleted trucks flag every upcoming trip. When impact clears, statuses remain for staff to resolve. BMS fleet views also display the VMMS work-order estimate for `UNDER_MAINTENANCE`; repair estimates remain VRMS-owned.
- [x] **Refuse every unassignable truck** with a reason ([when assignment is refused](#when-assignment-is-refused)), including deactivated and deleted trucks. The specific lifecycle reason is available only when BMS received the corresponding A3 event; otherwise BMS uses a safe generic message.
- [x] **Run the daily catch-up** ([daily catch-up](#daily-catch-up)): reconcile the uncached full list (route A1) on startup, every 30 seconds, and daily at 02:00 Asia/Manila; correct status and re-evaluate affected trips.
- [x] **Update the availability page without a manual refresh:** the visible vehicle list refreshes every five seconds while the page is visible and the vehicle tab is selected.
- [x] **Filter by garage and truck type**, next to the status filter. For example: "Available trucks in the Valenzuela garage". Built ([BMS spec 0026](../specs/bms/0026-fleet-page-filters-and-offline-list/index.md)).
- [x] **Show "Managed in VMMS"** on the truck page instead of edit buttons. Built (spec 0026): a note in the truck details window.
- [x] **Keep the last fleet list** and show it with "VMMS offline, last updated Nov 21, 9:40 AM" when VMMS can't be reached. Assigning still reads fresh and refuses with 503 ([fleet-api.md](fleet-api.md#bms-rules)): showing an old copy is fine, acting on one isn't. Built (spec 0026): the copy is kept in memory, so a dispatch restart while VMMS is down loses it.

**Flow B, maintenance:**

- [x] **Serve the truck's upcoming schedule** to VMMS ([route B1](#route-b1-upcoming-schedule-bms-serves)): the same answer as repair route 9. Built, not yet tried with a real VMMS token ([BMS spec 0072](../specs/bms/0072-vmms-maintenance-holds/index.md)).
- [x] **Serve the date check** ([route B2](#route-b2-date-check-bms-serves)): the trips that would have to move, and any other maintenance on those days. It's a preview only: it holds nothing. Built, not yet tried with a real VMMS token ([BMS spec 0072](../specs/bms/0072-vmms-maintenance-holds/index.md)).
- [x] **Serve the hold request** ([route B3](#route-b3-hold-request-vmms-calls-bms-serves)): create the hold even when trips are booked on those dates, and list them, under the same per-truck lock dispatch uses to assign. Refuse only when another hold or block already has the dates. Built, not yet tried with a real VMMS token ([BMS spec 0072](../specs/bms/0072-vmms-maintenance-holds/index.md)).
- [x] **Serve hold confirm and release** ([routes B4 and B5](#routes-b4-and-b5-confirm-and-release-vmms-calls-bms-serves)). Confirm turns the hold into the permanent date block and shows "Maintenance scheduled (VMMS WO-…)" on the calendar. Release removes it. Built, not yet tried with a real VMMS token ([BMS spec 0072](../specs/bms/0072-vmms-maintenance-holds/index.md)).
- [x] **Let holds expire** after the agreed timeout ([hold timeout](#hold-timeout)). An expired hold stops blocking straight away, without waiting for a cleanup job. Built, not yet tried with a real VMMS token ([BMS spec 0072](../specs/bms/0072-vmms-maintenance-holds/index.md)).
- [x] **Receive cancellations** ([route B6](#route-b6-cancellation-vmms-sends-bms-receives)): remove the block and check the truck's bookings again. Built, not yet tried with a real VMMS token ([BMS spec 0072](../specs/bms/0072-vmms-maintenance-holds/index.md)).
- [x] **Move the clashing bookings,** once the hold is confirmed: Booking "Needs Reschedule", Job Order "Pending", "Clashes with maintenance WO-…", and notify Operations and Customer Support. Staff pick the new booking date. Built, not yet tried with a real VMMS token ([BMS spec 0072](../specs/bms/0072-vmms-maintenance-holds/index.md)).
- [x] **Refuse assignment on a held or blocked date**, naming the WO (or "maintenance being scheduled in VMMS" for a hold), so the dispatcher picks another truck. Built, not yet tried with a real VMMS token ([BMS spec 0072](../specs/bms/0072-vmms-maintenance-holds/index.md)).

- [ ] **Flow A joint runtime acceptance:** re-run the end-to-end scenarios below after the current VMMS sender fixes. VMMS source and focused unit evidence are complete; this post-fix runtime check is not.
- [ ] **Flow B joint runtime acceptance:** complete the scenarios below after the caller code, grants, and deployed routes are available.

## VMMS checklist

Flow A's VMMS source implementation and focused unit checks are complete. Flow B caller code now exists locally in VMMS; shared-auth grants, deployment, and joint runtime acceptance remain open.

- [x] **Flow A A2 sender:** the advisory-lock transaction uses Prisma `$executeRaw`; HTTP 400 is terminal, later vehicle versions can proceed, and transient failures retain per-vehicle ordering. Focused service tests cover the lock, payload, retries, ordering, and terminal 400.
- [x] **Flow A A3 sender:** HTTP 400 from either target is retained as a target-specific terminal error and is excluded from retries; transient delivery failures remain retryable. Focused service tests cover the BMS 400 path and transient retry behavior.
- [x] **Flow A A1 inactive-vehicle behavior:** fleet lists contain only active, non-deleted vehicles; detail reads return 404 for inactive, deleted, or unknown IDs. Active detail responses include `availabilityVersion` and `isAssignable`. BMS uses the A3 `VEHICLE_DEACTIVATED`/`VEHICLE_DELETED` event for a specific lifecycle reason and treats an A1 404 as unassignable. No `isActive` field is needed on an active-only response.
- [x] **Flow B, read the schedule:** VMMS displays the B1 upcoming assignments and B2 date conflicts before staff reserve dates. Source implementation exists; runtime is not yet verified.
- [x] **Flow B, hold the dates:** VMMS requests B3 before saving the schedule. BMS rechecks atomically; booked trips are returned for explicit Operations review.
- [x] **Flow B, repairs come first:** moving a schedule uses B3 with the same schedule ID, then confirms the new block with B4. BMS replaces the prior block when B4 succeeds.
- [x] **Flow B, confirm or release:** VMMS queues B4 after schedule commit and queues B5 after a failed write or explicit unconfirmed-hold release. The ordered outbox exposes failed events and expired-hold conflicts to VMMS staff.
- [x] **Flow B, recover an expired hold:** a 410 triggers a replacement hold for the same dates. New conflicts are exposed to Operations for acknowledgement before retry.
- [x] **Flow B, move and cancel:** schedule moves use a same-`maintenanceScheduleId` hold; approved cancellation queues B6.
- [ ] **Flow B, integrated acceptance:** apply the `schedule.read` and `maintenance.write` grants, deploy the routes, then complete [joint acceptance](#when-you-can-test). These external gates are not claimed as complete.

## When you can test

**Flow A** (local source and focused unit checks are complete; run this joint runtime acceptance with shared, VMMS, and BMS up and migrated):
1. In VMMS, set a truck that has a confirmed Job Order tomorrow to Under Maintenance.
2. Within five seconds, BMS's visible availability page shows it Under Maintenance without a manual refresh, the affected Booking shows "Needs Reschedule" in Operations and CS, its Job Order shows "Pending", and Operations and CS get notifications.
3. Add a truck in VMMS. It appears in BMS's list.
4. Stop BMS, change a truck's status, and start BMS again. Startup catch-up reads the current state from A1.
5. **Only affected trips:** give a truck one trip in 3 days and one in 20 days, then set it Under Repair. With no future `expectedBackAt` in the BMS vehicle profile, only the trip in 3 days is flagged. Set a future expected return 25 days out in that BMS profile and reconcile again; the trip in 20 days is flagged too.
6. **Deactivated truck:** retire a truck in VMMS. Every upcoming trip is flagged, and assigning it is refused with 409 `VEHICLE_UNAVAILABLE` and "This truck was retired in VMMS."
7. **Catch-up:** change a truck's status in VMMS without delivering A2. BMS's next A1 catch-up within 30 seconds fixes the status and flags the trips.

**Flow B:**
1. In VMMS, plan maintenance on a day the truck has a Job Order. The check names the JO, and the hold request succeeds and lists it.
2. Confirm it: BMS blocks the date, sets the Booking to "Needs Reschedule" and the JO to "Pending", and refuses a new assignment on that day with the WO number.
3. **The race:** request a hold on a free day, and before confirming, try to assign the truck that day in BMS. BMS refuses ("maintenance being scheduled in VMMS"). Assign first and then request the hold: the hold succeeds and lists that trip.
4. Request a hold and neither confirm nor release it. After the timeout the date can be assigned again, and a late confirm answers 410 `HOLD_EXPIRED`.
5. Request a hold and cancel in VMMS before saving: VMMS releases it and the date is free at once.
6. **Repair first:** open a repair that overlaps scheduled maintenance. VMMS moves the maintenance, and BMS's block moves with it.

---

# Reference

## Who owns what

| System | Owns | Never does |
|---|---|---|
| VMMS | trucks, garages, truck status, maintenance plans and dates | stores bookings, clients or Job Orders |
| BMS | bookings, dispatch, Job Orders, crew | edits trucks or truck status, books maintenance |

BMS shares only schedule details with VMMS: booking and JO numbers, dates, times and status. Client names, addresses and rates stay in BMS.

## How every call works

The same as [repair-integration.md](repair-integration.md#how-every-call-works), which VRMS keeps:

- **Tokens:** a service token from `POST /auth/token` (`client_credentials`, the target system as `audience`, the scope). The copied `service-token-client.ts` does it.
- **Gateway:** call through the suite gateway's internal address, `SUITE_GATEWAY_INTERNAL_URL`. The one exception is route A1, which BMS already calls on the internal network at `VMMS_INTERNAL_URL` ([fleet-api.md](fleet-api.md)).
- **Receivers check:** `aud` is their own system, the scope, and the caller's `client_id` (403 `FORBIDDEN` otherwise). Every answer carries `Cache-Control: no-store`.
- **Duplicates:** every message has an id (`eventId`, or `holdRequestId` for a hold). The same id with the same body answers success again with `duplicate: true`. The same id with a different body answers 409.
- **Full state:** events carry the full current state plus an `eventVersion` (per truck for A2, per work order for B6). Keep the highest, ignore lower ones. Times are UTC ISO 8601 ending in `Z`; plain dates are `YYYY-MM-DD` in Asia/Manila.

### The retry rule

| Answer | Sender does |
|---|---|
| any 2xx | done |
| 401, 403, 408, 429, 5xx, network error, timeout (5 s) | retry after 30 s, doubling up to 1 hour |
| any other 4xx | failed at once; keep the code and show it to an Admin |
| still failing 24 hours after the first try | failed |

A failed message gets a Retry button for the sender's Admin, and Retry restarts the 24 hours. Messages for one truck (A2) or one work order (B4 to B6) go in order: a later one waits while an earlier one is failed. The hold request (B3) is the exception: staff are waiting on it, so it's tried once and staff try again.

### Flags for affected work

BMS keeps one flag per booking with its cause, shared with repairs ([bms-vrms-integration.md](bms-vrms-integration.md#flag-for-affected-work)), so Operations has one list to work through:

| Cause | Label | Clears when |
|---|---|---|
| Truck unavailable or deactivated (A), only the trips in [the window](#which-trips-get-flagged) | Booking: "Needs Reschedule"; stored Job Order: "Pending" and hidden from Operations and driver/helper Job Order lists | impact flag clears when reassigned, rescheduled, or the truck is Available again; workflow statuses remain until staff resolve them. The Job Order returns after staff reschedule the Booking and confirm a complete assignment. |
| Maintenance confirmed on a booked date (B) | Booking: "Needs Reschedule"; Job Order: "Pending"; "Clashes with maintenance WO-…" | reassigned, rescheduled, or the maintenance moves or is cancelled; workflow statuses remain until staff resolve them |

### Auth grants

| Client | Audience | Scopes | For | Granted in welinc-auth today |
|---|---|---|---|---|
| `bms` | `VMMS` | `fleet.read` | route A1 | yes |
| `vmms` | `BMS` | `fleet.availability.write`, `fleet.change.write` | routes A2, A3 | yes (since 2026-11-27, VRMS spec 0029) |
| `vmms` | `BMS` | `schedule.read` (B1, B2), `maintenance.write` (B3 to B6) | routes B1 to B6 | no: added once VMMS agrees the B1 to B6 shapes |

"Today" means `welinc-auth/prisma/seeds/clients.seed.ts`, applied locally and on staging on 2026-11-27. Only Flow B's scopes are still missing. The shared services lead adds them in welinc-auth once VMMS agrees the B1 to B6 shapes. The hold routes need no new scope: they use `maintenance.write`, like the cancellation. Until then those calls are refused at the token request.

### Today's VMMS senders

VMMS senders A2 and A3 retry transient failures from 30 seconds up to one hour, without the shared rule's 24-hour limit or an Admin retry surface. A2 preserves per-vehicle delivery order; A3 sends each combined BMS/VRMS invalidation and can deliver later events before an earlier transiently failing one. A2 now treats HTTP 400 as terminal and lets later versions proceed. A3 now treats HTTP 400 from either target as terminal and retains the target-specific error. BMS reads the canonical fleet record after A3, so the event remains an invalidation rather than a snapshot.

## Routes

| # | Caller → served by | Route | Scope | Built |
|---|---|---|---|---|
| A1 | BMS → VMMS | `GET /vmms/fleet/vehicles`, `/vehicles/:id`, `/garages` | `fleet.read` | yes, both |
| A2 | VMMS → BMS | `POST /bms/integrations/vmms/vehicle-availability` | `fleet.availability.write` | BMS yes; grant yes; VMMS sender implemented and focused-unit-tested; post-fix joint runtime pending |
| A3 | VMMS → BMS | `POST /bms/integrations/vmms/fleet-changes` | `fleet.change.write` | yes, both; grant yes |
| B1 | VMMS → BMS | `GET /bms/integrations/vmms/vehicles/:vmmsVehicleId/schedule` | `schedule.read` | BMS yes; grant no; VMMS no |
| B2 | VMMS → BMS | `GET /bms/integrations/vmms/vehicles/:vmmsVehicleId/maintenance-check` | `schedule.read` | BMS yes; grant no; VMMS no |
| B3 | VMMS → BMS | `POST /bms/integrations/vmms/maintenance-holds` | `maintenance.write` | BMS yes; grant no; VMMS no |
| B4 | VMMS → BMS | `POST /bms/integrations/vmms/maintenance-holds/:holdId/confirm` | `maintenance.write` | BMS yes; grant no; VMMS no |
| B5 | VMMS → BMS | `POST /bms/integrations/vmms/maintenance-holds/:holdId/release` | `maintenance.write` | BMS yes; grant no; VMMS no |
| B6 | VMMS → BMS | `POST /bms/integrations/vmms/maintenance-events` | `maintenance.write` | BMS yes; grant no; VMMS no |

Route A1 is called on the internal network at `VMMS_INTERNAL_URL` ([fleet-api.md](fleet-api.md)). Every other route goes through the suite gateway.

## Flow A: fleet list and availability (VMMS > BMS)

BMS shows VMMS's garages and trucks with their live status, so Admin and Operations see which trucks can be assigned. BMS never edits fleet records.

1. **BMS loads the fleet** (route A1): garages, and each truck's plate, type, capacity, garage and status. Read only; the truck page shows "Managed in VMMS".
2. **BMS adds its own side:** a truck VMMS marks Available that has a Job Order today shows "Assigned" with the JO number. Filters: garage, status, truck type.
3. **VMMS tells BMS when the fleet changes** (routes A2 and A3): status changes, and trucks or garages added, edited, moved or deactivated.
4. **BMS updates and flags:** the visible availability list refreshes within five seconds. Each affected assigned Booking is persisted as "Needs Reschedule" in Operations Scheduling and Customer Support Booking; its corresponding Job Order is persisted as "Pending". The stored Job Order is hidden from Operations and driver/helper Job Order lists until staff reschedule the Booking and confirm a complete assignment. Operations and Customer Support are notified. Only the trips inside the [window](#which-trips-get-flagged) are updated, not every upcoming trip. When an impact clears, the Booking and Job Order statuses stay in place until staff resolve them through existing workflows.
5. **BMS checks again before assigning:** it reads the one truck fresh from VMMS (the list is cached 30 s, this read never is) and refuses it with its [reason](#when-assignment-is-refused), even when the list on screen is a few minutes old. The Available check is built. The other reasons are new.
6. **BMS catches up once a day** ([daily catch-up](#daily-catch-up)), so a lost message can't leave a wrong status for long.

### Which trips get flagged

A status change doesn't say how long the truck will be out, so BMS flags only the trips inside the smallest window it knows:

| The truck is… | BMS flags trips… |
|---|---|
| Under Repair or Under Maintenance, with a future `expectedBackAt` in BMS's vehicle dispatch profile | before the expected return date |
| Under Repair or Under Maintenance, with no future `expectedBackAt` in BMS's vehicle dispatch profile | in the next **7 Manila calendar days**. The [daily catch-up](#daily-catch-up) flags new trips as they come inside the window |
| Deactivated or deleted | every upcoming trip: the truck isn't coming back |

The current Flow A contract does not provide maintenance dates, and Flow B/C date sources are outside this BMS-only change. When an expected return becomes available in the BMS profile, reconciliation uses it instead of the seven-day fallback. When the truck turns Available, its VMMS impact clears.

### When assignment is refused

BMS reads the one truck fresh at every assignment and refuses for the first reason that applies. The dispatcher sees the message and picks another truck.

| Reason | Answer | The dispatcher sees |
|---|---|---|
| VMMS doesn't answer in 3 s, or answers 5xx | 503 `FLEET_UNAVAILABLE` | "VMMS is offline. Try again in a moment." |
| Deleted, deactivated or unknown truck (VMMS answers 404) | 409 `VEHICLE_UNAVAILABLE`, as built ([`vmms-fleet.provider.ts`](../../welinc-backend-bms/bms-dispatch-service/src/fleet/vmms-fleet.provider.ts)) | Specific deactivated/deleted reason when the A3 event was recorded; otherwise "Vehicle is no longer available in VMMS." |
| Status isn't Available | 409 `VEHICLE_UNAVAILABLE` | "This truck is Under Repair" (or Under Maintenance) |
| Date held for maintenance (B3) | 409 `VEHICLE_ON_MAINTENANCE_HOLD` | "Maintenance is being scheduled in VMMS for this date." |
| Date blocked for maintenance (B4) | 409 `VEHICLE_MAINTENANCE_BLOCKED` | "Maintenance scheduled on this date (VMMS WO-…)." |
| Truck already taken on that date | dispatch's existing answer | unchanged |

Deleted, deactivated or not-Available trucks all answer `VEHICLE_UNAVAILABLE`. The A1 active-fleet snapshot detects missing assigned trucks during catch-up; the A3 event store gives a specific lifecycle reason when such an event was received. Because VMMS's single-truck 404 does not distinguish deactivated, deleted and unknown IDs, a missing lifecycle event yields a generic safe reason.

### Daily catch-up

Messages can be lost: a VMMS sender gives up after 24 hours, or an event fails for good. To fix that without help from VMMS, BMS catches up once a day (proposed 02:00 Asia/Manila) and every time it starts:

1. Read the full list (route A1, not the cache).
2. **A different status:** apply it as if route A2 had sent it, with the same flags and notifications. The fresh read wins, and BMS keeps the stored `eventVersion`, so the next real A2 still applies.
3. **A truck missing from the list:** treat it as deactivated (the list holds only active trucks).
4. **Roll the 7-day window forward:** flag trips that just came inside it ([which trips get flagged](#which-trips-get-flagged)).
5. Record how many trucks it fixed, for the BMS Admin.

If VMMS is offline, the catch-up records the failure, changes no fleet or impact state, and retries on the next 30-second poll.

### Route A1: fleet reads (BMS reads, as built)

See [fleet-api.md](fleet-api.md): active `FleetVehicle` list and detail responses include `status`, `availabilityVersion`, `isAssignable`, and the optional `expectedBackAt` maintenance estimate. Inactive, deleted, and unknown IDs return 404; A3 invalidation events carry the specific deactivation/deletion lifecycle reason.

### Route A2: truck status (VMMS sends, BMS receives)

As VMMS's sender builds it (`bms-availability.service.ts`), one per status change:

```ts
{
  eventId: string;
  eventVersion: number;          // per truck: VMMS vehicles.availabilityVersion; keep the highest, ignore lower
  vmmsVehicleId: string;
  vehiclePlate: string;
  status: 'AVAILABLE' | 'UNDER_REPAIR' | 'UNDER_MAINTENANCE';
  occurredAt: string;
}
```

| BMS answers (proposed) | When |
|---|---|
| 202 `{ eventId, duplicate: false }` | applied, or ignored because a higher version is already in |
| 202 `{ …, duplicate: true }` | the same event again |
| 409 `EVENT_ID_REUSED` | the same id with a different body |
| 400 | a bad id, version or status |

VMMS treats only 200 and 202 as done. BMS never answers 4xx for a truck it doesn't know: it stores the status and reads the truck on the next list.

### Route A3: fleet change (VMMS sends, BMS receives)

```ts
{
  eventId: string;
  entityType: 'VEHICLE' | 'GARAGE';
  entityId: string;              // VMMS vehicles.id or garages.id
  changeType: 'VEHICLE_CREATED' | 'VEHICLE_IMPORTED' | 'VEHICLE_UPDATED' | 'VEHICLE_DELETED' | 'VEHICLE_DEACTIVATED'
            | 'ODOMETER_UPDATED' | 'GARAGE_CREATED' | 'GARAGE_UPDATED' | 'GARAGE_DELETED';
  occurredAt: string;
}
```

As VMMS's sender builds it (`bms-fleet-changes.service.ts`); the change types are every value VMMS records today. BMS answers 202 and reads the record fresh (route A1). It never uses the message's fields beyond the ids. `VEHICLE_DELETED` is VMMS's soft delete (`deletedAt` set, `isActive` false). `VEHICLE_DEACTIVATED` is sent when Operations deactivates a vehicle directly or approves a VRMS-requested retirement (`isActive` false). BMS treats both the same way: it flags that truck's upcoming bookings as "Needs Reschedule" and corresponding Job Orders as "Pending". A move to another garage arrives as `VEHICLE_UPDATED`. `ODOMETER_UPDATED` needs nothing in BMS.

## Flow B: maintenance dates (VMMS <> BMS)

Repair and maintenance come before bookings: when they clash, the booking moves. The order of priority is:

1. **Repair** (VRMS, see [bms-vrms-integration.md](bms-vrms-integration.md)).
2. **Maintenance** (VMMS). It moves when it clashes with a repair.
3. **Booking** (BMS). It adjusts to both: it can't take a truck on those dates, and a trip already booked there is rescheduled or given another truck.

This flow covers maintenance and bookings. How VMMS learns repair dates is between VMMS and VRMS.

**Why a hold:** the date check (B2) is read only. Without a hold, a dispatcher could book the truck in the gap between BMS saying "free" and VMMS's confirmation arriving, and both would end up on the same day. The hold closes that gap: BMS checks and blocks in one step, so nothing can slip in between. In exchange, both sides take on hold expiry and recovery.

1. **VMMS plans maintenance:** it comes due by date or distance. VMMS proposes a start date and length, for example "Nov 26, 1 day", avoiding any repair on the truck.
2. **VMMS reads the truck's upcoming schedule** (route B1) **and checks the proposed dates** (route B2). This is a preview of the bookings that would have to move: nothing is held yet.
3. **VMMS requests a hold** for the chosen dates (route B3). In one step, BMS blocks new assignments on them for a short time and lists the trips already booked there. Those trips don't stop the hold.
4. **Booked trips stay as they are until the hold is confirmed,** so nothing moves for maintenance that never gets saved.
5. **VMMS saves the schedule and confirms the hold** (route B4). BMS turns it into the permanent date block and shows "Maintenance scheduled (VMMS WO-…)". Each clashing Booking becomes "Needs Reschedule" and its Job Order "Pending", flagged "Clashes with maintenance WO-…", and Operations and Customer Support are notified. Staff pick the new date or another truck.
6. **If saving fails or staff cancel, VMMS releases the hold** (route B5). If VMMS never confirms or releases, the hold **expires on its own** after the [timeout](#hold-timeout) and the dates are free again.
7. **BMS refuses assignment on a held or blocked date**: "maintenance being scheduled in VMMS" for a hold, the WO number for a block.
8. **VMMS moves the maintenance** (for a repair, or any other reason) with a new hold on the new dates (B3, same `maintenanceScheduleId`) and confirms it (B4). The confirm replaces the old block in one step. **VMMS cancels** with route B6, and BMS removes the block and checks its bookings again. When the maintenance starts, the truck turns Under Maintenance through route A2.

### Hold timeout

A hold lasts **15 minutes** (proposed; see [open questions](#open-questions)), counted from when BMS created it. That's long enough for VMMS to save and confirm, even with retries, and short enough that a lost hold doesn't block dispatch for long.

- BMS treats a hold as gone once `expiresAt` has passed, at the moment it checks, so no cleanup timer has to run first. A cleanup job can remove old rows later.
- A confirm on an expired or released hold answers 410 `HOLD_EXPIRED`, and VMMS recovers: it requests a new hold for the same dates (B3) and confirms that one. If another hold or block now has the dates, it marks the schedule "Needs date check" so VMMS staff pick again.
- Release is safe to repeat: releasing an expired, released or unknown hold still answers 200.

### Route B1: upcoming schedule (BMS serves)

`GET …/schedule?days=14` (1 to 31). The same answer as [repair route 9](repair-integration.md#route-9-upcoming-trips-bms-serves):

```ts
{ items: {
  bookingNumber: string;           // BN-…
  jobOrderNumber: string | null;   // JO-…
  serviceDate: string;             // YYYY-MM-DD
  dispatchTime: string | null;     // HH:MM
  status: string;
}[] }
```

`DispatchAssignment` rows for that `vehicleId` whose `state` is `PENDING` or `CONFIRMED`, from today (Asia/Manila), ordered by date and time. No client name, address or rate. Subcon rows have no `vehicleId`, so they never appear. `RELEASING` is left out on purpose, although dispatch's own active list counts it: that truck is being taken off the trip, so the trip is no longer its.

### Route B2: date check (BMS serves)

`GET …/maintenance-check?start=YYYY-MM-DD&days=1` (`days` 1 to 14):

```ts
{
  conflict: boolean;
  conflicts: { bookingNumber: string | null; jobOrderNumber: string | null; serviceDate: string; dispatchTime: string | null; status: string }[];
}
```

Read only: nothing is held, so the answer can be out of date a moment later. Only a hold (B3) reserves dates. `conflict` is true when anything is on those days. Trips are listed so VMMS knows what will move. A date already blocked by another work order is listed with `bookingNumber: null`, `jobOrderNumber: null` and `status: 'MAINTENANCE WO-…'`, and a date held by another hold with `status: 'MAINTENANCE HOLD'`.

### Route B3: hold request (VMMS calls, BMS serves)

Staff are waiting on this call, so VMMS doesn't put it in its outbox: it shows an error and staff try again.

```ts
{
  holdRequestId: string;             // VMMS-made id; the same id again returns the same hold
  vmmsVehicleId: string;
  vehiclePlate: string;
  maintenanceScheduleId: string;     // VMMS schedule this hold is for
  startDate: string;                 // YYYY-MM-DD, first day to hold
  endDate: string;                   // YYYY-MM-DD, last day, inclusive; at most 14 days
}
```

**Atomic check:** BMS takes the same per-truck lock that dispatch takes to assign the truck, checks for other holds and blocks on those dates, reads the truck's `PENDING` and `CONFIRMED` assignments, and creates the hold before letting the lock go. Dispatch checks holds and blocks under that lock too, so no new trip can slip in.

| BMS answers | When |
|---|---|
| 201 `{ holdId, expiresAt, conflicts: [ … ] }` | hold created; `conflicts` lists the booked trips that will move on confirm (the same shape as B2), empty if none |
| 200 `{ …, duplicate: true }` | the same `holdRequestId` and body again: the same hold |
| 409 `MAINTENANCE_CONFLICT` `{ conflicts }` | another work order's hold or block has the dates: nothing held. The same `maintenanceScheduleId` (a move) doesn't count |
| 409 `EVENT_ID_REUSED` | the same `holdRequestId` with a different body |
| 400 | bad dates (`endDate` before `startDate`, more than 14 days) or ids |

### Routes B4 and B5: confirm and release (VMMS calls, BMS serves)

Both go through VMMS's outbox with the [retry rule](#the-retry-rule). Retrying either one is harmless.

**B4 confirm**, `POST …/maintenance-holds/:holdId/confirm`:

```ts
{
  workOrderNumber: string;           // WO-…
  maintenanceScheduleId: string;     // must match the hold
}
```

| BMS answers | When |
|---|---|
| 200 `{ holdId, blocked: true }` | the hold is now the permanent block, replacing any earlier block for that `maintenanceScheduleId` (a move). Clashing bookings are set to "Needs Reschedule" |
| 200 `{ …, duplicate: true }` | already confirmed with the same body |
| 410 `HOLD_EXPIRED` | expired or released: nothing blocked. VMMS recovers ([hold timeout](#hold-timeout)); it doesn't retry |
| 400 | `maintenanceScheduleId` doesn't match the hold |

**B5 release**, `POST …/maintenance-holds/:holdId/release`, with no body. It always answers 200 `{ holdId, released: true }`, including for a hold that already expired, was already released or is unknown. Releasing a hold that's already confirmed answers 409 `HOLD_CONFIRMED`: cancel it with B6 instead.

### Route B6: cancellation (VMMS sends, BMS receives)

For maintenance that's already confirmed. Moving goes through B3 and B4.

```ts
{
  eventId: string;
  eventVersion: number;              // per work order; keep the highest, ignore lower
  eventType: 'CANCELLED';
  vmmsVehicleId: string;
  maintenanceScheduleId: string;
  workOrderNumber: string;           // WO-…
  occurredAt: string;
}
```

| BMS answers | When |
|---|---|
| 202 `{ eventId, duplicate: false }` | block removed, and bookings checked again |
| 202 `{ …, duplicate: true }` | the same event again |
| 409 `EVENT_ID_REUSED` | the same id with a different body |
| 400 | bad ids |

## Open questions

1. **Flow B route shapes** (B1 to B6) are implemented locally on both sides as candidate contracts. Owner approval, shared-auth grants, deployment, and joint acceptance remain pending.
2. **Hold timeout:** 15 minutes is a proposal. VMMS and BMS agree the number before building.
3. **Trips close to the date:** whether maintenance may move a trip that is today or already under way.
4. **Repair dates:** VMMS and VRMS agree how VMMS learns them, so maintenance can move out of the way.
5. **The 7-day window:** how far ahead BMS flags trips when it doesn't know how long a truck will be out. 7 days is a proposal.

Settled:

- **The offline list** (agreed 2026-11-27): when VMMS is down, the list shows the last copy with "VMMS offline, last updated …", and assignment keeps reading fresh and refusing with 503 `FLEET_UNAVAILABLE`. Showing an old copy is fine; acting on one isn't. [fleet-api.md](fleet-api.md#bms-rules) is updated to match.
- **Flow B scopes** (agreed 2026-11-27): `schedule.read` and `maintenance.write` for client `vmms` on audience `BMS` get added in welinc-auth once VMMS agrees the B1 to B3 shapes (now B1 to B6 with the hold; the scopes stay the same).
