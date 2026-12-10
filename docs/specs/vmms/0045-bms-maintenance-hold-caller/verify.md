# Verify: VMMS BMS maintenance-hold caller

Local-only verification plan. Never edit shared-auth grants or deploy as part of local checks.

## Reads and reservation

- [ ] Verify B1 returns the upcoming trip summary and B2 returns conflicts for the selected inclusive date range.
- [ ] Verify B2 does not create a hold and a B3 conflict blocks schedule creation/movement.
- [ ] Verify B3 includes the active VMMS vehicle UUID, plate, schedule ID, and stable hold request ID.
- [ ] Verify the hold ends on the time-based due date or odometer estimated due date; with no odometer estimate, it covers only the start date.
- [ ] Verify Operations sees the conflicts returned by B2/B3 before confirming the schedule operation.

## Commit, move, release, cancellation

- [ ] Verify schedule create obtains B3 before database persistence and queues B5 if persistence fails.
- [ ] Verify schedule create queues B4 after commit, retries transient errors, and preserves delivery order.
- [ ] Verify schedule movement creates a same-schedule B3 hold, keeps the former block until replacement B4 succeeds, and handles conflict without altering the old schedule.
- [ ] Verify Operations cancellation approval queues B6; a pending/rejected request does not release the block.
- [ ] Verify B6 event versions increase per work order and duplicate delivery is idempotent.

## Expiry, recovery, and access

- [ ] Verify B4 `HOLD_EXPIRED` triggers a new B3 request and confirm.
- [ ] Verify a conflict during reacquisition leaves the schedule intact and exposes `Needs date check` to Operations.
- [ ] Verify authorization rejects missing scope, wrong audience/client, and user JWTs.
- [ ] Verify no BMS response mutates VMMS schedule, vehicle status, or odometer.
- [ ] Run the joint BMS/VMMS acceptance scenarios only after the shared-auth grants and gateway routes are deployed in an authorized environment.
