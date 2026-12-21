# BMS with VRMS (repairs and Job Orders)

How BMS works with the repair system. VRMS runs repairs and knows when a truck should be back. BMS plans bookings and Job Orders around that. One flow: **C**, repair dates and Job Orders (BMS <> VRMS). Your checklist is first. The routes are in the [reference](#reference) below.

Flow C is the BMS side of [repair-integration.md](repair-integration.md) flow 3. Routes C1 to C5 here are its routes 9 to 13, and that file has their exact payloads. The two files must match.

The rules every call follows (tokens, duplicates, the retry rule) are in [repair-integration.md](repair-integration.md#how-every-call-works). Trucks and maintenance with VMMMS are in [bms-vmms-integration.md](bms-vmms-integration.md).

## BMS checklist

BMS's side of routes C1 to C5 is built (BMS spec [0057](../specs/bms/0057-vrms-repair-integration-backend/index.md)). VRMS's side is built too. Left: the joint test of both sides together, and route C6, asked on 2026-12-16.

- [x] **Route your gateway:** add `/bms/integrations/vrms/*` to `bms-gateway/src/routes.ts`.
- [x] **Serve the truck's upcoming trips** (route C1, [repair route 9](repair-integration.md#route-9-upcoming-trips-bms-serves)) behind `schedule.read` for client `vrms`. It's the same answer as VMMMS's route B1.
- [x] **Receive repair updates** (route C2, [repair route 10](repair-integration.md#route-10-repair-update-vrms-sends-bms-receives)): write `VehicleDispatchProfile.statusReason`, `expectedBackAt` and `statusRemarks`, flag bookings before `expectedReturnAt` "Affected by repair REP-…", and notify Operations and Customer Support.
- [x] **Send expedite requests** (route C3, [repair route 11](repair-integration.md#route-11-expedite-request-bms-sends-vrms-serves)), one per affected Job Order, with the [retry rule](repair-integration.md#the-retry-rule) and a BMS Admin retry button.
- [x] **Receive expedite answers** (route C4, [repair route 12](repair-integration.md#route-12-expedite-answer-vrms-sends-bms-receives)) and show them to Operations.
- [x] **Show the active repair** (route C5, [repair route 13](repair-integration.md#route-13-active-repair-vrms-serves)) on the booking and truck pages: status, issues done of total, expected return.
- [ ] **Test flow C** with VRMS once both sides are in ([When you can test](#when-you-can-test)).
- [ ] **Asked 2026-12-16: serve the truck's last finished trip** (route C6, [repair route 19](repair-integration.md#route-19-last-finished-trip-bms-serves)) behind `schedule.read` for client `vrms`, beside C1 (no new grant). VRMS prefills a new repair ticket's driver from it and falls back to its own until you answer.

## VRMS checklist

All in [repair-integration.md](repair-integration.md#vrms-checklist-ours-so-you-know-when-to-test), flow 3. VRMS's side of routes C1 to C5 is built; its side of C6 ships first and falls back until yours is in.

## When you can test

Once BMS has routes C1, C2 and C4 and its C3 sender (the grants are already applied; local stacks with shared, VRMS, VMMMS and BMS up and migrated):

1. Open a repair ticket in VRMS on a truck with a confirmed Job Order. VRMS shows the trip, and BMS flags the booking "Affected by repair REP-…".
2. Send an expedite request from BMS. Accept it in VRMS with a new date: BMS gets the answer and the new date, and clears the flag on trips that are now safe.
3. Close the ticket. Once VMMMS sets the truck Available (BMS route A2), BMS clears any flags left.

---

# Reference

## Who owns what

| System | Owns | Never does |
|---|---|---|
| VRMS | repair tickets, issues, parts, costs, expected return dates | writes truck status |
| BMS | bookings, dispatch, Job Orders, crew | edits trucks or truck status, sees repair costs and notes |

BMS shares only schedule details with VRMS: booking and JO numbers, dates, times and status. Client names, addresses and rates stay in BMS.

### Flag for affected work

BMS keeps one flag per booking with its cause, shared with the truck and maintenance flags ([bms-vmms-integration.md](bms-vmms-integration.md#flags-for-affected-work)), so Operations has one list to work through:

| Cause | Label | Clears when |
|---|---|---|
| Repair expected after that date (C) | "Affected by repair REP-…" | reassigned, rescheduled, or the expected date moves before it |

### Auth grants

| Client | Audience | Scopes | For | Granted in welinc-auth today |
|---|---|---|---|---|
| `vrms` | `BMS` | `schedule.read`, `repair.update.write` | routes C1, C2, C4 (and C6, asked) | yes (since 2026-11-27) |
| `bms` | `VRMS` | `repair.status.read`, `repair.expedite.write` | routes C3, C5 | yes (since 2026-11-27) |

"Today" means `welinc-auth/prisma/seeds/clients.seed.ts`, applied locally and on staging on 2026-11-27. Nothing is missing for flow C.

## Routes

| # | Caller → served by | Route | Scope | Built |
|---|---|---|---|---|
| C1 | VRMS → BMS | `GET /bms/integrations/vrms/vehicles/:vmmsVehicleId/schedule` (repair route 9) | `schedule.read` | VRMS yes, BMS yes |
| C2 | VRMS → BMS | `POST /bms/integrations/vrms/repair-updates` (repair route 10) | `repair.update.write` | VRMS yes, BMS yes |
| C3 | BMS → VRMS | `POST /vrms/integrations/bms/expedite-requests` (repair route 11) | `repair.expedite.write` | VRMS yes, BMS yes |
| C4 | VRMS → BMS | `POST /bms/integrations/vrms/expedite-answers` (repair route 12) | `repair.update.write` | VRMS yes, BMS yes |
| C5 | BMS → VRMS | `GET /vrms/integrations/bms/vehicles/:vmmsVehicleId/active-repair` (repair route 13) | `repair.status.read` | VRMS yes, BMS yes |
| C6 | VRMS → BMS | `GET /bms/integrations/vrms/vehicles/:vmmsVehicleId/last-trip` (repair route 19) | `schedule.read` | asked 2026-12-16, neither |

## Flow C: repairs and Job Orders (BMS <> VRMS)

1. **VRMS reads the truck's upcoming trips** (C1) when a ticket opens, to set its priority, and the truck's last finished trip (C6, asked) to prefill the ticket's driver.
2. **VRMS tells BMS when the truck should be back** (C2): ticket number, reason, status, expected return date.
3. **BMS flags affected work:** fills in the truck's repair reason and expected date (`VehicleDispatchProfile.statusReason`, `expectedBackAt`, `statusRemarks`), flags bookings and Job Orders before that date "Affected by repair REP-…", and notifies Operations and Customer Support. Operations reassigns an Available truck ([Flow A step 5](bms-vmms-integration.md#flow-a-fleet-list-and-availability-vmmms--bms)) or reschedules; the flag clears once handled.
4. **BMS asks for a faster repair** (C3): one request per Job Order, with a reason, under the retry rule with a BMS Admin retry button.
5. **VRMS answers** (C4): accepted (new priority, maybe a new date) or declined with a reason.
6. **The expected date changes** (C2 again): BMS flags newly affected work and clears work that is now safe.
7. **BMS follows the repair** (C5) on booking and truck pages: status, issues done of total, expected return.
8. **The repair ends:** VMMMS sets the truck's status and tells BMS through route A2. Once it's Available, BMS clears any flags left.
9. **A finished repair can reopen** (VRMS spec [0033](../specs/vrms/0033-admin-status-override/index.md)): a VRMS Admin can put a closed or cancelled ticket back into an open status to fix a mistake. It is the same ticket, so C2 sends an update with the next `eventVersion`, the open status and a `changeReason` like "Status changed to In progress". Treat it like any open repair: fill the truck's repair reason and flag affected work again. BMS's receiver takes it as a normal update with the next `eventVersion`; it was tested with a real VRMS Admin reopen on 2026-12-07, and a reopen sends the office a fresh notice ([spec 0068](../specs/bms/0068-vrms-reopened-ticket-notices/index.md)).

VRMS never writes truck status, and BMS never sees repair costs or notes: only the ticket number, reason, status and dates.
