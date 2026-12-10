# 0054. Extension request cancellation and mobile due odometer

**Status**: Implemented in code; database migration and runtime acceptance pending
**Scope**: [Maintenance scheduling and extensions](../../scope/vmms/index.md#3-maintenance-scheduling)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Let the assigned Mechanic cancel their own pending schedule extension request from the mobile work-order details. Preserve the request and append a cancellation audit event. Replace the mobile schedule details for odometer reading, interval, and buffer distance with one canonical due-odometer row.

## Behavior

- Only the assigned Mechanic who created an extension request may cancel it, and only while it is `PENDING`.
- Cancellation changes the request status to `CANCELLED`; it does not delete the request or change the schedule's due date or status.
- Record the cancellation as an append-only extension audit event with the acting Mechanic and timestamp.
- A cancelled request no longer blocks another pending request. It remains part of the schedule's two-request lifetime limit and stays visible in history.
- The mobile screen offers cancellation only for the current Mechanic's pending request and confirms before sending the action.
- The assigned Mechanic's mobile extension form submits a reason only. Operations chooses the new due date when approving the request.
- The mobile schedule details omit `Odometer reading (km)`, `Interval (km)`, and `Buffer distance (km)`. Show one `Due odometer (km)` value, derived using the VMMS schedule rule: starting reference reading (falling back to odometer reading) plus a positive odometer interval. Show `N/A` when the schedule has no odometer due target.
- Time-triggered mobile schedule details show the canonical `Due date`; odometer-triggered schedules show the `Due odometer (km)` instead.

## Acceptance criteria

1. The assigned Mechanic can cancel their own pending extension request from mobile after confirmation.
2. A different user, an unassigned Mechanic, or a request creator cannot cancel a request after it has been reviewed.
3. Cancellation retains the request with `CANCELLED` status and creates an immutable audit event; it does not change the schedule dates or status.
4. A cancelled request frees the pending-request slot but remains counted toward the existing two-request lifetime limit.
5. Mobile history identifies the request status and exposes cancel only for the current user's pending request.
6. Mobile work-order details replace odometer reading, interval, and buffer distance with the canonical due odometer.
7. The mobile extension form does not collect a due date; the assigned Mechanic submits only the reason for requesting more time. Operations sets a valid new due date when approving.
8. Time-triggered work-order details display the backend's canonical due date.

## Affected repositories

- `welinc-backend-vmms`: add the assigned-requester cancellation route, retained status, audit event, and migration.
- `welinc-web-vmms`: let Operations set the new due date before approving.
- `welinc-mobile-vrms_vmms`: submit reason-only requests, confirm/call cancellation, and display the canonical due odometer.
- No shared service, gateway, or other system API changes.

