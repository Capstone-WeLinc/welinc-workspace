# Verify: Flow A reschedule status synchronization · spec 0055

Tick an item only after it has been verified. VMMMS remains read-only throughout.

## Backend and persistence

- [x] Flow A marks only an affected confirmed booking `Needs Reschedule` through the booking service's authenticated internal API.
- [x] The booking status and version persist through the booking service update; the internal update does not trigger approval, assignment, cancellation, or customer-email workflows.
- [x] A matching Job Order changes to persisted `Pending` in the dispatch database while retaining the correct `bookingUuid` relationship.
- [x] An unaffected booking, Job Order, discrepancy flag, Job Order `needsUpdate` flag, and assignment remain unchanged.
- [x] Duplicate events and repeated reconciliation are idempotent and do not duplicate Operations or Customer Support notifications.
- [x] Clearing a VMMMS impact after the truck becomes available leaves Booking `Needs Reschedule` and Job Order `Pending` until staff resolve them.
- [x] `expectedBackAt`, the seven-Manila-calendar-day fallback, and deactivated/deleted truck detection retain their existing behavior.

## BMS interfaces

- [x] Operations Scheduling displays and filters the affected booking as `Needs Reschedule` without treating its assignment as unassigned.
- [x] Customer Support Bookings displays the same persisted status, and the status filter/list/count include it.
- [x] Operations Job Orders displays the linked order as `Pending`; unrelated statuses are unchanged.
- [x] Existing Booking change-request actions accept `Needs Reschedule` bookings for staff resolution.

## Boundaries and regression

- [x] Backend suites cover Flow A detection, affected/unaffected updates, duplicate/recovery behavior, booking status guards, and status list/search support.
- [x] Focused web tests cover Operations Scheduling, Customer Support Bookings, and Job Order status display/filtering.
- [x] Relevant backend and web typecheck/build checks pass.
- [x] `bms-vmms-integration.md` describes the persisted statuses and their recovery behavior accurately.
- [x] No VMMMS file, API, configuration, database, migration, seeder, documentation, container, or service was modified or restarted.

Verification used isolated backend test doubles and mocked browser APIs; the running BMS database was checked ready, and no existing Booking or Job Order record was changed for testing.
