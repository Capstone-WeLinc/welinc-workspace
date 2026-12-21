# BMS with VMMMS (trucks and maintenance)

How BMS works with the trucks system. VMMMS owns the trucks, their status, and vehicle availability rules. BMS plans bookings and Job Orders around them. Two flows are implemented or proposed: **A**, the fleet list and truck availability (VMMMS > BMS); and **B**, VMMMS's versioned maintenance-schedule feed, which BMS reads, blocks dispatch from, and asks Operations to acknowledge and resolve. The number-coding extension to Flow A has a local VMMMS implementation: VMMMS owns and evaluates the vehicle restriction, and BMS supplies context for the selected trip and enforces the result. BMS enforcement and joint runtime acceptance remain pending. The checklist distinguishes source implementation from runtime acceptance. Flow B is defined in [VMMMS spec 0045](../specs/vmms/0045-bms-maintenance-hold-caller/index.md); the old synchronous B1-B6 hold flow is superseded for this workflow.

The rules every call follows (tokens, duplicates, the retry rule) are in [how every call works](#how-every-call-works) below. Repairs with VRMS are in [bms-vrms-integration.md](bms-vrms-integration.md).

## BMS checklist

Flow A's VMMMS fleet reads and outbound availability/fleet-change events are implemented locally. The shared runtime acceptance items below remain separate from source and unit-test completion.

**Flow A, fleet and availability:**

- [x] **Read the fleet from VMMMS** (route A1), with the list cached 30 s. Built: `bms-dispatch-service/src/fleet/vmms-fleet.provider.ts`.
- [x] **Check the truck fresh before assigning:** refuse a truck that isn't Available or is deleted with 409 `VEHICLE_UNAVAILABLE`, and answer 503 `FLEET_UNAVAILABLE` when VMMMS is offline. Built: `vmms-fleet.provider.ts` and `fleet.service.ts`.
- [x] **Route your gateway:** add `/bms/integrations/vmms/*` to `bms-gateway/src/routes.ts`. Built ([BMS spec 0025](../specs/bms/0025-vmms-fleet-receivers/index.md)): dispatch checks the service token, the scope and client `vmms`.
- [x] **Receive truck status changes** ([route A2](#route-a2-truck-status-vmmms-sends-bms-receives)). Built (spec 0025): BMS keeps the latest status per truck, highest version only. BMS receiver was checked live; the current VMMMS sender fix still needs joint runtime acceptance.
- [x] **Receive fleet changes** ([route A3](#route-a3-fleet-change-vmmms-sends-bms-receives)) and read the record fresh (route A1), like VRMS does. Built (spec 0025): BMS drops its cached lists, so the next read goes to VMMMS. BMS handles `VEHICLE_DEACTIVATED` and `VEHICLE_DELETED` by flagging the truck's upcoming work.
- [x] **Flag only the affected work:** unavailable trucks set affected assigned Bookings to "Needs Reschedule" and corresponding Job Orders to "Pending", and notify Operations and Customer Support. A Job Order remains stored but is hidden from Operations and driver/helper Job Order lists while its Booking needs rescheduling; it returns through the normal flow after staff reschedule the Booking and confirm a complete assignment. Trip-impact windows continue to use a future `expectedBackAt` in BMS's vehicle dispatch profile when present; otherwise they use the next 7 Manila calendar days. Deactivated or deleted trucks flag every upcoming trip. When impact clears, statuses remain for staff to resolve. BMS fleet views also display the VMMMS work-order estimate for `UNDER_MAINTENANCE`; repair estimates remain VRMS-owned.
- [x] **Refuse every unassignable truck** with a reason ([when assignment is refused](#when-assignment-is-refused)), including deactivated and deleted trucks. The specific lifecycle reason is available only when BMS received the corresponding A3 event; otherwise BMS uses a safe generic message.
- [x] **Run the daily catch-up** ([daily catch-up](#daily-catch-up)): reconcile the uncached full list (route A1) on startup, every 30 seconds, and daily at 02:00 Asia/Manila; correct status and re-evaluate affected trips.
- [x] **Update the availability page without a manual refresh:** the visible vehicle list refreshes every five seconds while the page is visible and the vehicle tab is selected.
- [x] **Show In Transit from the driver's trip start** ([In Transit](#in-transit-bms-provides-it-vmmms-only-shows-it)). BMS route is built (spec 0050), and the VMMMS consumer is implemented locally (spec vmms/0066). The Auth grant is merged in PR #123; target-database seeding and joint runtime acceptance remain open.
- [x] **Filter by garage and truck type**, next to the status filter. For example: "Available trucks in the Valenzuela garage". Built ([BMS spec 0026](../specs/bms/0026-fleet-page-filters-and-offline-list/index.md)).
- [x] **Show "Managed in VMMMS"** on the truck page instead of edit buttons. Built (spec 0026): a note in the truck details window.
- [x] **Keep the last fleet list** and show it with "VMMMS offline, last updated Nov 21, 9:40 AM" when VMMMS can't be reached. Assigning still reads fresh and refuses with 503 ([fleet-api.md](fleet-api.md#bms-rules)): showing an old copy is fine, acting on one isn't. Built (spec 0026): the copy is kept in memory, so a dispatch restart while VMMMS is down loses it.

**Flow A extension, VMMMS trip-specific number-coding eligibility (VMMMS source implemented locally; BMS enforcement pending):**

VMMMS owns the truck, plate, number-coding policy, and trip-specific eligibility decision. BMS sends the selected trip context (service date, dispatch time, estimated driving minutes, and whether the route includes Makati) with the VMMMS vehicle ID; it sends no customer details or addresses. VMMMS returns whether that truck is eligible for that trip and the reason. BMS displays a coding conflict as **Unavailable for this trip — Number Coding**, then blocks assignment and trip start. This is a computed trip result, not a persistent VMMMS vehicle status and does not alter Flow A's repair/maintenance status. It adds a read-only VMMMS API call, but no shared database or status write-back. See [root spec 0025](../specs/_root/0025-bms-trip-number-coding-eligibility/index.md).

**Why VMMMS owns the rule:** Number coding is a vehicle restriction based on the plate, while eligibility is specific to BMS's selected trip. VMMMS maintains the vehicle and owns the restriction policy; BMS supplies the booking context it owns. Even though BMS is currently the only consumer, VMMMS is the source of vehicle eligibility. A general fleet status cannot represent this safely because one truck may be eligible for one trip and restricted for another on the same date.

**BMS checklist:**

- [x] Send the selected booking's VMMMS vehicle ID, Asia/Manila service date, dispatch time, estimated driving minutes, and `routeIncludesMakati` value to the VMMMS trip-eligibility endpoint. Do not send customer names or street addresses for the coding check.
- [x] Request an eligibility preview when the selected vehicle or trip context changes; treat it as advisory until the assignment check succeeds.
- [x] Recheck eligibility on the BMS server when assigning/updating a booking and before trip start. Block both actions if VMMMS returns a coding restriction or the eligibility service cannot be verified.
- [x] Show a coding conflict as `Unavailable for this trip` with `Number Coding`, the returned restricted window, and a clear next action. Preserve existing Flow A repair/maintenance reasons.
- [x] Verify BMS enforcement for eligible and restricted trips, an already-unavailable vehicle, stale preview data, VMMMS timeout/error, and an assignment/trip-start request that bypasses the UI.
- [ ] Record BMS acceptance that assignment and trip start consume the VMMMS decision. BMS source for the ticked items is built ([BMS spec 0083](../specs/bms/0083-vmms-trip-number-coding/index.md)), switched off by default (`BMS_VMMS_TRIP_ELIGIBILITY_ENABLED`), and verified against VMMMS locally on 2026-12-17 (eligible, restricted, already-unavailable truck, old preview then save, VMMMS stopped, and assignment and trip start sent straight to the API). `routeIncludesMakati` is read from the pickup and delivery addresses only.

**VMMMS checklist:**

- [x] Implement the weekday windows, Makati rule, recurring annual holiday rules for any year, plus dated entries from [2026 Proclamation 1006](https://pco.gov.ph/wp-content/uploads/2025/09/20250903-PROC-1006-FRM.pdf.pdf), [2027 Proclamation 1427](https://pco.gov.ph/issuances/proclamation-no-1427-declaring-the-regular-holidays-and-special-non-working-days-for-the-year-2027/), [2026 Eid proclamations 1189 and 1264](https://pco.gov.ph/news_releases/palace-declares-may-27-as-a-regular-holiday-for-eidl-adha-observance/), and official [2026 Metro Manila suspensions](https://pco.gov.ph/news_releases/mmda-assures-motorists-commuters-that-major-thoroughfares-will-remain-open-during-asean-summit/). MyLTOTracker remains reference-only. Add future lunar holidays and one-off suspensions when officially announced.
- [x] Implement the read-only trip-eligibility endpoint for client `bms` / audience `VMMS`, protected by `fleet.trip-eligibility.read`: `POST /vmms/fleet/vehicles/{vehicleId}/trip-eligibility`. The Auth seed includes this scope and was applied to the configured Auth database; staging token-path verification and VMMMS deployment remain pending. The generic `/vmms/` gateway route already forwards to VMMMS.
- [x] Derive the plate from an active VMMMS vehicle record; validate date, time, and duration; return eligibility, stable reason code, restricted window, policy version, and evaluation time. The endpoint does not persist a number-coding vehicle status.
- [x] Preserve Flow A status behavior. The endpoint is read-only and does not change vehicle, maintenance schedule, work-order, or repair records.
- [x] Return an error when the vehicle or trip context cannot be evaluated; do not report `eligible` for an unknown result.
- [x] Local tests cover weekday restrictions, standard and Makati windows, weekend handling, date validation, inactive vehicles, trips crossing midnight, published exception route scope and partial-day behavior, policy revisions, Admin review separation, and revocation history.
- [x] Manage future official dated exceptions from the VMMMS Settings calendar without a code change or redeploy. An Admin records the service date, scope, optional suspension interval, authority/reference, and official HTTPS source; a different Admin reviews and publishes it. Published changes advance the eligibility policy revision. Entries can be revoked with a reason and retain their audit history. No dates are predicted or sourced from unofficial trackers.
- [ ] Add 2027 Eid and later one-off dates after the responsible authority officially announces them, then verify and publish each entry through the two-Admin workflow. The management path is implemented; no unannounced dates are prefilled.
- [ ] Record integrated owner acceptance and deployment readiness after the exception policy, shared-auth grant, gateway route, and joint BMS runtime checks are complete.

**Flow B, versioned maintenance-schedule feed (source implementation status):**

- [x] **Expose a VMMMS read-only feed** with schedule snapshots, per-schedule versions, pagination, and inactive snapshots. Source is present locally; verification, deployment, and complete status mapping remain pending. In particular, BMS currently treats VMMMS `DONE` as active, so terminal-status mapping needs reconciliation (VMMMS spec 0045).
- [x] **Read every feed page from BMS** with a service token for audience VMMMS and `maintenance.schedule.read`; store and apply the newest version per VMMMS schedule. Consumer source requests this scope, but the feature flag is off. Runtime verification is pending (BMS spec 0072).
- [x] **Block dispatch provisionally when a schedule is ingested, before BMS review.** Source creates a pending local block that the assignment path checks. The consumer is switched off and this behavior has not been verified against the live feed (BMS spec 0072).
- [x] **Flag overlapping trips as soon as an active schedule version is ingested**, without waiting for anyone: set affected Bookings to Needs Reschedule and their Job Orders to Pending, and notify Operations and Customer Support. Built 2026-12-17 (BMS spec 0072); tested locally; not yet with the deployed feed.
- [x] **Replace Approve and Reject with one Acknowledge action** that records who acknowledged which schedule version and when, and changes nothing else. Built 2026-12-17: Operations only acknowledges. Tested locally; not yet with the deployed feed.
- [x] **Track conflict resolution separately from acknowledgment** ([acknowledgment and resolution](#acknowledgment-and-resolution)). Built 2026-12-17: each trip shows Open, Waiting for Customer Support or Resolved. Tested locally; not yet with the deployed feed.
- [x] **Resolve each affected trip** by reassigning another available truck or rescheduling it; with no replacement truck, Customer Support reschedules the booking first. Built 2026-12-17 on the existing replace truck and reschedule actions. Tested locally; not yet with the deployed feed.
- [x] **On a newer inactive or moved VMMMS version,** reconcile or release the BMS local block and leave booking resolution to BMS staff. Source is present, but terminal-status mapping and runtime behavior remain unverified (BMS spec 0072).
- [x] **When feed sync is stale or unavailable,** retain known blocks, show the stale-feed state, and apply the agreed assignment policy. Agreed 2026-12-18: BMS warns after 5 minutes without a successful read (Maintenance page and a "not recently verified" note in the assign window); trucks with known or provisional blocks stay refused; other assignments are allowed; the next successful poll (every minute) re-applies and validates the schedules.
- [ ] **Retire or reconcile the legacy B1-B6 synchronous handling** and any active holds from that contract before cutover. Decided 2026-12-18 to leave the routes for now: nothing calls them and the local database has no old holds. The team checks staging for holds in state HELD or CONFIRMED with no schedule version first; the routes are removed in a later change.
- [ ] **Flow A joint runtime acceptance:** re-run the end-to-end scenarios below after the current VMMMS sender fixes. VMMMS source and focused unit evidence are complete; this post-fix runtime check is not.
- [ ] **Flow B joint runtime acceptance:** complete feed pagination, terminal-status reconciliation, immediate blocking and trip flagging, acknowledgment, conflict resolution, stale-feed, and dispatch-race scenarios after VMMMS, BMS, gateway, and shared-auth changes are ready.

## VMMMS checklist

Two separate pieces of work. Do the Flow A list for the fleet and truck status, and the Flow B list for the maintenance-schedule feed. An item in one list does not need anything from the other.

### Flow A: fleet list, truck status and In Transit

Flow A's VMMMS source implementation includes recurring rules for any year and an Admin-managed calendar for officially announced one-off dates. The calendar requires a migration that is authored but not applied; future official dates are added and reviewed through the two-Admin workflow after announcement. Auth's BMS client seed includes `fleet.trip-eligibility.read`, and `npm run seed:clients` completed against the configured Auth database; the authorized staging/runtime grant and token path have not been verified. The number-coding migration, deployment and joint runtime acceptance remain open.

- [x] **A2 sender:** the advisory-lock transaction uses Prisma `$executeRaw`; HTTP 400 is terminal, later vehicle versions can proceed, and transient failures retain per-vehicle ordering. Focused service tests cover the lock, payload, retries, ordering, and terminal 400.
- [x] **A3 sender:** HTTP 400 from either target is retained as a target-specific terminal error and is excluded from retries; transient delivery failures remain retryable. Focused service tests cover the BMS 400 path and transient retry behavior.
- [x] **A1 inactive-vehicle behavior:** fleet lists contain only active, non-deleted vehicles; detail reads return 404 for inactive, deleted, or unknown IDs. Active detail responses include `availabilityVersion` and `isAssignable`. BMS uses the A3 `VEHICLE_DEACTIVATED`/`VEHICLE_DELETED` event for a specific lifecycle reason and treats an A1 404 as unassignable. No `isActive` field is needed on an active-only response.
- [ ] **Send the status message right away:** today the A2 sender delivers its queue once a minute, on the minute, so a change can reach BMS up to 60 seconds late (BMS's 30-second catch-up from route A1 often gets there first). If A2 is sent as soon as the status changes, BMS shows it within about 5 seconds and this document can say so again.
- [ ] **In Transit ([route A5](#in-transit-bms-provides-it-vmmms-only-shows-it)):** BMS serves the list; VMMMS reads and shows it. BMS source is built (spec bms/0050 AC-22), and the VMMMS consumer is implemented locally (spec vmms/0066). The Auth grant merged in PR #123; seeding and joint runtime acceptance remain open.
  - [ ] Obtain and verify a service token for client `vmms` with the scope `fleet.in-transit.read` for audience BMS. Auth seed code includes the grant (PR #123), but the target Auth database seed and token issuance have not been verified.
  - [x] Read `GET /bms/integrations/vmms/fleet/in-transit` through the BMS gateway on a 30-second backend poll; validate the response and expire the transient result after 30 seconds.
  - [x] Match each item to a truck by `vmmsVehicleId` (the same id as route A1) and show the existing In Transit label and filter.
  - [x] Keep it display only: the read model is in memory and does not change `availabilityVersion`, maintenance plans, work orders, or send anything to BMS.
  - [x] Let Under Repair and Under Maintenance win over the label and filter.
  - [x] If BMS fails, times out, or returns invalid data, clear the previous result so no In Transit label remains.
  - [ ] Joint runtime test after the Auth grant is seeded: start a trip in the BMS app and verify In Transit appears in VMMMS within a minute; complete/cancel the booking and verify the label goes away.

### Flow B: maintenance-schedule feed

VMMMS Flow B feed source is present locally. A previously reported backend CI failure has not been rerun as CI. Latest local VMMMS verification on 2026-12-17 passed backend lint and TypeScript with 79 Jest suites and 812 tests, plus web lint/build and 83 Vitest tests. BMS feature enablement, deployment and joint runtime acceptance remain open.

- [x] **save independently:** schedule mutations use VMMMS persistence and do not require a synchronous BMS request in the updated source. Backend CI was reported failed and has not been rerun; runtime verification remains pending.
- [x] **publish changes:** VMMMS source exposes an authenticated, paginated schedule feed with per-schedule versions and inactive status snapshots. CI, runtime, and terminal-status mapping verification remain pending.
- [x] **BMS consumer source:** BMS source polls every page, applies active versions as provisional local blocks before review, and deduplicates stale or repeated versions. It requests `maintenance.schedule.read`; the feature flag is off. Runtime verification is pending.
- [ ] **acknowledgment and dispatch acceptance:** BMS blocks and flags on ingest, offers only Acknowledge, and resolves affected trips in BMS; no BMS action or outage changes the VMMMS schedule or releases a known block. BMS source does this since 2026-12-17 and treats `DONE` as closed; stale-feed assignment behavior and runtime acceptance remain unresolved.
- [ ] **integrated acceptance:** grant `maintenance.schedule.read` to client `bms` for audience VMMMS, enable the consumer, deploy the feed and consumer, and complete the feed/acknowledge/resolve/dispatch-race scenarios. These integration gates are not complete.

## When you can test

**Flow A** (local source and focused unit checks are complete; run this joint runtime acceptance with shared, VMMMS, and BMS up and migrated):
1. In VMMMS, set a truck that has a confirmed Job Order tomorrow to Under Maintenance.
2. Within about a minute (VMMMS sends its queued messages once a minute and BMS's own catch-up runs every 30 seconds; the open page itself refreshes every five seconds), BMS's visible availability page shows it Under Maintenance without a manual refresh, the affected Booking shows "Needs Reschedule" in Operations and CS, its Job Order shows "Pending", and Operations and CS get notifications.
3. Add a truck in VMMMS. It appears in BMS's list.
4. Stop BMS, change a truck's status, and start BMS again. Startup catch-up reads the current state from A1.
5. **Only affected trips:** give a truck one trip in 3 days and one in 20 days, then set it Under Repair. With no future `expectedBackAt` in the BMS vehicle profile, only the trip in 3 days is flagged. Set a future expected return 25 days out in that BMS profile and reconcile again; the trip in 20 days is flagged too.
6. **Deactivated truck:** retire a truck in VMMMS. Every upcoming trip is flagged, and assigning it is refused with 409 `VEHICLE_UNAVAILABLE` and "This truck was retired in VMMMS."
7. **Catch-up:** change a truck's status in VMMMS without delivering A2. BMS's next A1 catch-up within 30 seconds fixes the status and flags the trips.
8. **Repair opened and closed (VRMS > VMMMS > BMS), run 2026-12-20:** with VRMS, VMMMS and BMS up, sign in to VRMS as the VRMS Admin (the only role with "create repair"; admin accounts ask for a six digit code from the auth logs) and open a repair on a truck.
   - On an Available truck that has a confirmed booking in the next seven days: VMMMS sets the truck to Under Repair within about 20 seconds; BMS shows Under Repair within about a minute, the booking shows "Needs Reschedule", its Job Order "Pending", notifications are created, and assigning that truck is refused with 409 `VEHICLE_UNAVAILABLE` ("Vehicle is under repair in VMMMS").
   - On a truck already Under Maintenance: it becomes Under Repair in VMMMS, then in BMS.
   - Cancel or close the repair: VMMMS puts the truck back to Under Maintenance if the maintenance work order is still active, otherwise Available, and BMS follows. Flagged bookings stay flagged until staff resolve them.
   - Use trucks that have no open VRMS repair. Seeded demo repairs never reached VMMMS, so they don't take part in this flow. Take database backups first and restore them afterwards.

**Flow B** (the target behavior; BMS source does not yet implement steps 3 to 9):
1. Create a VMMMS schedule while BMS is stopped. VMMMS saves successfully without a BMS preview, hold, approval or acknowledgment; this needs runtime acceptance after the reported CI failure is resolved.
2. Enable the BMS consumer with the approved grant and read all feed pages. Verify version recording and deduplication.
3. Publish a schedule that overlaps a booked trip. Before anyone does anything, the truck is blocked for that date, the Booking shows Needs Reschedule, its Job Order is Pending, the conflict lists the trip as open, and Operations and Customer Support are notified. Assigning the truck on that date is refused.
4. As Operations, open the notification. The only schedule action is **Acknowledge**; there is no Accept, Approve or Reject.
5. Acknowledge. The user and time are recorded. The VMMMS schedule, the block, the Booking, the Job Order and the open conflict are unchanged.
6. Reassign the trip to another available truck. Its conflict is resolved and the block stays.
7. Publish an overlap for a trip with no available replacement truck. Operations cannot reassign it and sees that Customer Support must reschedule it first. After Customer Support's new date is in effect, Operations assigns a truck and the conflict is resolved.
8. Publish a schedule with no overlapping trip. It blocks the date, can be acknowledged, and shows no trips to resolve.
9. Publish a newer version that moves an acknowledged schedule. The block moves, the new date needs a new acknowledgment, and trips are checked for both dates.
10. Stop the feed consumer or make the feed unavailable. VMMMS must still create, move, complete, or cancel schedules. Verify BMS stale-feed behavior; current source warns after 5 minutes but permits assignment, so the agreed safety policy is not yet met.
11. Publish newer cancelled, completed, deleted, and `DONE` VMMMS snapshots. BMS releases only its own block and clears the open conflicts it caused, for every terminal-state mapping.

---

# Reference

## Who owns what

| System | Owns | Never does |
|---|---|---|
| VMMMS | trucks, garages, truck status, maintenance plans and dates | stores bookings, clients or Job Orders |
| BMS | bookings, dispatch, Job Orders, crew | edits trucks or truck status, books maintenance |

BMS shares only schedule details with VMMMS: booking and JO numbers, dates, times and status. Client names, addresses and rates stay in BMS.

## How every call works

The same as [repair-integration.md](repair-integration.md#how-every-call-works), which VRMS keeps:

- **Tokens:** a service token from `POST /auth/token` (`client_credentials`, the target system as `audience`, the scope). The copied `service-token-client.ts` does it.
- **Gateway:** call through the suite gateway's internal address, `SUITE_GATEWAY_INTERNAL_URL`. The one exception is route A1, which BMS already calls on the internal network at `VMMS_INTERNAL_URL` ([fleet-api.md](fleet-api.md)).
- **Receivers check:** `aud` is their own system, the scope, and the caller's `client_id` (403 `FORBIDDEN` otherwise). Every answer carries `Cache-Control: no-store`.
- **Flow A events:** A2/A3 events carry identifiers and an event version. A2 versions are per truck; A3 versions are per entity. Flow B is a read-only current-state feed with its own per-schedule version, not a command event.
- Times are UTC ISO 8601 ending in `Z`; plain maintenance dates are `YYYY-MM-DD` in Asia/Manila.

### The retry rule

This applies to the outbound A2/A3 fleet-change messages. Maintenance schedules use a read-only feed: BMS polls again after a failure and reconciles the newest per-schedule version. VMMMS schedule writes have no BMS retry or hold dependency.
### Flags for affected work

BMS keeps one flag per booking with its cause, shared with repairs ([bms-vrms-integration.md](bms-vrms-integration.md#flag-for-affected-work)), so Operations has one list to work through:

| Cause | Label | Clears when |
|---|---|---|
| Truck unavailable or deactivated (A), only the trips in [the window](#which-trips-get-flagged) | Booking: "Needs Reschedule"; stored Job Order: "Pending" and hidden from Operations and driver/helper Job Order lists | impact flag clears when reassigned, rescheduled, or the truck is Available again; workflow statuses remain until staff resolve them. The Job Order returns after staff reschedule the Booking and confirm a complete assignment. |
| Active maintenance schedule on a booked date (B), from the moment BMS ingests it | Booking: "Needs Reschedule"; Job Order: "Pending"; "Clashes with maintenance WO-…" | the trip is reassigned or rescheduled, or a newer VMMMS version moves or closes the maintenance; acknowledging never clears it; workflow statuses remain until staff resolve them |

### Auth grants

| Client | Audience | Scopes | For | Granted in welinc-auth today |
|---|---|---|---|---|
| bms | VMMMS | fleet.read | route A1, fleet and garage reads | yes; existing grant |
| bms | VMMMS | fleet.trip-eligibility.read | proposed route A4, trip-specific number-coding check | seed applied to the configured Auth database; environment identity and partner approval not verified |
| bms | VMMMS | maintenance.schedule.read | route B7, versioned maintenance-schedule feed | seed applied to the configured Auth database; staging/runtime verification pending |
| vmms | BMS | fleet.availability.write, fleet.change.write | routes A2, A3 | yes (since 2026-11-27, VRMS spec 0029) |
| vmms | BMS | fleet.in-transit.read | route A5, trucks In Transit (display only) | Auth seed change merged in PR #123; target database seed and staging token verification not verified |

Route B7 requires the dedicated `maintenance.schedule.read` grant for client `bms` with audience `VMMS`, and additionally checks the exact service client. Proposed route A4 requires `fleet.trip-eligibility.read` for client `bms` with audience `VMMS`; the seed has been applied to the configured Auth database, while partner approval and staging verification remain open. Flow A1 continues to use `fleet.read`. The old `vmms-to-BMS` `schedule.read` and `maintenance.write` grants are not part of Flow B.
### Today's VMMMS senders

VMMMS senders A2 and A3 retry transient failures from 30 seconds up to one hour, without the shared rule's 24-hour limit or an Admin retry surface. A2 preserves per-vehicle delivery order; A3 sends each combined BMS/VRMS invalidation and can deliver later events before an earlier transiently failing one. A2 now treats HTTP 400 as terminal and lets later versions proceed. A3 now treats HTTP 400 from either target as terminal and retains the target-specific error. BMS reads the canonical fleet record after A3, so the event remains an invalidation rather than a snapshot.

## Routes

| # | Caller to served by | Route | Scope | Built |
|---|---|---|---|---|
| A1 | BMS to VMMMS | GET /vmms/fleet/vehicles, /vehicles/:id, /garages | fleet.read | yes, both |
| A4 (proposed) | BMS to VMMMS | POST /vmms/fleet/vehicles/:vehicleId/trip-eligibility | fleet.trip-eligibility.read | VMMMS API and Auth seed implemented; BMS consumer and joint acceptance pending |
| A2 | VMMMS to BMS | POST /bms/integrations/vmms/vehicle-availability | fleet.availability.write | BMS yes; grant yes; VMMMS sender implemented and focused-unit-tested; post-fix joint runtime pending |
| A3 | VMMMS to BMS | POST /bms/integrations/vmms/fleet-changes | fleet.change.write | yes, both; grant yes |
| B7 | BMS to VMMMS | GET /vmms/integrations/bms/maintenance-schedules?cursor=...&limit=... | maintenance.schedule.read | VMMMS source present; Auth seed applied to configured database; BMS consumer feature flag off; staging/runtime verification pending |

Route A1 is called on the internal network at VMMS_INTERNAL_URL (fleet-api.md). Proposed route A4 and the other integration routes go through the suite gateway.
## Flow A: fleet list and availability (VMMMS > BMS)

BMS shows VMMMS's garages and trucks with their live status, so Admin and Operations see which trucks can be assigned. BMS never edits fleet records.

1. **BMS loads the fleet** (route A1): garages, and each truck's plate, type, capacity, garage and status. Read only; the truck page shows "Managed in VMMMS".
2. **BMS adds its own side:** a truck VMMMS marks Available that has a Job Order today shows "Assigned" with the JO number. Filters: garage, status, truck type.
3. **VMMMS tells BMS when the fleet changes** (routes A2 and A3): status changes, and trucks or garages added, edited, moved or deactivated.
4. **BMS updates and flags:** BMS shows the change within about a minute of VMMMS making it (measured 2026-12-20: 20 to 60 seconds), and the visible availability list refreshes every five seconds after that. Each affected assigned Booking is persisted as "Needs Reschedule" in Operations Scheduling and Customer Support Booking; its corresponding Job Order is persisted as "Pending". The stored Job Order is hidden from Operations and driver/helper Job Order lists until staff reschedule the Booking and confirm a complete assignment. Operations and Customer Support are notified. Only the trips inside the [window](#which-trips-get-flagged) are updated, not every upcoming trip. When an impact clears, the Booking and Job Order statuses stay in place until staff resolve them through existing workflows.
5. **BMS checks again before assigning:** it reads the one truck fresh from VMMMS (the list is cached 30 s, this read never is) and refuses it with its [reason](#when-assignment-is-refused), even when the list on screen is a few minutes old. The Available check is built. The other reasons are new.
6. **BMS catches up once a day** ([daily catch-up](#daily-catch-up)), so a lost message can't leave a wrong status for long.

### Which trips get flagged

A status change doesn't say how long the truck will be out, so BMS flags only the trips inside the smallest window it knows:

| The truck is… | BMS flags trips… |
|---|---|
| Under Repair or Under Maintenance, with a future `expectedBackAt` in BMS's vehicle dispatch profile | before the expected return date |
| Under Repair or Under Maintenance, with no future `expectedBackAt` in BMS's vehicle dispatch profile | in the next **7 Manila calendar days**. The [daily catch-up](#daily-catch-up) flags new trips as they come inside the window |
| Deactivated or deleted | every upcoming trip: the truck isn't coming back |

Flow B supplies maintenance dates from VMMMS. The Flow A seven-day fallback still applies to repair statuses that have no expected return date. When an expected return becomes available in the BMS profile, reconciliation uses it instead of the seven-day fallback. When the truck turns Available, its VMMMS impact clears.

### When assignment is refused

BMS reads the one truck fresh at every assignment and refuses for the first reason that applies. The dispatcher sees the message and picks another truck.

| Reason | Answer | The dispatcher sees |
|---|---|---|
| VMMMS doesn't answer in 3 s, or answers 5xx | 503 `FLEET_UNAVAILABLE` | "VMMMS is offline. Try again in a moment." |
| Deleted, deactivated or unknown truck (VMMMS answers 404) | 409 `VEHICLE_UNAVAILABLE`, as built ([`vmms-fleet.provider.ts`](../../welinc-backend-bms/bms-dispatch-service/src/fleet/vmms-fleet.provider.ts)) | Specific deactivated/deleted reason when the A3 event was recorded; otherwise "Vehicle is no longer available in VMMMS." |
| Status isn't Available | 409 `VEHICLE_UNAVAILABLE` | "This truck is Under Repair" (or Under Maintenance) |
| Maintenance date has an active local block from an ingested VMMMS schedule, acknowledged or not | 409 `VEHICLE_MAINTENANCE_PENDING` | "This truck is blocked for maintenance on this date (VMMMS WO-…)." |
| Maintenance date has a block confirmed earlier (legacy B4, or approved before Acknowledge replaced Approve) | 409 `VEHICLE_MAINTENANCE_BLOCKED` | Maintenance scheduled on this date (VMMMS work order ...). |
| Truck already taken on that date | dispatch's existing answer | unchanged |

Deleted, deactivated or not-Available trucks all answer `VEHICLE_UNAVAILABLE`. The A1 active-fleet snapshot detects missing assigned trucks during catch-up; the A3 event store gives a specific lifecycle reason when such an event was received. Because VMMMS's single-truck 404 does not distinguish deactivated, deleted and unknown IDs, a missing lifecycle event yields a generic safe reason.

### In Transit (BMS provides it, VMMMS only shows it)

**Who decides:** BMS. A truck is **In Transit** when its assigned driver starts the trip in the mobile app (the pre-trip check passes, then Start trip). VMMMS never sets it and takes no action on it. VMMMS stays the source of `AVAILABLE`, `UNDER_REPAIR` and `UNDER_MAINTENANCE`, and routes A1 and A2 do not change.

**What BMS does with it** ([BMS spec 0050](../specs/bms/0050-weekly-crew-availability-and-assignment-validation/index.md), AC-19 to AC-21):

- The truck shows **In Transit** (blue) on Vehicle Availability, with its own status filter. The Scheduling list has an In Transit filter for the booking.
- It stays In Transit until the booking is Completed or Cancelled, and drops off by itself 24 hours after the trip started if neither happens.
- Repair and maintenance win: a truck VMMMS marks `UNDER_REPAIR` or `UNDER_MAINTENANCE` shows that status, not In Transit.
- A truck on a started trip is not offered when assigning. Nothing is flagged "Needs Reschedule" because of it.

**How VMMMS reads it (route A5, BMS and VMMMS source implemented; joint runtime pending).** VMMMS reads the BMS list through its backend and shows the In Transit label and filter on the Vehicles page.

`GET /bms/integrations/vmms/fleet/in-transit` (through the BMS gateway, like the other VMMMS calls; service token from client `vmms` with the new scope `fleet.in-transit.read`; see [auth grants](#auth-grants)). It answers 200, `Cache-Control: no-store`:

```ts
{
  items: Array<{
    vmmsVehicleId: string;   // the same id as route A1
    bookingNo: string | null; // null only if BMS's booking service could not be read
    startedAt: string;        // when the driver started the trip
  }>;
  generatedAt: string;
}
```

Only trips open now are listed. An empty `items` means no truck is In Transit. Without a token, with a person's token, or from another client, BMS answers 401 or 403 like every route under this prefix.

**VMMMS implementation and remaining gates:**

1. **Pending Auth database gate:** the grant for client `vmms`, audience BMS, scope `fleet.in-transit.read` is merged in Auth PR #123 and included in the client seed. It takes effect in a target database after `npm run seed:clients` runs there. Until then, VMMMS fails closed and shows no BMS-derived In Transit label.
2. **Implemented locally:** matching by `vmmsVehicleId`, the same ID BMS reads on route A1.
3. **Implemented locally:** display only, without storing truck status, changing `availabilityVersion`, touching maintenance/work orders, or sending anything to BMS.
4. **Implemented locally:** backend polling every 30 seconds; failed or invalid reads clear the prior result.
5. **Implemented locally:** Under Repair and Under Maintenance remain higher priority.
6. **Pending joint runtime acceptance:** verify trip start, completion/cancellation, and outage behavior after the Auth grant is available in the shared environment.

### Daily catch-up

Messages can be lost: a VMMMS sender gives up after 24 hours, or an event fails for good. To fix that without help from VMMMS, BMS catches up once a day (proposed 02:00 Asia/Manila) and every time it starts:

1. Read the full list (route A1, not the cache).
2. **A different status:** apply it as if route A2 had sent it, with the same flags and notifications. The fresh read wins, and BMS keeps the stored `eventVersion`, so the next real A2 still applies.
3. **A truck missing from the list:** treat it as deactivated (the list holds only active trucks).
4. **Roll the 7-day window forward:** flag trips that just came inside it ([which trips get flagged](#which-trips-get-flagged)).
5. Record how many trucks it fixed, for the BMS Admin.

If VMMMS is offline, the catch-up records the failure, changes no fleet or impact state, and retries on the next 30-second poll.

### Route A1: fleet reads (BMS reads, as built)

See [fleet-api.md](fleet-api.md): active `FleetVehicle` list and detail responses include `status`, `availabilityVersion`, `isAssignable`, and the optional `expectedBackAt` maintenance estimate. Inactive, deleted, and unknown IDs return 404; A3 invalidation events carry the specific deactivation/deletion lifecycle reason.

### Route A2: truck status (VMMMS sends, BMS receives)

As VMMMS's sender builds it (`bms-availability.service.ts`), one per status change:

```ts
{
  eventId: string;
  eventVersion: number;          // per truck: VMMMS vehicles.availabilityVersion; keep the highest, ignore lower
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

VMMMS treats only 200 and 202 as done. BMS never answers 4xx for a truck it doesn't know: it stores the status and reads the truck on the next list.

### Route A3: fleet change (VMMMS sends, BMS receives)

```ts
{
  eventId: string;
  entityType: 'VEHICLE' | 'GARAGE';
  entityId: string;              // VMMMS vehicles.id or garages.id
  changeType: 'VEHICLE_CREATED' | 'VEHICLE_IMPORTED' | 'VEHICLE_UPDATED' | 'VEHICLE_DELETED' | 'VEHICLE_DEACTIVATED'
            | 'ODOMETER_UPDATED' | 'GARAGE_CREATED' | 'GARAGE_UPDATED' | 'GARAGE_DELETED';
  occurredAt: string;
}
```

As VMMMS's sender builds it (`bms-fleet-changes.service.ts`); the change types are every value VMMMS records today. BMS answers 202 and reads the record fresh (route A1). It never uses the message's fields beyond the ids. `VEHICLE_DELETED` is VMMMS's soft delete (`deletedAt` set, `isActive` false). `VEHICLE_DEACTIVATED` is sent when Operations deactivates a vehicle directly or approves a VRMS-requested retirement (`isActive` false). BMS treats both the same way: it flags that truck's upcoming bookings as "Needs Reschedule" and corresponding Job Orders as "Pending". A move to another garage arrives as `VEHICLE_UPDATED`. `ODOMETER_UPDATED` needs nothing in BMS.

## Flow B: versioned maintenance-schedule feed (VMMMS > BMS)

Maintenance takes priority over bookings. VMMMS owns schedules; BMS owns dispatch, its local blocks, Bookings, Job Orders, and the reassignment or rescheduling of affected trips. This replaces the synchronous B1-B6 preview/hold/confirm/cancel contract described in the original BMS spec 0072. BMS has source for the new consumer, but it is feature-flagged off; BMS owners must coordinate the cutover and update their spec before enabling it.

VMMMS saves schedule changes using only its own validation and database. BMS reachability, conflicts, or acknowledgment never gate, participate in, or reverse a VMMMS schedule write. During cutover, BMS owners must reconcile active holds created by the superseded B1-B6 contract before disabling their legacy handling; VMMMS no longer retries or releases those holds through the old write API.

1. **VMMMS saves or changes a schedule.** Its current snapshot appears in the read-only, versioned feed. `serviceDate` is the planned service date; it is not the VMMMS schedule creation date.
2. **BMS continuously reads every feed page** using its own service token (audience VMMMS, scope `maintenance.schedule.read`). BMS stores the highest applied version per scheduleId and ignores duplicate or older versions.
3. **BMS immediately applies a local provisional dispatch block** for each active schedule version it ingests. The dispatch assignment path must see it and refuse a new trip for that truck and date. The block is called provisional because it is BMS's copy of VMMMS's current version, not because it waits for approval.
4. **BMS immediately finds the existing trips that overlap** and flags them: Booking to Needs Reschedule, Job Order to Pending with the maintenance work order as the reason, and notifies Operations and Customer Support. None of this waits for a person.
5. **Operations acknowledges the notification.** It is the only action on the schedule itself. It confirms that BMS Operations has received and understood the conflict. It does not approve, reject, or change the VMMMS schedule, the block, or any trip.
6. **After acknowledging, Operations resolves each affected trip** by either:
   - **reassigning** it to another available truck, which keeps its date; or
   - **rescheduling** it through the existing BMS reschedule process.

   If no replacement truck is available, **Customer Support reschedules the booking first**; Operations assigns a truck once the new date is in effect.
7. **The block stays active until VMMMS publishes a newer version** that moves, cancels, completes, or deletes the schedule. Acknowledging or resolving every trip does not release it.
8. **When VMMMS changes or closes a schedule,** the feed version advances. BMS applies the newer snapshot: a moved schedule moves the block, re-checks trips for both dates, and needs a new acknowledgment; a closed one releases the block and clears the open conflicts it caused. Statuses already set stay until staff resolve them.
9. **When BMS cannot read the feed,** VMMMS continues normally and BMS retains the local blocks it already knows. Current BMS source displays stale-feed state but permits assignments; change/approve the stale-feed assignment policy before calling the maintenance-priority behavior complete.

### Acknowledgment and resolution

BMS tracks the two separately. Neither is sent to VMMMS.

| Tracked | Per | States | Changes when |
|---|---|---|---|
| Acknowledgment | schedule, for its current truck and date | Not acknowledged, Acknowledged (with who and when) | Operations acknowledges; a new truck or date starts again at Not acknowledged |
| Conflict resolution | affected trip | Open, Waiting for Customer Support (no replacement truck), Resolved | the trip is reassigned or rescheduled, or VMMMS moves or closes the maintenance |

A schedule's conflict is resolved only when none of its affected trips is open or waiting. An acknowledged conflict can still be open, and stays visible to Operations until it is resolved. A schedule with no overlapping trip has nothing to resolve.

### Route B7: current maintenance-schedule feed (BMS reads, VMMMS serves)

GET /vmms/integrations/bms/maintenance-schedules?cursor=<scheduleId>&limit=<1..100>

The request requires clientId=`bms`, audience=`VMMS`, and the dedicated `maintenance.schedule.read` scope. The response is a bounded ID-ordered page with these fields:

- items: scheduleId, version, workOrderNumber, vehicleId (VMMMS vehicle UUID, nullable if the vehicle record is unavailable), vehiclePlate, serviceDate (YYYY-MM-DD, Manila date), startDate, targetDueDate, expectedReturnDate, status, deletedAt, updatedAt (UTC ISO 8601)
- nextCursor: string or null

VMMMS retains cancelled, completed, and deleted schedule rows in the feed as inactive snapshots so BMS can remove its own block. The version advances when the vehicle, planned service date, work-order number, schedule status, or deletion state changes. No mechanic identity, checklist contents, cost fields, booking/customer data, or credentials are returned. BMS reads all pages again on subsequent reconciliation; it does not acknowledge the feed or write a decision back to VMMMS.

**Timing and dispatch safety:** BMS must apply each active snapshot as a provisional local block before its assignment path can allocate that vehicle/date. BMS's feed consumer must run continuously and show its last successful reconciliation time. A feed outage never blocks VMMMS schedule saving; BMS retains known blocks and follows its stale-feed assignment policy until it has reconciled again.
## Open questions

1. The BMS reader for B7 is implemented in source (BMS spec 0072) but switched off. The Auth seed with `maintenance.schedule.read` was applied to the configured Auth database; BMS can enable the consumer after authorized staging grant and route verification.
2. Settled by BMS 2026-12-18 (VMMMS to confirm): poll every minute, warn after 5 minutes, keep known and provisional blocks refusing assignment, allow other assignments with a "not recently verified" note, and re-sync on the next successful read.
3. BMS uses the dedicated `maintenance.schedule.read` grant for client `bms` on audience `VMMS`; Flow A retains `fleet.read`.
4. BMS closes `CANCELLED`, `COMPLETED`, `DONE` and deleted snapshots (since 2026-12-17). VMMMS to confirm no other status is terminal.
5. Joint acceptance must verify page traversal, version deduplication, blocks and trip flags before any acknowledgment, stale-feed assignment behavior, and the schedule-save/dispatch race.
6. Whether a job lasting several days should block every day. BMS blocks `serviceDate` only.
7. Settled 2026-12-18: flagging a trip on ingest sends no customer email. The customer is emailed only when staff move the booking to another date (the existing reschedule email); a truck swap sends nothing.
8. BMS spec 0072 and VMMMS spec 0045 still describe BMS Approve/Reject or confirmation. Their owners need to align them with this document.

Settled:

- **The offline list** (agreed 2026-11-27): when VMMMS is down, the list shows the last copy with "VMMMS offline, last updated ...", and assignment keeps reading fresh and refusing with 503 FLEET_UNAVAILABLE. Showing an old copy is fine; acting on one isn't. See fleet-api.md.
- **Flow B ownership and authority:** VMMMS writes its own schedule without calling BMS. BMS reads the versioned feed and owns local dispatch blocks and booking handling. A BMS decision never writes back to or rejects the VMMMS schedule.
- **Acknowledge, not approve (BMS):** the only action on an ingested schedule is Acknowledge. Blocking and trip flagging happen on ingest, and resolution is tracked apart from acknowledgment. BMS never accepts or rejects a VMMMS schedule.
- **Flow B privacy:** only schedule identifiers, work-order number, vehicle identity, planned service date, status, deletion state, version, and update time are shared. No cost, mechanic, checklist, or booking/customer fields.
- **Legacy contract:** B1-B6 preview/hold/confirm/cancel is superseded for the VMMMS schedule workflow. BMS spec 0072 describes the BMS side.
- **Flow B scope:** the earlier vmms-to-BMS `schedule.read` and `maintenance.write` grants are superseded. The feed uses `maintenance.schedule.read` for client `bms` on audience `VMMS`; Flow A uses `fleet.read`. The Auth seed has been applied to the configured database; authorized staging verification, BMS consumer activation, and runtime acceptance remain pending.
