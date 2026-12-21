# 0053. Rationale: Post-service odometer verification and VMMMS handoff

Decision record for [index.md](index.md). The index is the proposed build contract.

## Context

The BMS–VMMMS operational handoff proposal defines Flow D for completed-trip odometer evidence. BMS owns trips and driver activity; VMMMS owns the vehicle master odometer and its maintenance effects. The discussed BMS workflow adds a closing odometer field to the Driver's post-service record and includes that value in the submission CS verifies. The same submission must retain the VMMMS vehicle ID visible to Mobile at submit time, including when it is queued offline.

The existing Flow D proposal already requires pending VMMMS evidence and an explicit VMMMS Operations decision before the master reading changes. It does not explicitly state that CS verification of the BMS post-service record is a prerequisite to sending the evidence. This spec adds that proposed gate while preserving the original system ownership boundary.

## BMS scope and integration boundary

This is a BMS spec. It defines changes to BMS Mobile, backend, and CS surfaces plus the BMS outbound API client. The receiver is an external API boundary; BMS must use only the approved contract and must not access or modify another system's database or internal implementation.

## Decision 1: capture the reading in the existing post-service workflow

The Driver may enter the closing odometer as part of the existing post-service record instead of using a separate VMMMS form or an unrelated BMS screen. The field is optional because some trucks have inoperative odometers; the missing reading remains null in BMS and does not prevent CS finalization.

This keeps the reading associated with the trip and the Driver's post-service submission that CS already reviews. It avoids introducing a second capture workflow or allowing an unlinked reading to be mistaken for completed-trip evidence.

**Proposed:** store the value with the existing BMS post-service record, preserve its actor/time audit, and display it to CS. Do not copy the VMMMS master reading into the form as though it were the Driver's submitted value.

## Decision 2: CS verification gates outbound delivery

The proposed sequence is:

1. Driver submits the post-service record and closing odometer.
2. CS verifies the submitted record or returns it for Driver correction.
3. Only a CS-verified record with a final completed-trip reading produces a Flow D event.

This prevents unverified or subsequently corrected BMS values from entering VMMMS review. CS's decision validates the BMS submission; it does not authorize a VMMMS master update.

**Proposed:** CS verifies or returns the Driver's value; CS does not silently overwrite it. A returned record is corrected by the Driver and resubmitted through the established workflow.

## Decision 3: preserve separate ownership and review

BMS remains the source of the Driver-submitted post-service value and CS verification. BMS sends evidence through the approved API but never writes to the VMMMS master odometer or other VMMMS data. Delivery acceptance is not evidence that a downstream review occurred or a master reading was applied.

## Decision 4: send immutable, minimal evidence

The event includes only the agreed stable delivery ID, opaque BMS trip ID, mapped VMMMS vehicle ID, verified closing odometer in km, and completed-at time. Customer, booking, route, address, driver identity, and attachment contents are unnecessary for this evidence and are excluded.

The candidate endpoint and scope in the integration handoff are not approved or enabled until the BMS-facing API and service-auth contract are confirmed. The local sender uses the service-token and gateway pattern, never a user's token or direct database access; its feature flag defaults off.

## Decision 5: use an outbox and explicit correction behavior

BMS persists an event in a durable outbox before delivery. Identical retries reuse the event ID and body. A changed body under the same ID is a conflict, not an implicit correction.

Before delivery, a returned post-service record can be corrected through the BMS workflow. After VMMMS has accepted an event, a correction needs a jointly agreed version/correction contract; the initial implementation must not silently overwrite the pending evidence.

## Accepted BMS decisions

The user accepted these recommendations for the BMS feature. The exact BMS-facing endpoint and response contract remain prerequisites for outbound delivery. BMS-local capture, persistence, and CS return/review can proceed without that contract.

| Topic | Accepted BMS decision |
|---|---|---|
| Unit | Capture and transmit kilometres (`km`) as `odometerKm` |
| CS action | CS verifies or returns the Driver's value for correction; CS does not silently edit it in place |
| Event timing | Emit only after CS verification and final trip completion |
| Historical records | Do not backfill or send existing post-service records automatically |
| Vehicle identifier | Reuse the VMMMS-sourced vehicle ID already used by BMS availability and dispatch; capture and persist it at mobile submission for offline sync, compare it with the trip-start snapshot, and do not add a separate mapping |
| Reading correction after delivery | Do not mutate an accepted event or reuse its event ID with a changed body; handle later corrections only through a separately agreed contract |
| Downstream decision visibility | Track delivery acceptance/failure in BMS only; do not infer or mirror a downstream review outcome in this spec |
| Field requiredness | Keep the value optional, including when a VMMMS-sourced vehicle is assigned, to allow post-service submissions when an odometer is inoperative; a missing value blocks only the Flow D candidate and does not prevent BMS submission or CS finalization |
| Flow D precision | Preserve existing BMS acceptance of zero and up to two decimals. The handoff requires an integer from 1 through 2,147,483,647 km, matching the current VMMMS receiver DTO; invalid values remain saved in BMS and block only Flow D, without rounding or preventing CS finalization. |
| `completedAt` | Use the mobile Driver's `submittedAt`; separately save BMS `reportedOdometerReceivedAt`. Offline synchronization can delay receipt, so `completedAt` is driver-reported submission time, not server-observed trip completion. |
| Trip and vehicle identity | Reuse the pre-trip inspection's existing `tripId` via the recorded `PreTripStart.inspectionId`; Mobile saves the assigned VMMMS vehicle ID with the offline submission and sends that saved value on sync. BMS preserves it and compares it with the trip-start vehicle snapshot; the event uses the trip-start snapshot and is blocked on a mismatch. Requests from older clients that omit the field use the current-assignment fallback. |
| Delivery gate | Keep `BMS_VMMS_FLOW_D_ENABLED=false` until route, payload, scope, response, and shared-auth grants are approved and deployed. |

## Vehicle snapshot implementation update (2026-12-16)

The Mobile post-service submission now captures the job order's VMMMS vehicle ID alongside the form data and persists it in SQLite for offline sync. A captured `null` is distinct from an older queued row whose vehicle snapshot was never captured. Sync uploads the stored snapshot; editing an existing submission preserves its original snapshot rather than replacing it with a newer assignment. The BMS backend validates and preserves a supplied UUID or explicit `null`; only requests without the field use the compatibility fallback to the current assignment. BMS continues to record its own receipt timestamp when the submission reaches the server. Flow D finalization compares the submitted identity with the trip-start snapshot and uses the trip-start ID in any event.

## UAT update (2026-12-11)

Drivers reported that some trucks have inoperative odometers. Keep the closing odometer optional for BMS post-service submissions, even when a VMMMS vehicle is assigned. An omitted reading remains null in BMS and does not prevent Driver submission or CS finalization. Since Flow D accepts only whole-kilometre readings from 1 through 2,147,483,647, the finalized candidate is blocked with `INVALID_ODOMETER_READING` when the reading is missing or outside that range.

## Alternatives not chosen

### Send the reading as soon as the Driver submits it

Rejected as the default. CS could return or correct the BMS record after VMMMS has already created pending evidence, producing conflicting versions and unnecessary reconciliation.

### Let CS verification update the VMMMS master

Rejected. CS verification belongs to the BMS post-service workflow. VMMMS Operations retains authority over its master odometer and maintenance consequences.

### Write directly to VMMMS storage

Rejected. The integration proposal defines service-to-service APIs as the boundary. Direct database access bypasses VMMMS validation, idempotency, audit, and Operations review.

### Treat a VMMMS `202 Accepted` as final approval

Rejected. `202` means delivery acceptance only. BMS must not represent it as a downstream review decision or master-data update.
