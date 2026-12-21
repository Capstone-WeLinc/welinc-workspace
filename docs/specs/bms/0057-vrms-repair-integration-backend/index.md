# VRMS repair integration in BMS

Status: pushed, not yet in a pull request. Branches: `BMS/vrms-repair-integration` in `welinc-backend-bms` and `welinc-web-bms` (into `development`); `docs/bms-vrms-repair-integration` in the workspace repo (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms` (dispatch service, one new migration) and `docker-compose.bms.yml`, and `welinc-web-bms`. `welinc-mobile-bms` is not changed. The contract is routes 9 to 13 in [repair-integration.md](../../../integration/repair-integration.md).

## Problem

VRMS runs truck repairs and already sends and reads routes 9, 10 and 12, and serves 11 and 13. BMS had none of it: the gateway let VRMS through (spec bms/0028), but nothing answered.

## What it does

**Routes VRMS calls** (`/bms/integrations/vrms/*`, service token from client `vrms` only):

| Route | Scope | What BMS does |
|---|---|---|
| 9 `GET vehicles/:id/schedule?days=1..31` | `schedule.read` | The truck's `PENDING` and `CONFIRMED` trips from today (Manila). No client, address or rate |
| 10 `POST repair-updates` | `repair.update.write` | Keeps the ticket's newest state (only a higher `eventVersion` replaces it), fills the truck's `statusReason`, `expectedBackAt` and `statusRemarks`, and notifies Operations and Customer Support once per ticket and booking |
| 12 `POST expedite-answers` | `repair.update.write` | Stores the answer on the request and notifies Operations. An unknown `requestId` is 404 `EXPEDITE_REQUEST_NOT_FOUND` |

The same `eventId` again answers `duplicate: true`; with a different body it answers 409 `EVENT_ID_REUSED`.

**For the office web app** (signed in people, under `/bms/dispatch/repairs`):

| Route | Roles | What it gives |
|---|---|---|
| `GET affected` | Admin, Operations, Customer Support | Trips affected by an open repair, labelled "Affected by repair REP-…" |
| `GET vehicles/:id/active` | Admin, Operations, Customer Support | VRMS's active repair (route 13), or 503 `REPAIR_UNAVAILABLE` |
| `GET expedites` | Admin, Operations | The last 200 expedite requests with their answers |
| `POST expedites` `{ jobOrderNumber, reason, neededBy? }` | Admin, Operations | Sends route 11 for one Job Order |
| `POST expedites/:requestId/retry` | Admin | Retries a failed request, with a fresh 24 hours |

**Sending (route 11).** A request is saved before it is sent. Retries follow the doc's retry rule (30 s doubling to 1 hour, 24 hours in all; other 4xx fail at once), checked every 10 s. A later request for the same repair ticket waits while an earlier one is unsent or failed.

**Which trips are affected.** Trips from today up to and including the Manila date of `expectedReturnAt`. With no date, the next 7 days including today.

## Screens

- **Flag.** "Affected by repair REP-…" on Scheduling (Admin, Operations), Operations Job Order, and the Booking pages of Admin and Customer Support. Refreshed every 30 s.
- **Repair dialog** (opens from the flag): status, issues done of total, expected back and reason. Admin and Operations also see the truck's expedite requests and VRMS's answers.
- **Expedite form** in that dialog, for Admin and Operations, when the trip has a Job Order and VRMS has an open repair. It also shows while VRMS can't be reached, so the request is queued.
- **Retry** on a failed request, Admin only.
- **Vehicle details** (Vehicle & Team Availability) has a Repair section with the same content, without the form.

## Not in this change

- Testing flow 3 together with the VRMS group.
- Truck status. It still comes from VMMMS only.

## Database

Migration `20261205120000_vrms_repair_integration` adds `vrms_event_receipts`, `vrms_repairs` and `vrms_expedite_requests`.

## Testing

- `bms-dispatch-service/src/integrations/vrms/vrms.spec.ts`: message shapes, who may call, the affected window, the retry rule and the send order.
- Live checks on the local stack: [verify.md](verify.md).

## Deploy notes

- Run the dispatch migration before the new code takes traffic.
- Dispatch needs `SUITE_GATEWAY_INTERNAL_URL`. Staging already gives it to every group backend (`infra/env.bicep`); `docker-compose.bms.yml` now sets it locally. Without it dispatch still starts, but can't reach VRMS.
- The auth grants for `vrms` on `BMS` and `bms` on `VRMS` are already in welinc-auth's seed.
