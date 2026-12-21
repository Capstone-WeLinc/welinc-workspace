# BMS receives VMMMS's truck status and fleet change messages

Status: pushed, not yet in a pull request. Backend branch: `BMS/vmms-fleet-integration` in `welinc-backend-bms` (into `development`), shared with [spec 0026](../0026-fleet-page-filters-and-offline-list/index.md); workspace branch: `docs/bms-vmms-fleet-integration` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches only `welinc-backend-bms`: the BMS gateway's routes and the dispatch service. One new dispatch migration. `welinc-web-bms` and `welinc-mobile-bms` are not changed. The contract is routes A2 and A3 in [bms-vmms-integration.md](../../../integration/bms-vmms-integration.md).

## Problem

VMMMS already sends BMS a message every time a truck's status changes (route A2) and every time a truck or garage is added, changed, moved, deactivated or deleted (route A3). welinc-auth already lets VMMMS do it. But BMS had nowhere to receive them:

- The BMS gateway only knew the `welinc` and `wix` integrations, so VMMMS got 404 and kept retrying.
- The gateway checks for a person's login on every private route, so a service token from VMMMS would have been refused anyway.
- BMS's copy of `@ServiceRoute` checked the scope but not which system was calling, which the contract asks for.

## What it does

**1. Gateway.** `/bms/integrations/vmms/<route>` goes to the dispatch service. The gateway's person check is skipped there, because the caller is a service, not a person. Dispatch checks the token instead. `/bms/integrations/vmms` alone, other integrations like `vrms`, and look-alikes like `vmmsx` still answer 404.

**2. Only VMMMS may call.** Dispatch's `@ServiceRoute` takes an optional client, like VMMMS's copy: `@ServiceRoute('fleet.availability.write', 'vmms')`. On these routes:

| Caller | Answer |
|---|---|
| A service token from `vmms` with the route's scope | let in |
| A service token from another system (for example `vrms`) | 403 `FORBIDDEN` |
| A service token without the route's scope | 403 `FORBIDDEN` |
| A person's token | 403 `WRONG_TOKEN_USE` |
| No token, an expired one, or one for another system | 401 |

**3. Route A2, truck status:** `POST /bms/integrations/vmms/vehicle-availability`.

- The body must be exactly what VMMMS sends: `eventId` (uuid), `eventVersion` (whole number, 1 or more), `vmmsVehicleId` (uuid), `vehiclePlate`, `status` (`AVAILABLE`, `UNDER_REPAIR` or `UNDER_MAINTENANCE`) and `occurredAt` (ISO time). Anything else answers 400.
- BMS keeps the latest status for each truck in a new `vmms_vehicle_statuses` table. Only a **higher** `eventVersion` replaces it, in one SQL statement, so a late, older message can't undo a newer one. A truck BMS doesn't know yet is stored too.
- The truck list cache is dropped, so the next page load reads VMMMS fresh instead of waiting up to 30 s.
- Answer: 202 `{ eventId, duplicate: false }`, also when the message was older and changed nothing.

**4. Route A3, fleet change:** `POST /bms/integrations/vmms/fleet-changes`.

- The body: `eventId`, `entityType` (`VEHICLE` or `GARAGE`), `entityId`, `changeType` and `occurredAt`. Any `changeType` up to 60 characters is accepted, so a new VMMMS change type is never refused for good.
- BMS keeps no copy of VMMMS's trucks or garages, so "read the record fresh" means dropping the cached truck and garage lists. The next read comes straight from VMMMS.
- Answer: 202 `{ eventId, duplicate: false }`.

**5. The same message twice.** Every message is kept once by its `eventId` in a new `vmms_event_receipts` table, with which route it came on and a hash of its fields.

| VMMMS sends | BMS answers |
|---|---|
| a new `eventId` | 202 `{ eventId, duplicate: false }` |
| the same message again (a retry) | 202 `{ eventId, duplicate: true }`, and nothing changes |
| the same `eventId` with a different body, or on the other route | 409 `EVENT_ID_REUSED` |

Two copies arriving at the same moment are handled too: one keeps the receipt, the other answers `duplicate: true`.

Every answer carries `Cache-Control: no-store`.

## Found while testing: VMMMS's A2 sender

VMMMS's truck status sender fails every run before it sends anything (`bms-availability.service.ts:149`: `$queryRaw` on `pg_advisory_xact_lock`, which returns `void`). BMS's receiver was checked live another way ([verify.md](verify.md)). The fix is VMMMS's, and it's listed in the VMMMS checklist of [bms-vmms-integration.md](../../../integration/bms-vmms-integration.md).

## Not in this change

- **Flagging Job Orders "Needs update"** and notifying Operations when a truck turns unavailable or is deactivated. That's the next checklist item, and it will read `vmms_vehicle_statuses`.
- **The availability page using the stored status.** The page still reads VMMMS (now fresh after every message). Showing changes without a reload is a later item.
- Flow B (maintenance) and Flow C (repairs).

## Database

Migration `20261129120000_vmms_fleet_receivers` in `bms-dispatch-service` adds two tables and changes nothing else:

| Table | Holds |
|---|---|
| `vmms_event_receipts` | `event_id` (key), `route`, `body_hash`, `received_at` |
| `vmms_vehicle_statuses` | `vehicle_id` (key, VMMMS's id, no foreign key), `plate_number`, `status`, `event_version`, `occurred_at`, `updated_at` |

## Testing

- `bms-dispatch-service/src/integrations/vmms/vmms-events.spec.ts`: body checks, the version rule, duplicates, 409s, two copies at once, cache dropping, and each route's real guard against signed tokens from `vmms`, `vrms`, the wrong scope and a person.
- `bms-dispatch-service/src/auth/verify/guards.spec.ts`: the new client option.
- `bms-gateway/src/routes.spec.ts`: the new route and the paths that must stay 404.

## Deploy notes

- Run the dispatch migration (`prisma migrate deploy`) before the new code takes traffic.
- No new settings or secrets. VMMMS's grants (`fleet.availability.write`, `fleet.change.write` for client `vmms` on audience `BMS`) are already in welinc-auth.
- VMMMS's messages that failed with 404 so far are still waiting in its outbox, and arrive within about a minute of BMS starting.
- Each dispatch replica drops only its own cache. With more than one replica, the others catch up within 30 s.
