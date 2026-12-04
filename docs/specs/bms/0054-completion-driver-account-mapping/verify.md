# Verify: completion driver account mapping - spec 0054

Checklist derived from [spec 0054 acceptance criteria](index.md).

## Dispatch internal endpoint

- [x] Confirm the endpoint requires the BMS internal service key.
- [x] Confirm malformed booking UUIDs are rejected.
- [x] Confirm confirmed assignments resolve to their linked driver user IDs.
- [x] Confirm an assignment without a driver returns no invented user ID.

## Completion seed

- [x] Confirm the completion seed requests mappings for assigned completed demo bookings in batches of no more than 1,000.
- [x] Confirm `submitted_by` uses the resolved assigned-driver account.
- [x] Confirm a missing driver account still triggers `ASSIGNED_DRIVER_REQUIRED_FOR_COMPLETION`.
- [x] Confirm no Auth accounts or `people.json` entries are created or changed.

## Checks run

- [x] Dispatch controller and team-booking tests: 25 passed.
- [x] Dispatch service typecheck and completion seed syntax check passed.
- [x] BMS demo contract tests: 14 passed.
- [x] Full `npm run seed` completed, including analytics projection; a follow-up run was idempotent.
