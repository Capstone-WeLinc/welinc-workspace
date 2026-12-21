# 0085. BMS post-trip inspection and VMMMS defect handoff

**Status**: Approved for implementation (BMS, 2026-12-20). The BMS and VMMMS owners approved the four decisions below (reported 2026-12-20). BMS implementation status (2026-12-20): the dispatch backend (checklist, inspection, vehicle hold, trip-start gate, clearance, outbox, sender) and the mobile post-trip screen are implemented on feature branches with unit tests; the migration applies to a scratch database. The web Operations/Admin view (open vehicle hold with clearance, post-trip inspection, VMMMS handoff status and Admin retry) is implemented with logic unit tests, type check, lint and build passing, and the hold view was seen in the local web app with demo data; the clearance action has not been exercised in a browser; nothing is deployed or verified in staging. VMMMS already has the receiver and Operations review in source (VMMMS spec 0031). Delivery stays disabled until the BMS half is deployed and jointly accepted.
**Scope**: BMS-owned post-trip inspection after a completed trip, a vehicle-level next-trip hold on failure, and the failed-item handoff to VMMMS

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md). Related contracts: [root spec 0021](../../_root/0021-bms-vmms-post-trip-defect-handoff/index.md), [BMS–VMMMS operational handoffs](../../../integration/bms-vmms-operational-handoffs.md) (Flow F.2), [VMMMS spec 0031](../../vmms/0031-bms-vmms-operational-handoffs/index.md), and the F.1 pre-trip behavior in [spec 0070](../0070-pre-trip-inspection-vmms-defect-handoff/index.md).

## Summary

Add a Driver post-trip inspection for a trip that BMS has a recorded start for. BMS owns the checklist, versions, full inspection record, Driver attestation, and the next-trip readiness decision. A passing inspection stays in BMS and sends nothing to VMMMS. A failed inspection leaves the completed trip unchanged, holds the vehicle from starting its next trip, and creates one immutable failed-item event for VMMMS Operations review.

The inspection complements Flow F.1 (spec 0070). It is a separate inspection with its own identity, checklist version, outbox, and feature flag. Neither flow replaces the other.

## Approved decisions

1. **Trigger.** BMS offers the post-trip inspection after the Driver submits the post-service form for a booking that has a recorded trip start. It does not wait for Customer Service finalization, which can follow the trip by hours. The inspection is bound to the trip ID and trip-start vehicle snapshot recorded by the pre-trip start. Canceled bookings and bookings without a recorded trip start require none.
2. **Vehicle-level hold.** A failed post-trip inspection raises a hold on the vehicle, not on a job order. The hold blocks the next trip start for that vehicle on any booking. It does not alter the completed trip, its booking, or its post-service record. It is independent of any F.1 trip-readiness hold; both must be clear before a trip starts.
3. **Reinspection.** The reinspection that clears a post-trip hold is a passing pre-trip inspection (spec 0070) for the same vehicle, submitted after the hold was raised. Pre-trip inspection submission remains allowed while the vehicle hold is open; only trip start is blocked. Clearance additionally requires an authorized BMS Operations reviewer and a reason. VMMMS delivery or review never clears the hold. Reassigning a booking to a different vehicle is the existing reassignment path and is not affected by the hold on the original vehicle.
4. **Checklist.** `bms-posttrip-v1` reuses the twelve `bms-pretrip-v1` item codes with post-trip wording of the same meaning, so the approved severity mapping applies to identical codes. Any new or differently defined post-trip item requires a new version and a separately approved mapping before delivery.

## BMS behavior

### Eligibility and inspection

- One post-trip inspection per trip (`tripId`). A second submission for the same trip is rejected. A submitted inspection is immutable.
- The backend verifies that the booking has a recorded trip start, that the submitting Driver is the Driver recorded at trip start, and uses the trip-start vehicle ID. The Driver cannot choose a vehicle.
- The checklist follows the F.1 rules: every item answered, a non-empty note for each failed item (up to 500 characters), unique item codes, a Driver attestation, and an exact checklist-version match. The checklist defaults to `ACTIVE`; `BMS_POST_TRIP_CHECKLIST_STATUS=DRAFT` disables it in an environment.
- BMS stores the answers, checklist snapshot, actor, timestamps, and body hash. Identical retries are idempotent by inspection ID; reuse with different content conflicts.
- How the post-service submission is confirmed to the dispatch service (mobile-side gating or a service-to-service check) is decided during implementation and must not require cross-service database access.

### Vehicle hold

- A failed inspection creates one open hold for the trip-start vehicle in the same transaction as the inspection.
- Trip start rejects with a distinct error code while the assigned vehicle has an open post-trip hold. Inspection submission, job-order status, and the completed trip are unchanged.
- Clearing requires: a passing pre-trip inspection for that vehicle completed after the hold was raised, an authorized BMS Operations role, and a non-empty reason. The clearance records actor, time, reason, and the passing inspection ID. No exceptional override path exists.
- The Operations job-order view shows an open vehicle hold for any job order assigned that vehicle, with the originating trip reference and failed items, and offers clearance when the requirements are met.

### Outbox and delivery

- A failed inspection creates one durable immutable outbox event in the same transaction, one per inspection. An all-pass inspection creates none.
- The event contains only `eventId`, `inspectionId`, `tripId`, `vmmsVehicleId`, `checklistVersion` (`bms-posttrip-v1`), `completedAt` (UTC ISO-8601), and `failedItems` (`itemCode`, `severity`, bounded `note`). It excludes customer, booking, route, Driver identity, full answers, and attachments.
- The sender uses the BMS service identity, audience `VMMS`, scope `maintenance.inspection-defect.write` (already granted for F.1), and `POST /vmms/integrations/bms/post-trip-inspections`. It follows the shared retry policy: 2xx delivered; 401, 403, 408, 429, 5xx, network error, or timeout retried from 30 seconds doubling to one hour for 24 hours; other 4xx failed.
- `BMS_VMMS_FLOW_F2_ENABLED` defaults to `false`. While disabled, a valid event is stored `BLOCKED` with `FLOW_F2_DELIVERY_DISABLED` and no request is sent. Admin sees status, block reason, attempts, last HTTP status, and delivery time, and may retry only a `FAILED` delivery while the flag is on.

## VMMMS behavior (already in VMMMS source)

VMMMS authenticates BMS, validates the payload and `bms-posttrip-v1` item and severity membership, deduplicates by event ID and by inspection ID, stores the report as Pending Operations review, and returns `202`. Confirm or dismiss requires an Operations reason. A decision does not call back to BMS, clear the BMS hold, or change VMMMS vehicle status, schedules, odometer, or work orders. VMMMS owns its own behavior; this spec does not change it.

## Acceptance criteria

1. **AC-1:** A Driver can submit one post-trip inspection for a booking with a recorded trip start, after submitting its post-service form. Canceled bookings, bookings without a trip start, a different Driver, and a second submission for the same trip are rejected.
2. **AC-2:** The inspection uses the trip-start vehicle and trip ID, validates like F.1, and is retained in BMS with checklist snapshot, answers, actor, and timestamps. Identical retries are idempotent; changed content under the same ID conflicts.
3. **AC-3:** An all-pass inspection creates no hold and no outbox event.
4. **AC-4:** A failed inspection leaves the completed trip, booking, and post-service record unchanged, and creates one open vehicle hold and one immutable outbox event in one transaction.
5. **AC-5:** Trip start is rejected for any booking assigned a vehicle with an open post-trip hold, with an error distinct from F.1's. Pre-trip inspection submission remains allowed.
6. **AC-6:** A hold clears only with a passing pre-trip inspection for the same vehicle completed after the hold, an authorized BMS Operations role, and a reason, and is audited. Nothing in VMMMS can clear it.
7. **AC-7:** The event contains only the approved fields, with severities from the approved mapping for identical item codes, and no excluded data.
8. **AC-8:** With `BMS_VMMS_FLOW_F2_ENABLED=false` the event is `BLOCKED` with `FLOW_F2_DELIVERY_DISABLED` and no request is made. When enabled, delivery follows the retry policy, `DELIVERED` means VMMMS accepted receipt only, and Admin can retry only `FAILED` events.
9. **AC-9:** F.1 behavior, its route, outbox, and flag are unchanged. A post-trip failure never raises an F.1 hold, and an F.1 hold never blocks a post-trip inspection.
10. **AC-10:** BMS issues no direct database access to VMMMS and no VMMMS-derived readiness decision.

## Not in this change

- Photo or attachment capture, and any attachment retrieval by VMMMS.
- Correction or supersession of an inspection after VMMMS acceptance; accepted evidence is never overwritten.
- A VMMMS-to-BMS review callback or any VMMMS-driven hold clearance.
- Automatic work orders, schedules, or vehicle-status changes in either system.
- Reminders, notifications, or scheduled automation for missed post-trip inspections.
- A standalone vehicle reinspection screen; the pre-trip inspection serves as the reinspection.
- Offline queueing of post-trip inspections unless separately approved.

## Implementation sequence

1. Approve this spec; update the handoff doc and root spec 0021 status to reflect the approved decisions.
2. Dispatch backend: Prisma migration (post-trip inspection, vehicle hold, outbox), post-trip checklist and service, trip-start vehicle-hold gate, clearance, and tests.
3. Dispatch sender and outbox with `BMS_VMMS_FLOW_F2_ENABLED` (default false), Admin retry, and tests.
4. Mobile post-trip prompt and screen; web Operations hold view and Admin delivery status.
5. Local verification, then deploy to staging with the flag off and verify; enable the flag by a separate pull request and complete joint acceptance. Record only observed results.
