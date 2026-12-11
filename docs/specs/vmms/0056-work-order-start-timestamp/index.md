# 0056. Work-order start timestamp

**Status**: Implemented in code; database migration and integrated acceptance pending  
**Scope**: Record and display the first time a VMMS work order enters active work

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Persist the timestamp when an assigned Mechanic starts a work order, and show it in VMMS work-order details and Maintenance Logs. Use the server timestamp so web, mobile, and log views show the same event.

## Behavior

- When the work-order `START` action succeeds, set `startedAt` to the current server time if it has not already been recorded.
- Keep the first successful start time if the work is returned, rejected, or resumed and started again.
- Do not set `startedAt` when a schedule is created, becomes due/overdue, or is edited.
- Expose `startedAt` through VMMS schedule responses. Existing schedules remain null; do not infer a start time from status or `updatedAt`.
- Show a localized “Started at” value in web work-order details, Maintenance Logs details, and VMMS mobile work-order details. Show “Not started” when no start event has been recorded.
- Keep `startedAt` read-only. Existing role and assignment checks remain in force.

## Acceptance criteria

1. A successful `START` action records the server timestamp once.
2. Repeated start cycles after return/rejection retain the first timestamp.
3. Schedule creation and other workflow actions do not populate the timestamp.
4. Web work-order details, Maintenance Logs, and VMMS mobile details show the same timestamp or “Not started”.
5. Existing schedules without a recorded start remain valid and display “Not started”.

## Affected repositories

- `welinc-backend-vmms`: add the nullable schedule field, migration, persistence on `START`, and response field.
- `welinc-web-vmms`: display the value in work-order and Maintenance Logs details.
- `welinc-mobile-vrms_vmms`: display the value in VMMS work-order details.
- No shared service, gateway, BMS, or VRMS contract changes.

## Implementation status

- Implemented: backend persists the first successful start timestamp and includes it in schedule responses.
- Implemented: web Maintenance Logs and work-order details display Manila-local start time or “Not started”.
- Implemented: mobile sync persists the field in its local schedule cache and work-order details display Manila-local start time or “Not started”.
- Added: backend PostgreSQL and mobile SQLite migrations. Existing records remain null.

## Verification status

- Passed: backend `npm run build`.
- Passed: web `npm run build`.
- Passed: mobile `npx tsc --noEmit`.
- Pending: apply migrations in the deployed database and verify the timestamp through the integrated web and mobile workflows.
- Not run: automated tests or device/browser acceptance.

