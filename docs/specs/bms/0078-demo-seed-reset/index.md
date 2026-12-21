# 0078: A reset mode for the BMS demo seed, and demo data for the newer features

**Status:** merged. Backend branch `BMS/demo-seed-reset`; spec and scripts branch `docs/bms-demo-seed-reset`.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms` (booking, dispatch, completion) and two shared files here: `scripts/seed-demo.sh` and `infra/env.bicep`. Builds on specs 0030 and 0045.

## 1. Two ways to seed

| Command (per service) | What it does | Used by |
|---|---|---|
| `npm run seed` | Adds what is missing; keeps everything else, edits included | Local, and a staging job started by hand |
| `npm run seed:reset` | Empties the service's data, then runs `npm run seed` | `seed-demo.sh staging --confirm` |

Reset empties every table except these, and restarts the number sequences:

| Service | Kept |
|---|---|
| booking | migrations and the four price lists |
| dispatch | migrations, and the drivers and helpers listed in `people.json` (their edits cleared; anyone else is removed) |
| completion | migrations |

The seed ledger and stored plan are emptied too, so the demo is planned again from today and the current VMMMS fleet. Reset refuses to run on production, as the seed does.

## 2. Staging

- `seed-demo.sh staging` runs `seed:reset` for booking, dispatch and completion, then sets each job back to `npm run seed`, so a start by hand never wipes.
- `infra/env.bicep` gives the BMS seed jobs the suite gateway address, which dispatch's seed uses to read VRMS.
- Before the first reset run: deploy the backend to `development` (the jobs run the deployed seed image), and apply the Bicep change.

## 3. New demo data

Tied to the seeded bookings, trucks and crew, and added by both commands.

| Feature | What is seeded |
|---|---|
| Duplicate bookings | One future pair flagged, one future pair already dismissed |
| Notifications | About a month across Admin, Customer Support and Operations; older ones read; one category muted |
| Pre-trip | Inspections and starts on about 1 in 8 past trips; some failed then cleared; on today's trips, one open hold and one pass |
| Maintenance holds | Confirmed, pending, rejected, expired, cancelled, released and replaced, on days the truck has no trip |
| Crew leave | Requested, approved, rejected, withdrawn and emergency, over the year, on days that person has no trip |
| Licences | Expiry for every driver; one expired, two expiring within 30 days, their reminders; renewals requested, approved and rejected |
| VRMS repairs | The open repair of each truck, read from VRMS |
| Daily Sales | A transaction per finished trip and a report per submitted day, some with a second version |
| Trip distance and utilization | A distance per finished trip; monthly totals per truck |

Rows waiting to be sent to VMMMS are written as already delivered, so seeding sends nothing to another system.

## 4. Tables filled by sync or events

| Tables | After a reset |
|---|---|
| `vmms_vehicle_statuses`, `vmms_vehicle_lifecycles`, `vmms_work_impacts`, `vmms_reconciliation_states` | Rebuild: dispatch reads VMMMS again every 30 seconds |
| Analytics read model | Rebuilds: the projection removes bookings that are gone, on start and hourly |
| `vrms_repairs`, `vehicle_dispatch_profiles` | Do not rebuild: the seed now fills them from VRMS |

## 5. Left empty on purpose

| Tables | Why |
|---|---|
| `audit_events` | A record of what people really did |
| `customer_emails`, `notification_outbox`, `approval_outbox` | Send queues; a seeded row could send a real message |
| `welinc_booking_links`, `welinc_webhook_events`, event receipts | They mirror messages from other systems that never happened |
| `vrms_expedite_requests` | VRMS has no route to read its own requests back |
| `bms_trip_odometer_vmms_outbox` | No screen reads it |

## Limits

- Seeded maintenance holds use made-up work order numbers (`WO-DEMO-…`) that VMMMS does not have.
- Analytics can show old bookings for up to an hour after a reset, unless its projection restarts.
