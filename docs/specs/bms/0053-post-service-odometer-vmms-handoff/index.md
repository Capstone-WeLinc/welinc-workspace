# 0053. Post-service odometer verification and VMMS handoff

**Date**: 2026-12-04
**Status**: BMS-local odometer capture, persistence, and CS review are implemented locally. Outbound Flow D delivery remains blocked pending the approved API contract.
**Scope**: BMS Driver post-service odometer capture, CS verification, and BMS's sender-side implementation of proposed Flow D.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md). Related proposal: [BMS–VMMS operational handoffs](../../../integration/bms-vmms-operational-handoffs.md), Flow D.

## Summary

Extend the existing BMS post-service workflow so a Driver can submit the trip's closing odometer reading for CS verification. After CS verifies the post-service record and the reading is final, BMS sends immutable odometer evidence through the approved Flow D API. BMS records the response as delivery acceptance only; it does not infer that the VMMS master odometer was changed.

CS verifies the BMS post-service submission. That verification does not represent a VMMS decision, and BMS does not write to the VMMS master odometer.

This spec documents BMS behavior only. The Flow D endpoint and payload remain subject to the applicable integration agreement; this spec does not define implementation work in another system.

## BMS scope

The requirements cover BMS Mobile post-service entry, BMS persistence/API and outbound delivery, and the BMS CS review surface. The external integration is an authenticated API boundary; BMS does not access or modify another system's database or internal implementation.

## Proposed end-to-end flow

1. The Driver enters the closing odometer on the existing post-service form in Mobile. BMS persists the value with the post-service record and its existing trip relationship.
2. The Driver submits the post-service record to CS. The CS review surface displays the submitted odometer and the associated trip/vehicle context.
3. CS verifies the submitted value or returns the record for Driver correction. A returned or still-pending record is not sent to VMMS.
4. Once CS verifies the record and the completed-trip reading is final, BMS creates one durable outbox event for the trip.
5. BMS sends the event to the VMMS receiver using the jointly approved service-to-service route, identity, audience, and scope.
6. BMS records a successful intake response as delivery acceptance only. It does not present delivery acceptance as proof that the reading was reviewed or applied to a master record.

## Acceptance criteria

- **AC-1 — Driver entry:** The existing post-service create/edit workflow provides an odometer field for the Driver to enter the trip's closing reading in kilometres (`km`).
- **AC-2 — Persistence:** The submitted value is persisted by BMS with the existing post-service record and trip. It is not stored only in client state or inferred from the VMMS master.
- **AC-3 — CS review:** CS can view the Driver-submitted odometer alongside the post-service information before deciding the record. CS verification is recorded using the existing post-service review workflow.
- **AC-4 — Return for correction:** If CS does not verify the value, CS can return the post-service record with a reason. The Driver can correct and resubmit it through the existing workflow. No VMMS event is emitted while the record is pending or returned.
- **AC-5 — Verification gate:** BMS emits Flow D evidence only after CS verification and after the completed-trip reading is final. CS verification does not itself update a VMMS vehicle or constitute VMMS Operations approval.
- **AC-6 — Minimal event:** The event contains a stable `eventId`, BMS trip ID, mapped VMMS vehicle ID, verified `odometerKm`, and UTC `completedAt`. It excludes customer, booking, route, address, and attachment data.
- **AC-7 — Vehicle identifier:** BMS reuses the VMMS-sourced vehicle ID already used by BMS fleet availability and dispatch assignments as `vmmsVehicleId`; it does not add a separate mapping table or guess an ID. If the approved Flow D contract does not accept that existing ID, stop and resolve the contract before implementation.
- **AC-8 — Durable delivery:** BMS records the event in a durable outbox before attempting delivery. Transient errors follow the approved retry policy; permanent 4xx responses are surfaced and are not retried indefinitely.
- **AC-9 — Idempotency:** Identical retries use the same event ID and body and return the existing VMMS intake state. Reusing an event ID with a changed body returns a conflict. Corrections after VMMS submission use a separately agreed correction/version contract.
- **AC-10 — Intake response:** BMS handles only the response contract agreed for the receiver. A successful response means delivery acceptance only; BMS does not report it as review approval or master-data update.
- **AC-11 — No external writes:** BMS does not write to or directly query the VMMS master odometer, vehicle status, maintenance schedules, or other VMMS data.
- **AC-12 — Explicit recipient errors:** BMS persists and surfaces explicit non-success responses, including validation, mapping, stale-reading, or conflict errors returned by the receiver. It does not treat an error as successful delivery or retry permanent client errors indefinitely.
- **AC-13 — Delivery visibility:** BMS exposes the CS decision and integration delivery state to the appropriate BMS users/Admins. A VMMS `202 Accepted` state is not presented as an applied master reading or as final VMMS approval.
- **AC-14 — Existing workflow compatibility:** Existing post-service submission, CS verification, trip completion, and historical records remain compatible. Existing records are not automatically backfilled or sent to VMMS.
- **AC-15 — API boundary:** BMS and VMMS communicate only through the approved authenticated API and gateway. No shared-database access, user-token impersonation, or BMS attachment access is introduced.
- **AC-16 — Explicit errors:** Validation, authentication, mapping, and delivery failures are visible and actionable. The system does not report success when the value was not persisted or accepted.

## Proposed data and state

### BMS post-service record

- Add a Driver-submitted closing odometer value to the existing post-service record, using the existing trip relationship and audit conventions.
- The stored value remains BMS post-service data; it is not the VMMS master reading.
- The CS review surface displays the submitted value and preserves who submitted it and when, using existing audit capabilities where available.
- Require the value for new post-service submissions when a VMMS-sourced vehicle is assigned. If no VMMS vehicle is assigned, preserve the existing BMS flow and do not enqueue a Flow D event.

### Flow D event

The existing integration document proposes `POST /vmms/integrations/bms/trip-odometer-readings` and candidate scope `vehicle.odometer.evidence.write`. Both remain subject to VMMS and shared-auth approval.

```ts
{
  eventId: string;          // stable delivery id
  tripId: string;           // BMS-owned opaque trip id
  vmmsVehicleId: string;    // existing VMMS-sourced vehicle ID used by BMS availability/dispatch
  odometerKm: number;       // CS-verified closing reading
  completedAt: string;      // UTC ISO-8601
}
```

The proposed successful response is `202 Accepted` with a VMMS review identifier and pending state. The response confirms durable intake only, not VMMS Operations confirmation.

### BMS state distinction

- **BMS post-service:** Driver draft/submitted, pending CS verification, returned for correction, or CS-verified, according to the existing workflow.
- **BMS delivery:** queued, accepted by VMMS, or failed/retryable according to the outbox. Exact display labels and ownership are subject to review.

## Implementation sequence

1. Implement BMS-local Mobile capture, backend persistence/validation, and the CS review/return workflow without creating or sending Flow D events.
2. Add focused BMS tests for Driver entry/edit, assignment-based requiredness, CS review and return-for-correction, and offline persistence.
3. Confirm the BMS-facing endpoint, payload, service identity, audience, scope, response, and correction contract before implementing outbound delivery.
4. Implement the BMS outbox and authenticated client only after the approved endpoint and required service credentials/scopes are available.
5. Test BMS request construction, response handling, retries, and failure visibility against a contract-compatible integration environment.
6. Deploy outbound delivery only after the integration contract is approved and the receiving endpoint is available.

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
| `welinc-backend-bms` | Post-service persistence and assignment validation | Persist the value, require it for assigned VMMS vehicles, and support CS return/finalization |
| BMS CS web workflow | Post-service review | Display the submitted value and verify or return the record for correction |

Outbound event creation, the outbox, and delivery are not part of the current BMS-local implementation while the API contract is pending.

## Implementation gates

- The BMS-facing endpoint, payload, service identity, audience, scope, identifiers, validation rules, retention, and response contract are approved and available before delivery is enabled.
- Confirm CS verification is the required finalization gate before event creation.
- Confirm accepted reading validation bounds. Confirm the Flow D contract accepts the existing VMMS-sourced vehicle ID unchanged; do not add a separate mapping unless the contract requires one.
- Agree correction behavior after a reading has been delivered to VMMS.
- Add migrations and application code only in BMS-owned repositories.
