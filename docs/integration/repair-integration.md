# Repair integration (VRMS with VMMMS and BMS)

Repairs across the three systems: VMMMS refers trucks for repair, VRMS runs the repair, and BMS plans bookings around it. Your checklist is first. The exact routes and payloads are in the [reference](#reference) below. Full design: VRMS spec [0029](../specs/vrms/0029-cross-group-integration/index.md). Every route VRMS serves, with each answer and error code, is in VRMS's API docs: `http://localhost:3000/vrms/docs` (or `https://staging-api.welinc.app/vrms/docs`), under *Integrations: VMMMS* and *Integrations: BMS*.

## VMMMS checklist

Your referral sender already works with VRMS (checked on local stacks on 2026-11-27). One fix blocks the rest of flows 1 and 2; the others make them sturdier.

- [x] **Fix the advisory locks in your two VRMS receivers (blocks every repair event).** `vrms-repair-events.service.ts` (around line 101) and the referral event receiver (around line 377) run `SELECT pg_advisory_xact_lock(...)` through `$queryRaw`. That function returns `void`, which Prisma 7's Postgres adapter can't read, so every call answers 500 (`UnsupportedNativeDataType`). Use `$executeRaw` for those lines. VRMS keeps each event and retries it for 24 hours, so nothing is lost while you fix it.
- [ ] **Send referrals from your every minute job only**, not inside the Chief Mechanic's request (`maintenance-schedules.service.ts` awaits `deliverOne`, so the tap waits up to 5 s on VRMS).
- [ ] **Check a maintenance schedule's state only when it is first linked**, not on every event. Today, if a work order changes after its referral, every later event for that ticket answers 409.
- [ ] **Refuse to deactivate a truck that has an open VRMS repair**, and name the ticket. Otherwise every later event for it answers 404.
- [x] **Serve the outside shop list to services**: `GET /vmms/fleet/outsourced-providers` behind `fleet.read`, answering `{ providers: { id, name }[] }`, active only, ordered by name. VRMS needs it to outsource a ticket ([route 8](#routes)).
- [ ] **Send `fleet-changes` to VRMS too** ([route 6](#routes)): the same body you send BMS, with audience `VRMS`.
- [ ] **Retry 401 and 403 within the 24 hours**, like 5xx (your referral sender fails them for good today).
- [ ] **Accept any `eventVersion` above the last one**, not only +1, and ignore lower ones. A safety net: VRMS never skips.
- [ ] **Let `LINKS_UPDATED` add only referrals**, without a new schedule. Until then VRMS sends `STATUS_UPDATED` for that case.
- [x] **Accept a reopen** ([route 2](#route-2-repair-events-vrms-sends-vmmms-receives-as-built)): a `STATUS_UPDATED` with an open status after `COMPLETED` or `CANCELLED` means a VRMS Admin reopened the same ticket (VRMS spec [0033](../specs/vrms/0033-admin-status-override/index.md)). Mark your record of that repair open again and the truck Under Repair, instead of refusing the event. A later close sends `COMPLETED` again. Until you accept it, each reopen shows as a failed delivery on VRMS's Deliveries page, and VRMS's Retry resends it, in order, once you do.
- [ ] **Mobile:** allow "For Repair" when any checklist item fails (today it needs more failed than passed).
- [ ] **Your own fixes toward BMS:** stop retrying a 400 forever in the availability sender (it blocks that truck's later events), and check `client_id === 'bms'` on the fleet routes.
- [ ] **Test flows 1 and 2 with us.** VRMS's side is built (see [When you can test](#when-you-can-test)); your receiver fix above comes first.

**Flows 4 to 7** (build these alongside, smallest first; shapes in [Flows 4 to 7](#flows-4-to-7-vmmms-and-vrms)):

- [ ] **Flow 7, odometer:** accept `serviceOdometerReading` on `OPENED` (the reading when the repair starts). Treat the one on `COMPLETED` as a pending reading for Operations to confirm, as your odometer rule already works.
- [ ] **Flow 6, fuel anomaly:** add "Refer for repair" on the fuel anomaly screen for the Admin and Chief Mechanic. It sends a referral (route 1) with `source: 'FUEL_ANOMALY'`, `fuelTransactionId`, the anomaly as the finding, and no `maintenanceScheduleId`.
- [ ] **Flow 5, repeat repair:** receive route 15 and add each alert to your repeated failures list beside the maintenance ones.
- [ ] **Flow 4, retire a truck:**
  - receive route 14 and show Operations the request with its ticket, reason and estimated repair cost (when given)
  - approving deactivates the truck (`isActive` false) and closes your record of that repair, since VRMS sends no `COMPLETED` for it
  - declining needs a reason
  - send the decision on route 16

- [x] **Register request:** receive [route 17](#register-request-route-17), for VRMS to ask you to add a truck you don't have, and show waiting requests in your truck list for Operations (built on your `development`, PR #56). VRMS's Retry resends any request that failed before you served it.
- [ ] **Asked 2026-12-16: referral details and photos** (VRMS spec [0052](../specs/vrms/0052-referral-photos/index.md)). Ship both together, after we say VRMS is live: VRMS refuses unknown top level fields until then.
  - Send [route 1's optional fields](#route-1-details-and-photos-vmms-sends-optional), read from the work order as it was just before For Repair, because that step deletes the failed items' `partDetails` and blanks their execution notes. No costs. Photos are JPEG and PNG only, at most 20; keep those files and their storage names with the referral.
  - Serve [route 18](#route-18-referral-photo-vmms-serves) behind `repair.referral-photo.read` for client `vrms`.
- [x] **Route 14: accept `estimatedRepairCost`** (optional, pesos) in your retirement request DTO, store it and show it to Operations. Your `forbidNonWhitelisted` validation answers 400 to any request that carries it today.

## BMS checklist

BMS's server side is built ([spec bms/0057](../specs/bms/0057-vrms-repair-integration-backend/index.md), checked on a local stack on 2026-12-05); its screens are built too. Flow 3 was rehearsed on one local stack with a real VRMS ticket on 2026-12-05; testing it together is still to do. VRMS's side is built, and your shapes below are the ones VRMS already sends and reads.

- [x] **Route your gateway:** add `/bms/integrations/vrms/*` and `/bms/integrations/vmms/*` to `bms-gateway/src/routes.ts`. Both go to dispatch, which checks the service token (VMMMS in spec bms/0025, VRMS in [spec bms/0028](../specs/bms/0028-gateway-vrms-route/index.md)).
- [x] **Serve the truck's upcoming trips** ([route 9](#route-9-upcoming-trips-bms-serves)) behind `schedule.read` for client `vrms`.
- [x] **Receive repair updates** ([route 10](#route-10-repair-update-vrms-sends-bms-receives)): write `VehicleDispatchProfile.statusReason`, `expectedBackAt` and `statusRemarks`, and flag bookings before `expectedReturnAt` as "Affected by repair REP-…" for Operations and Customer Support.
- [x] **Send expedite requests** ([route 11](#route-11-expedite-request-bms-sends-vrms-serves)), one per affected Job Order, with the [retry rule](#the-retry-rule) and a BMS Admin retry button.
- [x] **Receive expedite answers** ([route 12](#route-12-expedite-answer-vrms-sends-bms-receives)) and show them to Operations.
- [x] **Show the active repair** ([route 13](#route-13-active-repair-vrms-serves)) on your booking and truck pages: status, issues done of total, expected back.
- [x] **Receive VMMMS's availability and fleet change events** (spec vmms/0026). Your grants come with this change. Built in [spec bms/0025](../specs/bms/0025-vmms-fleet-receivers/index.md).
- [ ] **Test flow 3 with us** once both sides are in.
- [ ] **Asked 2026-12-16: serve the truck's last finished trip** ([route 19](#route-19-last-finished-trip-bms-serves)) behind `schedule.read` for client `vrms` (no new grant). VRMS prefills a new ticket's driver from it and falls back to its own until you answer (VRMS spec [0052](../specs/vrms/0052-referral-photos/index.md)).

## VRMS checklist (ours, so you know when to test)

- [x] **welinc-auth grants** for all three clients ([table](#auth-grants)). Your token requests are refused until this is on staging.
- [x] **Referral intake, the Referrals tab, and repair events back to VMMMS** (routes 1, 2, 3). VMMMS can test flow 1 from here.
- [x] **Status and history reads, the outside shop picker, the fleet copy** (routes 4 to 8). Until route 8 exists, VRMS shows four stand in shops.
- [x] **Flow 3:** trips card, repair updates, expedite requests and answers, the active repair read (routes 9 to 13), against a stand in for BMS. Checked against BMS once your routes land.
- [x] **Flows 7, 6, 5, 4**, in that order: the opening and closing odometer, fuel anomaly referrals, the "Repeat repair" mark, "Close as beyond repair" (routes 14 to 16), and the register request (route 17). Checked with unit tests; checked with VMMMS once your receivers land.
- [ ] **Referral details and photos** (routes 1 and 18, spec [0052](../specs/vrms/0052-referral-photos/index.md)): VRMS's side is built and checked with a stand in for route 18. A referral without the new fields works as before.
- [ ] **Driver prefill from BMS** (route 19, spec [0052](../specs/vrms/0052-referral-photos/index.md)): ships before BMS's route and uses VRMS's own last driver until it answers.
- [ ] **On staging**: grants applied, fleet linked, all flows checked.

## When you can test

**VMMMS, flow 1** (once VRMS's second box is ticked; local stacks with shared, VRMS and VMMMS up and migrated):
1. As a VMMMS Chief Mechanic in the mobile app, mark an inspection with a failed item "For Repair".
2. As `vrms.admin@welinc.com`, open Repairs, then Referrals, then "Open a ticket", and save. The work order shows the ticket number, and the truck shows Under Repair in VMMMS (and in BMS's fleet list).
3. Close the ticket in VRMS. VMMMS starts its final check, and once that passes the truck is Available again.
4. Stop VMMMS, change a ticket's status, and start VMMMS again. The event arrives within a minute, and VRMS's Deliveries tab (Audit Logs page) shows the retries.

**BMS, flow 3:** open a ticket on a truck with a confirmed Job Order. VRMS shows the trip, and BMS flags the booking. Send an expedite request, accept it in VRMS with a new date, and BMS gets the answer and the new date.

---

# Reference

## Who owns what

| System | Owns | Never does |
|---|---|---|
| VMMMS | trucks, garages, outside shops, truck status | stores repair data beyond ticket ids, numbers, status and shop |
| VRMS | repair tickets, issues, parts, costs | writes truck status or edits trucks (it keeps a read only copy) |
| BMS | bookings, dispatch, Job Orders | writes truck status, or sees repair costs and notes |

## How every call works

- **Tokens:** a service token from `POST /auth/token` (`client_credentials`, the target system as `audience`, the scope). The copied `service-token-client.ts` does it.
- **Gateway:** call through the suite gateway's internal address, `SUITE_GATEWAY_INTERNAL_URL`.
- **Receivers check:** the token is a service token (403 `WRONG_TOKEN_USE` for a person's), `aud` is their own system (401 `WRONG_AUDIENCE`), and the scope and the caller's `client_id` match (403 `FORBIDDEN`). An expired token is 401 `TOKEN_EXPIRED`; when the receiver can't reach welinc-auth's keys it answers 503 `AUTH_UNAVAILABLE`. Every answer carries `Cache-Control: no-store`.
- **Duplicates:** every message has an id (`eventId`, `referralId`, `requestId`). The same id with the same body answers success again with `duplicate: true`. The same id with a different body answers 409.
- **Full state:** events carry the full current state plus an `eventVersion` per ticket. Times are UTC ISO 8601 ending in `Z`.

### The retry rule

| Answer | Sender does |
|---|---|
| any 2xx | done |
| 401, 403, 408, 429, 5xx, network error, timeout (5 s) | retry after 30 s, doubling up to 1 hour |
| any other 4xx | failed at once; keep the code and show it to an Admin |
| still failing 24 hours after the first try | failed (VRMS marks it on the first failed answer after that) |

A failed message gets a Retry button for an Admin, and Retry restarts the 24 hours. Messages for one repair ticket go in order: a later one waits while an earlier one is failed.

### Auth grants

| Client | Audience | Scopes |
|---|---|---|
| `vrms` | `VMMS` | `fleet.read`, `fleet.repair-status.write`, `repair.referral-status.write` |
| `vrms` | `BMS` | `schedule.read`, `repair.update.write` |
| `vmms` | `VRMS` | `repair.referral.write`, `repair.status.read`, `repair.history.read`, `fleet.change.write` |
| `vmms` | `BMS` | `fleet.availability.write`, `fleet.change.write` |
| `bms` | `VRMS` | `repair.status.read`, `repair.expedite.write` |

Flows 4 and 5 and the register request add `vrms` on `VMMS`: `vehicle.retire.write`, `repair.repeat.write` and `vehicle.register.write`; and `vmms` on `VRMS`: `retirement.decision.write` (VRMS spec 0029 child 0005, AC-33). Referral photos add `vrms` on `VMMS`: `repair.referral-photo.read` (VRMS spec 0052, AC-34).

## Routes

| # | Caller → served by | Route | Scope | Built |
|---|---|---|---|---|
| 1 | VMMMS → VRMS | `POST /vrms/integrations/vmms/repair-referrals` | `repair.referral.write` | both |
| 2 | VRMS → VMMMS | `POST /vmms/integrations/vrms/repair-events` | `fleet.repair-status.write` | both (VMMMS answers 500, see your checklist) |
| 3 | VRMS → VMMMS | `POST /vmms/integrations/vrms/referral-events` | `repair.referral-status.write` | both (VMMMS answers 500, same fix) |
| 4 | VMMMS → VRMS | `GET /vrms/integrations/vmms/repairs/:repairTicketId` | `repair.status.read` | both |
| 5 | VMMMS → VRMS | `GET /vrms/integrations/vmms/vehicles/:vmmsVehicleId/repair-history` | `repair.history.read` | both |
| 6 | VMMMS → VRMS | `POST /vrms/integrations/vmms/fleet-changes` | `fleet.change.write` | VRMS yes, VMMMS sender no |
| 7 | VRMS → VMMMS | `GET /vmms/fleet/vehicles`, `/vehicles/:id`, `/garages` | `fleet.read` | both |
| 8 | VRMS → VMMMS | `GET /vmms/fleet/outsourced-providers` | `fleet.read` | VRMS reader yes, VMMMS no |
| 9 | VRMS → BMS | `GET /bms/integrations/vrms/vehicles/:vmmsVehicleId/schedule` | `schedule.read` | both |
| 10 | VRMS → BMS | `POST /bms/integrations/vrms/repair-updates` | `repair.update.write` | both |
| 11 | BMS → VRMS | `POST /vrms/integrations/bms/expedite-requests` | `repair.expedite.write` | both |
| 12 | VRMS → BMS | `POST /bms/integrations/vrms/expedite-answers` | `repair.update.write` | both |
| 13 | BMS → VRMS | `GET /vrms/integrations/bms/vehicles/:vmmsVehicleId/active-repair` | `repair.status.read` | both |
| 14 | VRMS → VMMMS | `POST /vmms/integrations/vrms/retirement-requests` | `vehicle.retire.write` | VRMS sender yes, VMMMS no |
| 15 | VRMS → VMMMS | `POST /vmms/integrations/vrms/repeat-repairs` | `repair.repeat.write` | VRMS sender yes, VMMMS no |
| 16 | VMMMS → VRMS | `POST /vrms/integrations/vmms/retirement-decisions` | `retirement.decision.write` | VRMS yes, VMMMS sender no |
| 17 | VRMS → VMMMS | `POST /vmms/integrations/vrms/vehicle-register-requests` | `vehicle.register.write` | both |
| 18 | VRMS → VMMMS | `GET /vmms/integrations/vrms/repair-referrals/:referralId/photos/:photoId` | `repair.referral-photo.read` | VRMS reader yes, VMMMS no |
| 19 | VRMS → BMS | `GET /bms/integrations/vrms/vehicles/:vmmsVehicleId/last-trip` | `schedule.read` | asked (VRMS spec 0052; route 18 is that spec's VMMMS photo route), neither |

## Flows 1 and 2: VMMMS and VRMS

A Chief Mechanic's "For Repair" sends a referral (route 1). A VRMS Admin opens a ticket from it, adds it to the truck's open ticket, or rejects it (route 3). Every ticket change then goes to VMMMS (route 2), and VMMMS sets the truck's status and tells BMS.

### Route 1: referral (VMMMS sends, as built)

Header `Idempotency-Key: <referralId>`.

```ts
{
  referralId: string;            // uuid, the duplicate key
  vmmsVehicleId: string;
  vehiclePlate: string;
  maintenanceScheduleId: string;
  workOrderNumber: string;       // WO-…
  odometerReading: number;       // whole number, 0 or more
  findings: { checklistItemId: string; label: string; note: string | null }[]; // failed items, 1 to 100
  chiefMechanicRemarks: string | null;
}
```

| VRMS answers | When |
|---|---|
| 202 `{ referralId, status: 'WAITING', duplicate: false }` | stored |
| 202 `{ …, duplicate: true }` | the same referral again |
| 409 `REFERRAL_ID_REUSED` | the same id with a different body |
| 422 `VEHICLE_NOT_FOUND` | VMMMS itself doesn't have the truck |
| 400 `IDEMPOTENCY_KEY_MISMATCH` | `Idempotency-Key` not equal to `referralId` |
| 400 | a bad id, odometer or findings count |
| 503 `VMMS_UNAVAILABLE` | VRMS doesn't know the truck yet and couldn't read it from you within 3 s; retry |

Long text is cut, never refused: the plate at 20 characters, the work order number at 40, a finding's label at 200 and note at 2,000, the remarks at 4,000.

### Route 1: details and photos (VMMMS sends, optional)

Every field here may be left out, and a referral without them works as before. The whole body counts for the duplicate check, so a resend must carry the same values.

```ts
{
  // on each finding
  mechanicNote?: string | null;      // 2,000: the execution note
  expectedResult?: string | null;    // 500
  measurement?: { label: string; unit: string; value: number; min: number | null; max: number | null } | null; // label 100, unit 30
  partsUsed?: string | null;         // 200
  quantity?: string | null;          // 20

  // beside findings
  photos?: { photoId: string; checklistItemId: string; fileName: string }[]; // both ids are uuids; fileName 255
  inspection?: {                     // not with source FUEL_ANOMALY
    scheduleTitle: string;           // 100
    checklistType: string | null;    // 100
    checklistVersion: number | null; // whole number
    priority: 'HIGH' | 'MEDIUM' | 'LOW' | null;
    mechanicName: string | null;     // 100
    chiefMechanicName: string | null; // 100
    outsourcedProvider: string | null; // 150, null when in house
    garageId: string | null;         // your garage id, uuid
    inspectedAt: string | null;      // the For Repair decision, ISO 8601 UTC
    mechanicRemarks: string | null;  // 4,000
  };
  fuel?: {                           // only with source FUEL_ANOMALY
    entryDate: string;               // YYYY-MM-DD
    liters: number;
    stationName: string;             // 100
    efficiencyKmPerL: number;
    rollingAverageKmPerL: number;
    thresholdPercent: number | null;
    filledBy: string | null;         // 100
  };
}
```

- **Read leniently.** Text is trimmed and cut at the length above. A value of the wrong type becomes null, and a measurement with no number in `value` is dropped. A key VRMS doesn't know inside `measurement`, `inspection` or `fuel` is ignored.
- **Still refused (400):** a `photoId` or `checklistItemId` in `photos` that is not a uuid, and a top level or finding field VRMS doesn't know.
- **Photos:** `photoId` is your attachment id. VRMS keeps the first 20 in your order. It leaves out a repeated `photoId` and a photo whose `checklistItemId` is not one of the findings.
- A fuel anomaly referral carries no `photos` and no `inspection`; VRMS ignores them.
- No costs and no driver.

### Route 18: referral photo (VMMMS serves)

`GET /vmms/integrations/vrms/repair-referrals/:referralId/photos/:photoId`, `@ServiceRoute('repair.referral-photo.read', 'vrms')`, `Cache-Control: no-store`. Asked on 2026-12-16 (VRMS spec [0052](../specs/vrms/0052-referral-photos/index.md), AC-33).

VRMS calls it once per photo, right after the referral arrives, and keeps its own copy.

| VMMMS answers | When | What VRMS does |
|---|---|---|
| 200, the file bytes with their `Content-Type` | that referral listed this photo | rebuilds and keeps it (JPEG, PNG or HEIC, up to VRMS's upload limit; anything else is skipped) |
| 404 or 410 | not listed by that referral, or the file is gone | skips it as "Removed in VMMMS" |
| 401, 403, 408, 429, 5xx, or no answer in 30 s | | tries again with [the retry rule](#the-retry-rule), for 24 hours |
| any other 4xx | | stops and shows the Admin a Retry |

Read the file from what the referral stored: the work order no longer lists it after For Repair.

### Route 2: repair events (VRMS sends, VMMMS receives, as built)

```ts
{
  eventId: string;
  repairTicketId: string;           // never changes for a ticket
  repairTicketNumber: string;       // REP-YYYYMMDD-XXXX
  eventVersion: number;             // 1, 2, 3 … per ticket, no gaps
  eventType: 'OPENED' | 'LINKS_UPDATED' | 'STATUS_UPDATED' | 'COMPLETED' | 'CANCELLED';
  repairStatus: 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'ON_HOLD' | 'OUTSOURCED' | 'FOR_VERIFICATION' | 'CLOSED' | 'CANCELLED';
  vmmsVehicleId: string;
  maintenanceScheduleIds: string[]; // all linked so far, only grows
  acceptedReferralIds: string[];    // all accepted so far, only grows
  outsideShopName?: string;         // only with OUTSOURCED, the shop the Admin picked from your list (route 8)
  occurredAt: string;
}
```

| VRMS ticket event | `eventType` | `repairStatus` |
|---|---|---|
| created | `OPENED` | `OPEN` (created as Assigned: `STATUS_UPDATED` `ASSIGNED` right after) |
| referral added, new schedule | `LINKS_UPDATED` | current |
| referral added, schedule already linked | `STATUS_UPDATED` | current |
| any move to an open status | `STATUS_UPDATED` | the new one |
| VRMS's Pending approval | `STATUS_UPDATED` | `OUTSOURCED`, same shop |
| verified and closed | `COMPLETED` | `CLOSED` |
| cancelled | `CANCELLED` | `CANCELLED` |
| reopened by an Admin (after `COMPLETED` or `CANCELLED`) | `STATUS_UPDATED` | the new open status |
| closed again after a reopen | `COMPLETED` | `CLOSED` |

Every VRMS ticket is sent, not only referral ones. A ticket a person opened has empty id lists.

**A reopen** (VRMS spec [0033](../specs/vrms/0033-admin-status-override/index.md)): a VRMS Admin can put a closed or cancelled ticket back into an open status to fix a mistake. It is the same ticket (same id, number, issues and history), so the event is a plain `STATUS_UPDATED` with the next `eventVersion`; versions never restart or skip. Treat an open status after `COMPLETED` or `CANCELLED` as a reopen: your record of the repair is open again and the truck is Under Repair. The ticket may then close (`COMPLETED`) or cancel (`CANCELLED`) again, and any number of times. An Admin can also close or cancel a ticket from any status the same way; those send the usual `COMPLETED` or `CANCELLED`.

### Route 3: referral rejected (VRMS sends)

`{ eventId, referralId, eventType: 'REJECTED', reason /* 5 to 500 */, occurredAt }`

### Routes 4 and 5: VMMMS reads

- **Route 4** answers `{ repairTicketId, repairTicketNumber, status, outsideShopName }`, with the status as in route 2 and the shop only while `OUTSOURCED` (else null). An unknown id answers 404 `REPAIR_NOT_FOUND`.
- **Route 5**, `?limit=1..100` (default 50) `&cursor=<opaque>`, answers `{ items, nextCursor }`, newest first: closed tickets plus the open one, never cancelled ones. A truck VRMS has no tickets for answers no items, not 404. A cursor VRMS didn't make answers 400 `INVALID_CURSOR`; `nextCursor` is null on the last page.
- **After a reopen** (route 2), both read the ticket as it is now: route 4 answers the open status, and route 5 lists it as the open one with `closedAt` null (a cancelled ticket reopened shows up again). A later close sets `closedAt` fresh.

```ts
{
  repairTicketId: string; repairTicketNumber: string;
  openedAt: string; closedAt: string | null; status: string;
  issues: string[];               // "Brakes: grinding front left"
  partsUsed: string[];            // "Brake pad set x2", never a price
  repairPersonnel: string[];      // mechanic names
  provider: string | null;        // the outside shop
  totalRepairCost: string | null; // decimal string
}
```

### Routes 6 to 8: VRMS's fleet copy

- **Route 6:** the same body you send BMS, `{ eventId, entityType: 'VEHICLE' | 'GARAGE', entityId, changeType, occurredAt }`. VRMS answers 202 `{ accepted: true }` at once, then reads the record fresh (route 7). It never uses the message's other fields.
- **Hourly:** VRMS reads the full lists to catch anything missed (`fleet.reconcileMinutes`, a VRMS setting). It skips a run when your list comes back empty or would archive more than 20% of the trucks, and reports it instead.
- **Route 8:** feeds the outside shop picker when an Admin outsources a ticket. VRMS keeps the last good list for 24 hours. Until you serve it, a 404 there makes VRMS show four stand in shops.

## Flows 4 to 7: VMMMS and VRMS

**Flow 7, odometer.**
- **On `OPENED`:** route 2 adds `serviceOdometerReading` (int), the reading when the repair starts. VRMS starts it from your last reading and refuses a lower one.
- **On `COMPLETED`:** it carries the closing reading, which VRMS asks for at verification.

**Flow 6, fuel anomaly.** Route 1 takes two more fields:

```ts
{
  source?: 'INSPECTION' | 'FUEL_ANOMALY'; // default INSPECTION
  fuelTransactionId?: string;             // uuid, required with FUEL_ANOMALY
  maintenanceScheduleId?: string;         // required with INSPECTION, left out with FUEL_ANOMALY
}
```

The anomaly goes in `findings` (one item, the anomaly as `label`, the details as `note`). You hear back as for any referral: route 2 lists it in `acceptedReferralIds`, with no schedule id, or route 3 rejects it.

**Flow 5, repeat repair (route 15).** When a ticket closes and an issue category has hit the set count on that truck within the set window (VRMS settings, default 3 within 90 days), VRMS sends this once per category per window:

```ts
{ eventId: string; vmmsVehicleId: string; category: string; repairTicketNumbers: string[]; windowDays: number; count: number; occurredAt: string }
```

**Flow 4, retire a truck (routes 14 and 16).** A VRMS Chief Mechanic or Admin (whoever verifies the repair) closes a ticket "Beyond repair" with a reason and, optionally, what fixing the truck would cost (`estimatedRepairCost`, in pesos, so you can weigh it against retiring the truck).
- **The request:** VRMS sends route 14 instead of `COMPLETED`, so the truck stays Under Repair.

```ts
// route 14, VRMS → VMMMS
{ eventId: string; requestId: string; vmmsVehicleId: string; repairTicketId: string; repairTicketNumber: string; reason: string; estimatedRepairCost?: number /* pesos, when given */; occurredAt: string }
// route 16, VMMMS → VRMS
{ eventId: string; requestId: string; decision: 'APPROVED' | 'DECLINED'; reason?: string /* required when declined */; occurredAt: string }
```

- **Approved:** you deactivate the truck and close your record of that repair. VRMS sends nothing more for it.
- **Declined:** VRMS opens a new ticket on the truck, linked to the old one, and sends its `OPENED` first, then `COMPLETED` for the old one. That way the truck never shows without an open repair.
- **Route 16 answers:** 202 `{ requestId, status, newRepairTicketNumber, duplicate }`, with the usual duplicate rule on `eventId` (a resend answers the stored answer; the same `eventId` with a changed body is 409 `EVENT_ID_REUSED`). An unknown `requestId` is 404 `RETIREMENT_REQUEST_NOT_FOUND` (don't retry); a second decision on one request is 409 `RETIREMENT_ALREADY_DECIDED`.
- **While VMMMS decides,** VRMS refuses a new ticket and a reopen on that truck (409 `RETIREMENT_PENDING`), so the truck never gets a second repair you haven't heard of.

### Register request (route 17)

When a VRMS user can't find a truck in the new ticket form, they ask you to add it. VRMS sends one request per plate while it waits (a second is refused in VRMS with 409 `REGISTER_REQUEST_PENDING`):

```ts
// route 17, VRMS → VMMMS
{ eventId: string; requestId: string; plateNumber: string; model: string; vmmsGarageId?: string; note?: string; requestedByName: string; occurredAt: string }
```

Nothing comes back on a route: once you add the truck, your fleet change (route 6) or VRMS's hourly sync brings it in, and VRMS marks the request Ready when the plate matches.

## Flow 3: BMS and VRMS (BMS Flow C)

VRMS sends BMS an update on every ticket change (route 10). BMS can read the current repair (route 13) and ask to hurry for a Job Order (route 11), and VRMS answers on route 12. VRMS shows the truck's upcoming trips from route 9. Truck availability still comes from VMMMS only.

### Route 9: upcoming trips (BMS serves)

`GET …/schedule?days=14` (accept 1 to 31; VRMS always asks for 14):

```ts
{ items: {
  bookingNumber: string;           // BN-…
  jobOrderNumber: string | null;   // JO-…
  serviceDate: string;             // YYYY-MM-DD
  dispatchTime: string | null;     // HH:MM
  status: string;
}[] }
```

The items are `DispatchAssignment` rows for that `vehicleId` in `PENDING` or `CONFIRMED`, from today (Asia/Manila), ordered by date and time. They hold no client name, address or rate. Subcon rows have no `vehicleId`, so they never appear. VRMS waits 3 s at most.

### Route 10: repair update (VRMS sends, BMS receives)

```ts
{
  eventId: string;
  eventVersion: number;            // per ticket; keep the highest, ignore lower
  vmmsVehicleId: string; vehiclePlate: string;
  repairTicketId: string; repairTicketNumber: string;
  repairStatus: string; repairStatusLabel: string;  // VRMS's own status (all nine, not route 2's mapping) and its label, "On hold"
  reason: string;                  // issue categories, "Brakes, Electrical", or "Not yet diagnosed"
  expectedReturnAt: string | null; // null when unknown and once closed or cancelled
  changeReason: string;            // "Repair opened", "Status changed to On hold", "Expedite JO-…", "Issues added from VMMMS WO-…",
                                   // "Repair finished", "Repair cancelled", "Resent after a failed delivery"
  occurredAt: string;
}
```

It's sent on open, every status change, every expected date change, a referral that adds issues, close and cancel. When a VRMS Admin dismisses a failed update, VRMS sends a fresh one with the ticket's current state. It holds no costs, notes or people.

### Route 11: expedite request (BMS sends, VRMS serves)

Header `Idempotency-Key: <requestId>`.

`{ requestId, vmmsVehicleId, jobOrderNumber /* 1 to 40 */, reason /* 5 to 1000, trimmed */, neededBy? /* YYYY-MM-DD, a real date */ }`

| VRMS answers | When |
|---|---|
| 202 `{ requestId, status: 'WAITING', repairTicketNumber, duplicate: false }` | stored on the truck's open ticket |
| 202 `{ …, duplicate: true }` | the same request again; `status` is where it stands now (`WAITING`, `ACCEPTED` or `DECLINED`) |
| 404 `NO_OPEN_REPAIR` | no open repair; don't retry |
| 409 `REQUEST_ID_REUSED` | the same id with a different body |
| 400 `IDEMPOTENCY_KEY_MISMATCH` | `Idempotency-Key` not equal to `requestId` |
| 400 | a bad id, length or date |

### Route 12: expedite answer (VRMS sends, BMS receives)

```ts
{
  eventId: string; requestId: string; repairTicketNumber: string;
  decision: 'ACCEPTED' | 'DECLINED';
  reason: string | null;           // why declined, or "Repair finished" / "Repair cancelled"
  priority: string | null;         // new priority when accepted
  expectedReturnAt: string | null; // new date when accepted with one
  occurredAt: string;
}
```

An accepted answer with a new date is followed by a route 10 update with that date.

### Route 13: active repair (VRMS serves)

`{ repair: null }` when there's no open repair (or VRMS doesn't know the truck), otherwise:

```ts
{ repair: {
  repairTicketId: string; repairTicketNumber: string;
  repairStatus: string; repairStatusLabel: string;
  reason: string;
  issuesResolved: number; issuesTotal: number;
  expectedReturnAt: string | null;
  openedAt: string;
} }
```

### Route 19: last finished trip (BMS serves, asked)

Asked on 2026-12-16 (VRMS spec [0052](../specs/vrms/0052-referral-photos/index.md), AC-37 to AC-46). `GET …/last-trip?before=<ISO 8601 UTC>` (`before` optional, default now), `@ServiceRoute('schedule.read', 'vrms')`, `Cache-Control: no-store`:

```ts
{ trip: {
  bookingNumber: string;          // BN-…
  driverName: string;             // full name from Auth (Driver.userId)
  licenseNumber: string | null;   // Driver.licenseNumber
  endedAt: string;                // ISO 8601 UTC: WorkOutcome.submittedAt
} | null }                        // no finished trip at or before `before`, or an unknown truck
```

The trip is the newest `CONFIRMED` `DispatchAssignment` for that `vehicleId` whose booking's `WorkOutcome.submittedAt` (the driver's post service submission, the same time sent to VMMMS as `completedAt`) is set and at or before `before`. The driver is `PreTripStart.driverId` when the driver started that trip in the app, else the assignment's `driverId`. Not the regular driver (`VehicleDispatchProfile.driverId`), and no client, address or rate. If the completion time is hard to reach from dispatch, the newest `PreTripStart.startedAt` may stand in as `endedAt`; say which. VRMS waits 3 s at most and, on any failure (404 included), uses the driver of the truck's last VRMS ticket.
