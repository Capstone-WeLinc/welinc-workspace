# 0075. Verify: BMS utilization summaries and VMMMS maintenance suggestions

Checklist derived from [spec 0075 acceptance criteria](index.md). Delivery is disabled and must remain disabled until the integration contract and authorization gates are approved.

## Contract and ownership

- [ ] BMS and VMMMS agree completed-trip definition and vehicle-period association.
- [ ] VMMMS approves the BMS proposal that periods are complete Asia/Manila calendar months, with trips assigned by Driver-submitted `submittedAt`.
- [ ] VMMMS approves route-estimated distance, rounded to three decimals, as a utilization metric (not actual distance driven).
- [ ] VMMMS approves zero-count empty-period behavior and recomputation when a late trip is finalized.
- [ ] Owners approve `summaryId`, `revision`, event ID, and correction/conflict rules.
- [ ] Owners approve payload bounds, numeric limits, retention, and unexpected-field handling.
- [ ] VMMMS owners approve utilization thresholds and suggestion lifecycle before UI implementation.
- [ ] Shared-auth and gateway owners approve route, audience `VMMS`, exact client `bms`, and `maintenance.utilization.write`.
- [ ] Record final 202/duplicate/409 response behavior.
- [ ] Confirm no route or grant is described as active until deployed and approved.

## BMS producer

- [x] Add a migration-backed Flow E summary/outbox model and per-trip distance snapshot.
- [x] Generate summaries only for finalized `COMPLETED` trips associated with the submitted VMMMS vehicle and Driver-submitted completion time in the requested period.
- [ ] Exclude cancelled, pending, returned, uncompleted, and deduplicated trips.
- [x] Reject invalid monthly periods, invalid route distances, and periods exceeding 1,000 eligible trips.
- [x] Enforce the current VMMMS DTO maximum of 2,147,483,647 km; boundary tests accept the maximum and reject a higher value.
- [x] Use one stable `summaryId` for a vehicle and period.
- [ ] Revision 1 is the initial accepted revision; higher revisions remain ordered and immutable.
- [ ] Recomputing the same source data produces the same revision/payload and does not create an unintended duplicate.
- [ ] A correction creates a higher revision rather than rewriting an accepted payload.
- [x] Payload excludes customer, booking, route, address, and driver fields.
- [x] Producer and outbox creation are transactional or equivalent to the repository's durability standard.
- [ ] Historical trips are not backfilled automatically.

## Distance and period tests

- [x] Route-estimated distance is captured once per booking/vehicle and reused for later summary generation.
- [x] Missing source distance creates an explicit block reason; no fallback is used.
- [ ] Invalid, negative, excessive, or unsafe distance values are rejected.
- [x] Period input is constrained to full calendar months and converted to Manila month boundaries for UTC timestamp filtering.
- [x] Unit test verifies inclusive Manila month bounds using a half-open UTC query range.
- [ ] Trips outside the period are excluded.
- [ ] Two trips for the same booking cannot count twice.
- [ ] Completed trips associated with a different vehicle do not contribute to the summary.
- [ ] Late Customer Support finalization is included in the month of Driver-submitted `submittedAt`, with a new revision only if metrics changed.

## Outbox and sender

- [x] Default `BMS_VMMS_FLOW_E_ENABLED=false`.
- [x] Disabled delivery creates no network call and retains an explicit disabled block reason.
- [x] Valid producer data creates a durable outbox row.
- [x] Invalid payload data creates `BLOCKED` and never sends.
- [x] 2xx marks `DELIVERED` and retains the VMMMS accepted response. Also observed in staging (2026-12-20): a December summary for DAK 2917 showed `DELIVERED`, 1 attempt, response 202.
- [x] 401/403/408/429/5xx/network/timeout follows transient retry handling.
- [x] Other 4xx marks `FAILED` and does not retry indefinitely.
- [x] Retry stops after 24 hours and resets on Operations retry.
- [x] Locking prevents two workers from sending the same revision concurrently.
- [ ] Identical event ID/body retries reuse the same immutable payload.
- [ ] Same event ID with changed payload is never mutated or silently retried.
- [ ] Higher-summary revision behavior does not overwrite prior revisions locally.

## BMS Operations and Admin visibility

- [x] Admin and Operations can read the status/list API; only Operations can generate summaries or retry failed events.
- [x] Build the BMS web screen for Operations generation/retry and Admin read-only monitoring, including revision, vehicle, period, count, distance, status, block reason, attempt count, last error/status, retry time, and delivery time.
- [x] Operations can retry only `FAILED` events while delivery is enabled; Admin has no generate/retry controls.
- [x] Neither role can retry `BLOCKED` events.
- [x] The BMS screen does not display customer, route, booking, or driver details.
- [x] A `DELIVERED` state is shown as VMMMS acceptance only, not suggestion approval or schedule change.

## VMMMS acceptance and privacy

- [ ] VMMMS associates the summary with only the identified vehicle and period.
- [ ] Identical retries return the existing accepted intake state.
- [ ] Same event ID with changed body returns 409.
- [ ] Revisions are retained or ordered according to the approved rule.
- [ ] Summary content does not write the master odometer or `VehicleAuditLog`.
- [ ] Receiving a summary does not create/change schedules or work orders.
- [ ] Operations can view suggestion evidence and reason only after policy implementation.
- [ ] Dismissing/snoozing a suggestion leaves schedules and work orders unchanged.
- [ ] No individual trip, customer, booking, route, address, or driver data is copied.

## Local Flow E role smoke test

1. Start the shared Auth stack and BMS Compose services. Sign in as Operations and open **Utilization Summaries** or select **Utilization Summary** from a vehicle's details.
2. With delivery disabled, generate a complete Manila calendar month for the selected vehicle with at least one eligible completed trip. Confirm the result appears in the outbox as `BLOCKED` with `FLOW_E_DELIVERY_DISABLED` when distance lookup succeeds.
3. Repeat generation with unchanged inputs. Confirm the existing revision and event ID are returned rather than creating a duplicate.
4. Confirm Operations can retry only `FAILED` events, never `BLOCKED` events.
5. Sign in as Admin and confirm the same summary and delivery state are visible, but generation and retry controls are absent.
6. Confirm the screen does not show primary keys or UUIDs, or individual booking, customer, route, address, or driver data. Do not enable delivery for this smoke test.
7. Use the outbox pagination controls to change pages and row counts; confirm they only affect the displayed rows.

## Regression and delivery gates

- [ ] Existing completed-trip and post-service workflows remain compatible.
- [ ] Existing Flow D odometer behavior remains unchanged.
- [ ] Existing Flow F inspection and hold behavior remains unchanged.
- [ ] No shared database or direct VMMMS database access is introduced.
- [ ] No user JWT or arbitrary VMMMS actor is accepted for BMS delivery.
- [ ] No unapproved route, scope, migration, gateway configuration, or feature flag activation is claimed.
- [ ] Local and staging tests pass before joint runtime acceptance.
- [ ] Joint acceptance verifies send, duplicate, revision/correction, conflict, privacy, and no automatic VMMMS changes.
