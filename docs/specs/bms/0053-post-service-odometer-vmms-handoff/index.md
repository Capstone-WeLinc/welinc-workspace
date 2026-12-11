# 0053. Post-service odometer verification and VMMS handoff

**Date**: 2026-12-04
**Status**: BMS-local capture, CS review, trip-context lookup, immutable outbox, default-off sender/retry worker, and Admin monitoring/retry are implemented locally. Cross-system delivery remains disabled pending contract, route, and shared-auth approval.
**Scope**: BMS Driver post-service odometer capture, CS verification, and BMS's sender-side implementation of proposed Flow D.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md). Related proposal: [BMS–VMMS operational handoffs](../../../integration/bms-vmms-operational-handoffs.md), Flow D.

## Summary

Use the existing BMS post-service workflow so a Driver can optionally submit the closing odometer for CS verification. After CS finalizes the record, BMS creates one immutable Flow D candidate event in the same transaction. The sender and retry worker are implemented behind `BMS_VMMS_FLOW_D_ENABLED`, which defaults to `false`; they must remain disabled until the Flow D contract, gateway route, and service scope are approved. BMS records a successful response as delivery acceptance only; it does not infer that the VMMS master odometer was changed.

CS verifies the BMS post-service submission. That verification does not represent a VMMS decision, and BMS does not write to the VMMS master odometer. The closing odometer may be left blank, including when a truck's odometer is inoperative. Flow D requires an integer reading from 1 through 2,147,483,647 km, matching the current VMMS receiver DTO; a missing, zero, decimal, or out-of-range reading remains unchanged in BMS and blocks only Flow D, without preventing BMS submission or CS finalization.

This spec documents BMS behavior only. The Flow D endpoint and payload remain subject to the applicable integration agreement; this spec does not define implementation work in another system.

## BMS scope

The requirements cover BMS Mobile post-service entry, BMS persistence/API and outbound delivery, and the BMS CS review surface. The external integration is an authenticated API boundary; BMS does not access or modify another system's database or internal implementation.

## Proposed end-to-end flow

1. The Driver may enter the closing odometer on the existing post-service form in Mobile. BMS persists the value when provided (or `null` when omitted), mobile `submittedAt`, assigned VMMS vehicle ID, and a separate BMS server-received timestamp with the post-service record.
2. BMS resolves the trip ID from the pre-trip inspection linked through the recorded trip start; it uses the vehicle snapshot from that trip start, not a later mutable assignment.
3. CS reviews the submitted value and finalizes or returns the record for Driver correction. A returned or still-pending record has no Flow D outbox event.
4. On CS finalization, BMS creates one durable, immutable outbox event for a new eligible Driver submission in the same database transaction. Invalid Flow D values or unavailable/mismatched context are recorded as `BLOCKED` with an explicit reason; they do not prevent BMS finalization or alter the saved reading.
5. If enabled after approval, BMS sends the valid event to the VMMS receiver using the approved service-to-service route, identity, audience, and scope. The local candidate route and scope are not authorization.
6. BMS records a successful 2xx response as delivery acceptance only. It does not present delivery acceptance as proof that the reading was reviewed or applied to a master record.

## Acceptance criteria

- **AC-1 — Driver entry:** The existing post-service create/edit workflow provides an optional odometer field for the Driver to enter the trip's closing reading in kilometres (`km`).
- **AC-2 — Persistence:** The submitted value is persisted by BMS with the existing post-service record and trip. It is not stored only in client state or inferred from the VMMS master.
- **AC-3 — CS review:** CS can view the Driver-submitted odometer alongside the post-service information before deciding the record. CS verification is recorded using the existing post-service review workflow.
- **AC-4 — Return for correction:** If CS does not verify the value, CS can return the post-service record with a reason. The Driver can correct and resubmit it through the existing workflow. No VMMS event is emitted while the record is pending or returned.
- **AC-5 — Verification gate:** BMS creates Flow D evidence only after CS finalizes a submitted post-service record. A returned or pending record is not enqueued. CS finalization does not itself update a VMMS vehicle or constitute VMMS Operations approval.
- **AC-6 — Minimal event:** The immutable event contains a stable UUID `eventId`, the existing trip ID from the pre-trip inspection linked to the recorded trip start, the trip-start VMMS vehicle UUID, an integer `odometerKm` from 1 through 2,147,483,647, and UTC `completedAt` derived from the mobile Driver's `submittedAt`. It excludes customer, booking, route, address, and attachment data.
- **AC-7 — Vehicle identifier:** BMS snapshots the vehicle ID reported with the Driver submission and compares it with the vehicle ID recorded at trip start. The event uses the trip-start snapshot; missing or mismatched context blocks the handoff. No separate mapping table or guessed ID is introduced.
- **AC-8 — Durable delivery:** BMS records the event in a durable outbox in the same transaction as finalization. Transient errors follow the implemented backoff policy; permanent 4xx responses are surfaced and are not retried indefinitely. Delivery remains off by default until approval.
- **AC-9 — Idempotency:** Identical retries use the same event ID and body and return the existing VMMS intake state. Reusing an event ID with a changed body returns a conflict. Corrections after VMMS submission use a separately agreed correction/version contract.
- **AC-10 — Intake response:** BMS handles only the response contract agreed for the receiver. A successful response means delivery acceptance only; BMS does not report it as review approval or master-data update.
- **AC-11 — No external writes:** BMS does not write to or directly query the VMMS master odometer, vehicle status, maintenance schedules, or other VMMS data.
- **AC-12 — Explicit recipient errors:** BMS persists and surfaces non-success responses and block reasons. It does not treat an error as successful delivery or retry permanent client errors indefinitely.
- **AC-13 — Delivery visibility:** BMS Post-Service details expose outbox status, `blockReason`, attempt count, last HTTP status/error, and delivery time to Admin users only, without exposing internal event, trip, or vehicle identifiers. The CS API response omits handoff details. Admin can retry only `FAILED` delivery while the feature flag is enabled. A successful response is not presented as an applied master reading or final VMMS approval.
- **AC-14 — Existing workflow compatibility:** Existing post-service submission, CS verification, trip completion, and historical records remain compatible. Existing records are not backfilled, marked eligible, or sent to VMMS automatically.
- **AC-15 — API boundary:** BMS and VMMS communicate only through the approved authenticated API and gateway. No shared-database access, user-token impersonation, or BMS attachment access is introduced.
- **AC-16 — Explicit errors:** Validation, authentication, mapping, and delivery failures are visible and actionable. The system does not report success when the value was not persisted or accepted.
- **AC-17 — Timestamp distinction:** The payload's `completedAt` is the Driver's mobile-reported `submittedAt`, which may precede BMS receipt when a device syncs offline. BMS separately stores `reportedOdometerReceivedAt`; it must not describe either field as a server-observed trip-completion instant.

## Proposed data and state

### BMS post-service record

- Add Driver-submitted odometer value, vehicle snapshot, BMS receipt timestamp, and Flow D eligibility to the existing post-service record.
- The stored value remains BMS post-service data; it is not the VMMS master reading.
- The CS review surface displays the submitted value, mobile submission time, and BMS receipt time.
- The value is optional for new post-service submissions, including when a VMMS-sourced vehicle is assigned. If omitted, preserve `null` in BMS; CS may finalize, and the Flow D candidate is blocked with `INVALID_ODOMETER_READING`. If no VMMS vehicle is assigned, preserve the existing BMS flow and do not enqueue a Flow D event.
- Preserve existing BMS odometer validation (zero and up to two decimals remain allowed). Flow D validation blocks values outside 1 through 2,147,483,647 or values that are not whole kilometres; it does not round, reject the BMS submission, or stop CS finalization.

### Flow D event

The existing integration document proposes `POST /vmms/integrations/bms/trip-odometer-readings` and candidate scope `vehicle.odometer.evidence.write`. Both remain subject to VMMS and shared-auth approval.

```ts
{
  eventId: string;          // stable delivery id
  tripId: string;           // trip ID from the pre-trip inspection linked to the recorded trip start
  vmmsVehicleId: string;    // vehicle UUID snapshot from that trip start
  odometerKm: number;       // integer km from 1 through 2,147,483,647
  completedAt: string;      // mobile Driver submittedAt, UTC ISO-8601; not server-observed completion
}
```

The proposed successful response is `202 Accepted` with a VMMS review identifier and pending state. The response confirms durable intake only, not VMMS Operations confirmation.

### BMS state distinction

- **BMS post-service:** Driver draft/submitted, pending CS verification, returned for correction, or CS-finalized, according to the existing workflow.
- **BMS delivery:** `BLOCKED`, `PENDING`, `DELIVERED`, or `FAILED`. `DELIVERED` means a successful HTTP response only. `BLOCKED` includes disabled delivery, invalid reading, missing submission time/context, vehicle mismatch, or invalid payload.

## Implementation status

- Implemented locally: BMS Mobile capture/offline persistence; backend submission snapshot, receipt timestamp, and Flow D eligibility; Dispatch lookup of the trip-start inspection ID and vehicle snapshot; CS finalization transaction with immutable outbox creation; default-off sender/retry worker; Admin-visible status/reason and retry for `FAILED` events.
- Verified locally: BMS accepts an omitted reading and CS finalization succeeds; Flow D blocks the missing value with `INVALID_ODOMETER_READING`. BMS continues to accept existing decimal readings unchanged, and Flow D blocks those as well. The sender accepts the VMMS maximum of 2,147,483,647 and blocks a higher reading. Focused backend tests cover these behaviors and the trip-context association.
- Pending: approve the route, payload semantics, scope, response and correction contract; apply migrations in authorized environments; obtain service grants; deploy; then run joint runtime acceptance. Do not enable the flag before those gates.

## Not in this change

- Flow E utilization summaries or Flow F pre-trip inspection defects.
- Direct BMS writes to the VMMS master odometer, schedules, maintenance status, or work orders.
- Automatic VMMS master updates on event receipt or CS verification.
- Automatic CS editing of the Driver's submitted value. The proposed behavior is verify or return for Driver correction.
- Cross-database reads, shared credentials, customer/route data transfer, or attachment transfer.
- Automatic backfill or transmission of historical post-service records.
- Mirroring downstream review decisions in BMS unless an additional API contract is separately agreed.
- Changes to the existing post-service review contract beyond those required to capture, display, and verify the submitted odometer.

## BMS implementation scope

| System | Area | Proposed change |
|---|---|---|
| `welinc-mobile-bms` | Driver post-service form | Enter and submit the closing odometer with the post-service record |
| `welinc-backend-bms` | Post-service persistence, trip context, and outbound delivery | Persist submission/receipt metadata; obtain linked trip-start identity; enqueue immutable outbox on CS finalization; deliver/retry only when enabled |
| BMS CS/Admin web workflow | Post-service review and operations | Display the reading and receipt time to CS; Admin sees outbox status/reason and retries only a failed handoff while enabled; CS finalizes/returns |

Delivery remains disabled pending approval. The candidate sender uses `POST /vmms/integrations/bms/trip-odometer-readings` and `vehicle.odometer.evidence.write`; neither is an approved/deployed contract or active grant.

## Implementation gates

- The BMS-facing endpoint, payload, service identity, audience, scope, identifiers, validation rules, retention, and response contract are approved and available before delivery is enabled.
- Approve that `completedAt` represents the mobile Driver submission time; note that offline sync may delay BMS receipt. The server receipt timestamp is stored separately.
- Enforce and test the VMMS receiver's current Flow D bound of 1 through 2,147,483,647 km while preserving BMS's broader existing acceptance rules.
- Confirm reuse of the pre-trip inspection trip ID linked by the recorded trip start and use of that start's vehicle snapshot.
- Approve the candidate route, scope, payload, response, idempotency, and correction behavior; configure shared-auth grants only after approval.
- Apply the BMS-owned migration, deploy both sides, and verify in an authorized integrated environment before enabling `BMS_VMMS_FLOW_D_ENABLED`.
