# Verify: BMS post-trip inspection and VMMMS defect handoff · spec 0085

Checklist derived from [spec 0085 acceptance criteria](index.md). Nothing is implemented or verified yet. Tick an item only with evidence observed in the stated environment, and record the environment and date. VMMMS receiver behavior belongs to [VMMMS spec 0031](../../vmms/0031-bms-vmms-operational-handoffs/index.md); this checklist covers BMS behavior and the joint results.

## Contract and approvals

- [x] BMS and VMMMS owners approve the trigger, vehicle-level hold, reinspection rule, and checklist reuse (reported 2026-12-20).
- [ ] Shared-auth owner confirms the post-trip route may use `maintenance.inspection-defect.write`.
- [ ] Both owners approve the payload, response, retention, bounds, and correction/supersession behavior.
- [ ] Decide how dispatch learns the post-service form was submitted, without cross-service database access.
- [ ] Decide whether offline post-trip submission is allowed.

## Checklist and inspection

- [x] `bms-posttrip-v1` has the twelve pre-trip item codes with post-trip wording of the same meaning, defaults to `ACTIVE`, and `BMS_POST_TRIP_CHECKLIST_STATUS=DRAFT` disables it. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [x] A draft checklist rejects submission. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [x] A Driver can submit one post-trip inspection for a booking with a recorded trip start after submitting post-service. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [x] Rejected: canceled booking, no recorded trip start, a different Driver, a helper, a second submission for the same trip, and a vehicle choice by the Driver. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [x] The inspection uses the trip-start vehicle ID and trip ID. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [x] Every item must be answered; a failed item needs a non-empty note of at most 500 characters; codes are unique; attestation is required; a stale checklist version is rejected. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [x] Identical retry is idempotent; changed content under the same inspection ID conflicts. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [ ] Full answers, snapshot, actor, timestamps, and body hash are retained and the record is immutable.

## Vehicle hold

- [x] An all-pass inspection creates no hold and no outbox event. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [ ] A failed inspection leaves the completed trip, booking status, and post-service record unchanged.
- [x] A failed inspection creates exactly one open vehicle hold and one outbox event in one transaction. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [x] Trip start is rejected with a distinct code for any booking assigned a vehicle with an open post-trip hold. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [x] Pre-trip inspection submission is still allowed while the hold is open. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [x] Clearance requires a passing pre-trip inspection for the same vehicle completed after the hold, an authorized Operations role, and a reason; a passing inspection from before the hold does not count. Verified by backend unit tests and a real-database check (2026-12-20). Observed end to end in the local stack: a Driver's passing pre-trip, then Operations cleared the hold in the web app with a reason (audit recorded the actor, time, reason, and passing inspection), then the trip started. Whether Start trip was rejected while the hold was open was not observed. Not run in a deployed environment.
- [x] Clearance records actor, time, reason, and passing inspection ID; an unauthorized user cannot clear. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [ ] No override path exists.
- [ ] Reassigning a booking to another vehicle is not blocked by the original vehicle's hold.
- [ ] A post-trip hold and an F.1 hold are independent: each must be clear to start a trip, and neither raises or clears the other.
- [ ] VMMMS confirmation, dismissal, or delivery state cannot clear the hold.
- [x] The Operations job-order view shows an open vehicle hold with the originating trip reference and failed items. Observed in the local web app (2026-12-20, Operations, demo data): hold card on the assigned vehicle with a short trip reference, both failed items with Driver notes, a disabled clear button, and the collapsed post-trip inspection row.

## Event and delivery

- [x] The event contains only `eventId`, `inspectionId`, `tripId`, `vmmsVehicleId`, `checklistVersion`, `completedAt` (UTC), and `failedItems` with code, approved severity, and bounded note; it excludes customer, booking, route, Driver identity, full answers, and attachments. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [x] Severities come from the approved mapping for identical codes; an unmapped item blocks creation clearly. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [x] With `BMS_VMMS_FLOW_F2_ENABLED=false`, a failed inspection stores the event `BLOCKED` / `FLOW_F2_DELIVERY_DISABLED` and no request is made. Verified by backend unit tests (2026-12-20); not run in a deployed environment.
- [ ] With the flag on, the sender uses audience `VMMS`, scope `maintenance.inspection-defect.write`, and the post-trip route.
- [ ] Retry policy: 2xx delivered; 401, 403, 408, 429, 5xx, network error, and timeout retry with backoff for 24 hours; other 4xx fail without endless retry.
- [ ] `DELIVERED` is not shown as VMMMS review approval, defect resolution, or BMS readiness.
- [ ] Admin sees status, block reason, attempts, last HTTP status, and delivery time; Admin retries only `FAILED` events and only while the flag is on; CS sees none of this. Partly verified by backend unit tests: retry only a FAILED delivery and only while the flag is on. The Admin web view is not built; the CS view was not checked.
- [ ] Identical retries reuse the event ID and body; changed content under an event ID surfaces the 409.
- [ ] A different event ID for the same inspection cannot create a second VMMMS review.

## Joint acceptance (authorized environment, after deployment)

- [ ] A failed post-trip inspection arrives in VMMMS as Pending Operations review with item code, severity, and `bms-posttrip-v1`; `202` is returned only after durable receipt.
- [ ] VMMMS confirm and dismiss require a reason and change no BMS hold, VMMMS vehicle status, schedule, odometer, or work order.
- [ ] An all-pass inspection sends nothing.
- [ ] Verify correction after acceptance follows an approved rule and never mutates accepted evidence.

## Regression and boundaries

- [ ] F.1 inspection, hold, clearance, route, outbox, and flag behave as before.
- [ ] Existing post-service, Flow D, assignment, and job-order workflows still work.
- [ ] No cross-system database access, user-token impersonation, caller-selected VMMMS actor, or attachment transfer is introduced.
- [ ] No unapproved grant, migration deployment, or joint runtime acceptance is claimed.
