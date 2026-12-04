# Verify: Needs Reschedule Job Order exclusion · spec 0056

Tick an item only after it has been verified. VMMS remains read-only throughout.

## Backend behavior

- [x] Assignment and Job Order generation reject a Booking still marked `Needs Reschedule`.
- [x] Operations Job Order list, detail, totals, and distribution candidates omit affected Bookings.
- [x] Driver/helper Job Order feeds omit affected Bookings; the mobile app removes omitted rows on its next successful snapshot sync.
- [x] Incomplete or unconfirmed assignments are not exposed as eligible distribution work.
- [x] A rescheduled Booking can return through the normal complete assignment and Job Order path.
- [x] Existing records are preserved; unaffected Bookings and Job Orders retain their state.

## Web and regression

- [x] Operations Job Order display shows only eligible Booking records and counts.
- [x] Focused Dispatch and team Job Order tests pass (5 suites, 40 tests); full Dispatch suite passes (28 suites, 231 tests).
- [x] BMS web unit tests pass (53 tests); backend and web typechecks pass; Dispatch and web builds pass.
- [x] Existing Flow A status synchronization behavior remains intact, including the persistently Pending Job Order.
- [x] Local Dispatch readiness and browser homepage return HTTP 200; the frontend guard is served by the local app.
- [x] Existing affected Booking/Job Order rows were checked read-only and remain `Needs Reschedule` / `Pending`.
- [x] No VMMS source, API, database, documentation, or container is changed or restarted.
