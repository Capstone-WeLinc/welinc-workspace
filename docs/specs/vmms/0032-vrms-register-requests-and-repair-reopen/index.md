# 0032. VRMS vehicle registration requests and repair reopening

**Status**: VMMS implementation complete; local migration and auth client grants applied; end-to-end acceptance and staging integration pending  
**Scope**: [Vehicles, garages, and fleet records](../../../scope/vmms/index.md#2-vehicles-garages-and-fleet-records) and VMMS repair integration

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## Summary

Complete the VMMS side of VRMS's vehicle registration request flow, allow a newer `STATUS_UPDATED` event to reopen a previously closed or cancelled VRMS ticket, and stop retrying permanent 4xx responses from the retirement decision sender.

## Behavior

### Vehicle registration requests

- Receive `POST /vmms/integrations/vrms/vehicle-register-requests` from service client `vrms`, audience `VMMS`, scope `vehicle.register.write`.
- Payload: `{ eventId, requestId, plateNumber, model, vmmsGarageId?, note?, requestedByName, occurredAt }`.
- Validate and persist requests idempotently. Reuse of an event or request ID with different content conflicts. A second pending request for a normalized plate returns 409.
- Display pending requests to Operations in Vehicles, with the submitted details and a link to register the truck. Keep a request pending until an Operations-created truck matches its plate; then mark it ready and show the linked vehicle.
- Service intake never creates or changes a vehicle.

### Repair reopening

- Accept `STATUS_UPDATED` with any open VRMS status for a previously `COMPLETED` or `CANCELLED` repair when its version and timestamp advance.
- Set the VMMS integration state back to `OPEN`, update the event version and snapshot, and set the active truck to `UNDER_REPAIR` in the same transaction.
- Continue rejecting reopen events for inactive/missing trucks, stale versions, invalid ticket identity, and invalid payloads. Exact event replay remains idempotent.

### Retirement decision delivery

- Any 2xx response succeeds.
- Any 4xx response is recorded as terminal delivery failure and is not automatically retried. Network errors, timeouts, and 5xx responses retain the existing exponential retry schedule.

### Seed preservation

- Keep VMMS seed behavior non-destructive for operational and integration data. The seed must not delete VRMS/BMS integration rows.

## Acceptance criteria

1. A valid registration request is durably stored and visible in the Operations vehicle workflow; replay with an identical payload is idempotent and conflicting reuse is rejected.
2. Only one pending request per normalized plate is accepted. Matching a newly registered vehicle transitions the request to ready and links it.
3. The registration endpoint enforces service token type, audience, client, and dedicated scope, validates input, and never creates vehicles itself.
4. A valid later `STATUS_UPDATED` event with an open status reopens a closed/cancelled repair and restores vehicle `UNDER_REPAIR`; invalid or stale events do not mutate state.
5. Retirement-decision 4xx responses are terminal; 2xx succeeds; retryable failures retain exponential backoff.
6. VMMS seed source does not delete integration rows; its verification note accurately describes that behavior.
7. Shared auth grants and the shared integration checklist remain external dependencies and are not edited here.

## Affected repositories

- `welinc-backend-vmms`: receiver, persistence, migration, reopen handling and decision retry classification.
- `welinc-web-vmms`: Operations registration-request queue and vehicle matching workflow.
- No shared auth, VRMS, BMS, analytics, portal, or mobile changes.

## Delivery status

Implementation and verification status are tracked in [verify.md](verify.md).
