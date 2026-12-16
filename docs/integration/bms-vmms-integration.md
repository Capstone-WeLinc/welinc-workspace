# BMS with VMMS (trucks and maintenance)

How BMS works with the trucks system. VMMS owns the trucks, their status, and vehicle availability rules. BMS plans bookings and Job Orders around them. Two flows are implemented or proposed: **A**, the fleet list and truck availability (VMMS > BMS); and **B**, VMMS's versioned maintenance-schedule feed, which BMS reads and reviews while maintaining its own dispatch blocks. The proposed number-coding check extends Flow A: VMMS owns and evaluates the vehicle restriction, and BMS supplies context for the selected trip and enforces the result. The checklist distinguishes source implementation from runtime acceptance. Flow B is defined in [VMMS spec 0045](../specs/vmms/0045-bms-maintenance-hold-caller/index.md); the old synchronous B1-B6 hold flow is superseded for this workflow.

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

**Flow A extension, VMMS trip-specific number-coding eligibility (proposed; no source implementation claimed):**

VMMS owns the truck, plate, number-coding policy, and trip-specific eligibility decision. BMS sends the selected trip context (service date, dispatch time, estimated driving minutes, and whether the route includes Makati) with the VMMS vehicle ID; it sends no customer details or addresses. VMMS returns whether that truck is eligible for that trip and the reason. BMS displays a coding conflict as **Unavailable for this trip — Number Coding**, then blocks assignment and trip start. This is a computed trip result, not a persistent VMMS vehicle status and does not alter Flow A's repair/maintenance status. It adds a read-only VMMS API call, but no shared database or status write-back. See [root spec 0025](../specs/_root/0025-bms-trip-number-coding-eligibility/index.md).

**Why VMMS owns the rule:** Number coding is a vehicle restriction based on the plate, while eligibility is specific to BMS's selected trip. VMMS maintains the vehicle and owns the restriction policy; BMS supplies the booking context it owns. Even though BMS is currently the only consumer, VMMS is the source of vehicle eligibility. A general fleet status cannot represent this safely because one truck may be eligible for one trip and restricted for another on the same date.

**BMS checklist:**

- [ ] Send the selected booking's VMMS vehicle ID, Asia/Manila service date, dispatch time, estimated driving minutes, and `routeIncludesMakati` value to the VMMS trip-eligibility endpoint. Do not send customer names or street addresses for the coding check.
- [ ] Request an eligibility preview when the selected vehicle or trip context changes; treat it as advisory until the assignment check succeeds.
- [ ] Recheck eligibility on the BMS server when assigning/updating a booking and before trip start. Block both actions if VMMS returns a coding restriction or the eligibility service cannot be verified.
- [ ] Show a coding conflict as `Unavailable for this trip` with `Number Coding`, the returned restricted window, and a clear next action. Preserve existing Flow A repair/maintenance reasons.
- [ ] Verify BMS enforcement for eligible and restricted trips, an already-unavailable vehicle, stale preview data, VMMS timeout/error, and an assignment/trip-start request that bypasses the UI.
- [ ] Record BMS acceptance that assignment and trip start consume the VMMS decision. No BMS source implementation or runtime acceptance is claimed by this document update.

**VMMS checklist:**

- [ ] Approve and maintain the number-coding policy, effective hours, Makati rule, and an auditable holiday/suspension calendar using authoritative notices. Treat MyLTOTracker as a reference only.
- [ ] Add a read-only, authenticated trip-eligibility endpoint for client `bms` / audience `VMMS`, protected by an approved dedicated scope. Candidate contract: `POST /vmms/fleet/vehicles/{vehicleId}/trip-eligibility` with `serviceDate`, `dispatchTime`, `estimatedDrivingMinutes`, and `routeIncludesMakati`.
- [ ] Derive the plate from the VMMS vehicle record; validate date/time and vehicle eligibility; return `eligible`, a stable reason code, restricted window, policy version, and evaluation time. Do not persist a number-coding vehicle status.
- [ ] Preserve existing Flow A status behavior. Number coding must not override repair/maintenance status or mutate vehicle, maintenance schedule, work order, or repair records.
- [ ] Return a clear unavailable/error response when the vehicle or policy data cannot be evaluated. Do not report `eligible` when the result is unknown.
- [ ] Verify plate-day mapping, standard/Makati windows, Manila time handling, weekends, official suspensions/holidays, invalid inputs, unknown vehicles, and repeated read-only requests.
- [ ] Record VMMS owner acceptance and deployment readiness. No VMMS source implementation or runtime acceptance is claimed by this document update.

**Flow B, versioned maintenance-schedule feed (source implementation status):**

- [x] **Expose a VMMS read-only feed** with schedule snapshots, per-schedule versions, pagination, and inactive snapshots. Source is present locally; verification, deployment, and complete status mapping remain pending. In particular, BMS currently treats VMMS `DONE` as active, so terminal-status mapping needs reconciliation (VMMS spec 0045).
- [x] **Read every feed page from BMS** with a service token for audience VMMS and `maintenance.schedule.read`; store and apply the newest version per VMMS schedule. Consumer source requests this scope, but the feature flag is off. Runtime verification is pending (BMS spec 0072).
- [x] **Block dispatch provisionally when a schedule is ingested, before BMS review.** Source creates a pending local block that the assignment path checks. The consumer is switched off and this behavior has not been verified against the live feed (BMS spec 0072).
- [x] **On BMS confirmation,** retain the local block, flag affected Bookings for rescheduling, set related Job Orders pending with the maintenance work order as the reason, and notify Operations and Customer Support. Source is present; runtime behavior is unverified (BMS spec 0072).
- [x] **On a newer inactive or moved VMMS version,** reconcile or release the BMS local block and leave booking resolution to BMS staff. Source is present, but terminal-status mapping and runtime behavior remain unverified (BMS spec 0072).
- [ ] **When feed sync is stale or unavailable,** retain known blocks, show the stale-feed state, and apply the agreed assignment policy. BMS retains known blocks and shows a stale warning after 5 minutes, but assignment remains possible; the maintenance-priority requirement is not met (open question 2).
- [ ] **Retire or reconcile the legacy B1-B6 synchronous handling** and any active holds from that contract before cutover. BMS still contains those routes; the new feed path does not remove or migrate them automatically.
- [ ] **Flow A joint runtime acceptance:** re-run the end-to-end scenarios below after the current VMMS sender fixes. VMMS source and focused unit evidence are complete; this post-fix runtime check is not.
- [ ] **Flow B joint runtime acceptance:** complete feed pagination, terminal-status reconciliation, BMS review, provisional blocking, stale-feed, and dispatch-race scenarios after VMMS, BMS, gateway, and shared-auth changes are ready.

## VMMS checklist

Flow A's VMMS source implementation and focused unit checks are complete. VMMS Flow B feed source is present locally. The user reported backend CI failure; CI has not been rerun here. Runtime verification, the new shared-auth grant, BMS feature enablement, deployment, and joint runtime acceptance remain open.

- [x] **Flow A A2 sender:** the advisory-lock transaction uses Prisma `$executeRaw`; HTTP 400 is terminal, later vehicle versions can proceed, and transient failures retain per-vehicle ordering. Focused service tests cover the lock, payload, retries, ordering, and terminal 400.
- [x] **Flow A A3 sender:** HTTP 400 from either target is retained as a target-specific terminal error and is excluded from retries; transient delivery failures remain retryable. Focused service tests cover the BMS 400 path and transient retry behavior.
- [x] **Flow A A1 inactive-vehicle behavior:** fleet lists contain only active, non-deleted vehicles; detail reads return 404 for inactive, deleted, or unknown IDs. Active detail responses include `availabilityVersion` and `isAssignable`. BMS uses the A3 `VEHICLE_DEACTIVATED`/`VEHICLE_DELETED` event for a specific lifecycle reason and treats an A1 404 as unassignable. No `isActive` field is needed on an active-only response.
- [x] **Flow B, save independently:** schedule mutations use VMMS persistence and do not require a synchronous BMS request in the updated source. Backend CI was reported failed and has not been rerun; runtime verification remains pending.
- [x] **Flow B, publish changes:** VMMS source exposes an authenticated, paginated schedule feed with per-schedule versions and inactive status snapshots. CI, runtime, and terminal-status mapping verification remain pending.
- [x] **Flow B, BMS consumer source:** BMS source polls every page, applies active versions as provisional local blocks before review, and deduplicates stale or repeated versions. It requests `maintenance.schedule.read`; the feature flag is off. Runtime verification is pending.
- [ ] **Flow B, review and dispatch acceptance:** BMS confirmation handles affected bookings; rejection/outage keeps the VMMS schedule and known dispatch blocks intact. Source exists, but `DONE` status handling, stale-feed assignment behavior, and runtime acceptance remain unresolved.
- [ ] **Flow B, integrated acceptance:** grant `maintenance.schedule.read` to client `bms` for audience VMMS, enable the consumer, deploy the feed and consumer, and complete the feed/review/dispatch-race scenarios. These integration gates are not complete.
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
1. Create a VMMS schedule while BMS is stopped. VMMS should save successfully without a BMS preview or hold call; this needs runtime acceptance after the reported CI failure is resolved.
2. Enable the BMS consumer with the approved grant and read all feed pages. Verify version recording, deduplication, and a local provisional block before review.
3. Try assigning the same truck on the maintenance date while review is pending. BMS should refuse assignment because of the provisional block.
4. Confirm in BMS. Verify that the block becomes confirmed, affected Bookings and Job Orders are updated, and Operations and Customer Support are notified.
5. Reject or flag an overlapping schedule in BMS. The VMMS schedule must remain saved and BMS must retain provisional coverage for review.
6. Stop the feed consumer or make the feed unavailable. VMMS must still create, move, complete, or cancel schedules. Verify BMS stale-feed behavior; current source warns after 5 minutes but permits assignment, so the agreed safety policy is not yet met.
7. Publish newer moved, cancelled, completed, deleted, and `DONE` VMMS snapshots. Verify BMS updates or releases only its local block for every terminal-state mapping.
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
- **Flow A events:** A2/A3 events carry identifiers and an event version. A2 versions are per truck; A3 versions are per entity. Flow B is a read-only current-state feed with its own per-schedule version, not a command event.
- Times are UTC ISO 8601 ending in `Z`; plain maintenance dates are `YYYY-MM-DD` in Asia/Manila.

### The retry rule

This applies to the outbound A2/A3 fleet-change messages. Maintenance schedules use a read-only feed: BMS polls again after a failure and reconciles the newest per-schedule version. VMMS schedule writes have no BMS retry or hold dependency.
### Flags for affected work

BMS keeps one flag per booking with its cause, shared with repairs ([bms-vrms-integration.md](bms-vrms-integration.md#flag-for-affected-work)), so Operations has one list to work through:

| Cause | Label | Clears when |
|---|---|---|
| Truck unavailable or deactivated (A), only the trips in [the window](#which-trips-get-flagged) | Booking: "Needs Reschedule"; stored Job Order: "Pending" and hidden from Operations and driver/helper Job Order lists | impact flag clears when reassigned, rescheduled, or the truck is Available again; workflow statuses remain until staff resolve them. The Job Order returns after staff reschedule the Booking and confirm a complete assignment. |
| Maintenance confirmed on a booked date (B) | Booking: "Needs Reschedule"; Job Order: "Pending"; "Clashes with maintenance WO-…" | reassigned, rescheduled, or the maintenance moves or is cancelled; workflow statuses remain until staff resolve them |

### Auth grants

| Client | Audience | Scopes | For | Granted in welinc-auth today |
|---|---|---|---|---|
| bms | VMMS | fleet.read | route A1, fleet and garage reads | yes; existing grant |
| bms | VMMS | fleet.trip-eligibility.read | proposed route A4, trip-specific number-coding check | pending owner approval and Auth grant |
| bms | VMMS | maintenance.schedule.read | route B7, versioned maintenance-schedule feed | in the Auth client seed; applying it per environment not verified |
| vmms | BMS | fleet.availability.write, fleet.change.write | routes A2, A3 | yes (since 2026-11-27, VRMS spec 0029) |

Route B7 requires the dedicated `maintenance.schedule.read` grant for client `bms` with audience `VMMS`, and additionally checks the exact service client. Proposed route A4 requires a separately approved `fleet.trip-eligibility.read` grant for client `bms` with audience `VMMS`. Flow A1 continues to use `fleet.read`. The old `vmms-to-BMS` `schedule.read` and `maintenance.write` grants are not part of Flow B.
### Today's VMMS senders

VMMS senders A2 and A3 retry transient failures from 30 seconds up to one hour, without the shared rule's 24-hour limit or an Admin retry surface. A2 preserves per-vehicle delivery order; A3 sends each combined BMS/VRMS invalidation and can deliver later events before an earlier transiently failing one. A2 now treats HTTP 400 as terminal and lets later versions proceed. A3 now treats HTTP 400 from either target as terminal and retains the target-specific error. BMS reads the canonical fleet record after A3, so the event remains an invalidation rather than a snapshot.

## Routes

| # | Caller to served by | Route | Scope | Built |
|---|---|---|---|---|
| A1 | BMS to VMMS | GET /vmms/fleet/vehicles, /vehicles/:id, /garages | fleet.read | yes, both |
| A4 (proposed) | BMS to VMMS | POST /vmms/fleet/vehicles/:vehicleId/trip-eligibility | fleet.trip-eligibility.read | proposed; API, dedicated grant, and joint acceptance pending |
| A2 | VMMS to BMS | POST /bms/integrations/vmms/vehicle-availability | fleet.availability.write | BMS yes; grant yes; VMMS sender implemented and focused-unit-tested; post-fix joint runtime pending |
| A3 | VMMS to BMS | POST /bms/integrations/vmms/fleet-changes | fleet.change.write | yes, both; grant yes |
| B7 | BMS to VMMS | GET /vmms/integrations/bms/maintenance-schedules?cursor=...&limit=... | maintenance.schedule.read | VMMS source present; Auth grant seeded, not verified as applied; BMS consumer feature flag off; CI/runtime verification pending |

Route A1 is called on the internal network at VMMS_INTERNAL_URL (fleet-api.md). Proposed route A4 and the other integration routes go through the suite gateway.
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

Flow B supplies maintenance dates from VMMS. The Flow A seven-day fallback still applies to repair statuses that have no expected return date. When an expected return becomes available in the BMS profile, reconciliation uses it instead of the seven-day fallback. When the truck turns Available, its VMMS impact clears.

### When assignment is refused

BMS reads the one truck fresh at every assignment and refuses for the first reason that applies. The dispatcher sees the message and picks another truck.

| Reason | Answer | The dispatcher sees |
|---|---|---|
| VMMS doesn't answer in 3 s, or answers 5xx | 503 `FLEET_UNAVAILABLE` | "VMMS is offline. Try again in a moment." |
| Deleted, deactivated or unknown truck (VMMS answers 404) | 409 `VEHICLE_UNAVAILABLE`, as built ([`vmms-fleet.provider.ts`](../../welinc-backend-bms/bms-dispatch-service/src/fleet/vmms-fleet.provider.ts)) | Specific deactivated/deleted reason when the A3 event was recorded; otherwise "Vehicle is no longer available in VMMS." |
| Status isn't Available | 409 `VEHICLE_UNAVAILABLE` | "This truck is Under Repair" (or Under Maintenance) |
| Maintenance date has a provisional local block from an ingested VMMS schedule | 409 `VEHICLE_MAINTENANCE_PENDING` | "Maintenance on this date (VMMS WO-…) is waiting for review." |
| Maintenance date has a confirmed local block | 409 `VEHICLE_MAINTENANCE_BLOCKED` | Maintenance scheduled on this date (VMMS work order ...). |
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

## Flow B: versioned maintenance-schedule feed (VMMS > BMS)

Maintenance takes priority over bookings. VMMS owns schedules; BMS owns dispatch, its provisional and confirmed local blocks, Bookings, Job Orders, and the work to reschedule affected trips. This replaces the synchronous B1-B6 preview/hold/confirm/cancel contract described in the original BMS spec 0072. BMS has source for the new consumer, but it is feature-flagged off; BMS owners must coordinate the cutover and update their spec before enabling it.

VMMS saves schedule changes using only its own validation and database. BMS reachability, preview responses, conflicts, or review decisions do not participate in or reverse a VMMS schedule write. During cutover, BMS owners must reconcile active holds created by the superseded B1-B6 contract before disabling their legacy handling; VMMS no longer retries or releases those holds through the old write API.

1. **VMMS saves or changes a schedule.** Its current snapshot appears in the read-only, versioned feed. `serviceDate` is the planned service date; it is not the VMMS schedule creation date.
2. **BMS continuously reads every feed page** using its own service token (audience VMMS, scope `maintenance.schedule.read`). BMS stores the highest applied version per scheduleId and ignores duplicate or older versions.
3. **BMS immediately applies a local provisional dispatch block** for each active schedule version it ingests, before staff review. The dispatch assignment path must see the provisional block and refuse a new trip for that truck and date.
4. **BMS reviews the schedule.** Confirmation promotes the block and starts BMS-owned handling: affected Bookings become Needs Reschedule, related Job Orders become Pending with the maintenance work order as the reason, and Operations and Customer Support are notified. Staff arrange replacement dates; the maintenance block stays in place.
5. **A BMS rejection or overlap stays in BMS review.** It never cancels, changes, or rejects the VMMS schedule. Because maintenance takes priority, BMS keeps provisional coverage until VMMS publishes a newer moved, cancelled, completed, or deleted version.
6. **When BMS cannot read the feed,** VMMS continues normally and BMS retains the local blocks it already knows. Current BMS source displays stale-feed state but permits assignments; change/approve the stale-feed assignment policy before calling the maintenance-priority behavior complete.
7. **When VMMS changes or closes a schedule,** the feed version advances. BMS applies the newer snapshot and adjusts or releases its own block and review state.

### Route B7: current maintenance-schedule feed (BMS reads, VMMS serves)

GET /vmms/integrations/bms/maintenance-schedules?cursor=<scheduleId>&limit=<1..100>

The request requires clientId=`bms`, audience=`VMMS`, and the dedicated `maintenance.schedule.read` scope. The response is a bounded ID-ordered page with these fields:

- items: scheduleId, version, workOrderNumber, vehicleId (VMMS vehicle UUID, nullable if the vehicle record is unavailable), vehiclePlate, serviceDate (YYYY-MM-DD, Manila date), startDate, targetDueDate, expectedReturnDate, status, deletedAt, updatedAt (UTC ISO 8601)
- nextCursor: string or null

VMMS retains cancelled, completed, and deleted schedule rows in the feed as inactive snapshots so BMS can remove its own block. The version advances when the vehicle, planned service date, work-order number, schedule status, or deletion state changes. No mechanic identity, checklist contents, cost fields, booking/customer data, or credentials are returned. BMS reads all pages again on subsequent reconciliation; it does not acknowledge the feed or write a decision back to VMMS.

**Timing and dispatch safety:** BMS must apply each active snapshot as a provisional local block before its assignment path can allocate that vehicle/date. BMS's feed consumer must run continuously and show its last successful reconciliation time. A feed outage never blocks VMMS schedule saving; BMS retains known blocks and follows its stale-feed assignment policy until it has reconciled again.
## Open questions

1. The BMS reader for B7 is implemented in source (BMS spec 0072) but switched off. The Auth seed grants `maintenance.schedule.read` to BMS; once that is applied, BMS can enable the consumer and verify the VMMS feed.
2. BMS owners and VMMS must agree the feed polling/freshness target and the precise assignment behavior while the feed is stale. BMS source polls every minute and warns after 5 minutes, keeps known blocks, and allows assignment. That policy still needs explicit approval against maintenance priority.
3. BMS uses the dedicated `maintenance.schedule.read` grant for client `bms` on audience `VMMS`; Flow A retains `fleet.read`.
4. VMMS and BMS must reconcile the terminal status mapping: VMMS publishes statuses including `DONE`, while BMS currently closes only `CANCELLED`, `COMPLETED`, or deleted snapshots.
5. Joint acceptance must verify page traversal, version deduplication, provisional blocks before review, stale-feed assignment behavior, and the schedule-save/dispatch race.
6. Whether a job lasting several days should block every day. BMS blocks `serviceDate` only.

Settled:

- **The offline list** (agreed 2026-11-27): when VMMS is down, the list shows the last copy with "VMMS offline, last updated ...", and assignment keeps reading fresh and refusing with 503 FLEET_UNAVAILABLE. Showing an old copy is fine; acting on one isn't. See fleet-api.md.
- **Flow B ownership and authority:** VMMS writes its own schedule without calling BMS. BMS reads the versioned feed and owns local dispatch blocks and booking handling. A BMS decision never writes back to or rejects the VMMS schedule.
- **Flow B privacy:** only schedule identifiers, work-order number, vehicle identity, planned service date, status, deletion state, version, and update time are shared. No cost, mechanic, checklist, or booking/customer fields.
- **Legacy contract:** B1-B6 preview/hold/confirm/cancel is superseded for the VMMS schedule workflow. BMS spec 0072 describes the BMS side.
- **Flow B scope:** the earlier vmms-to-BMS `schedule.read` and `maintenance.write` grants are superseded. The feed uses `maintenance.schedule.read` for client `bms` on audience `VMMS`; Flow A uses `fleet.read`. Auth seed/application, BMS consumer activation and runtime acceptance remain pending.
