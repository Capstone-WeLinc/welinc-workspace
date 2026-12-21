# Verify: Needs Reschedule Job Order exclusion · spec 0056

Tick an item only after it has been verified. VMMMS remains read-only throughout.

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
- [x] No VMMMS source, API, database, documentation, or container is changed or restarted.

## Amendment: reassign first, then request a new date (not built; tick when verified)

- [x] Operations reassigns an `AVAILABLE` truck of the customer's original type; date and details are kept and no approval is requested. (unit tests)
- [x] A truck of another type, under repair or maintenance, or already booked that day cannot be chosen. (unit tests)
- [x] With no replacement, Customer Support's request shows in Admin Approval with booking, customer, original and proposed date, reason and truck details.
- [x] The booking date and status do not change on submission; a second request is refused while one is pending (refusal not re-checked in the browser).
- [x] Approval sets the new date and `Rescheduled`, and the booking shows in Operations Scheduling.
- [x] Rejection keeps the original date, records decision and reason, notifies Customer Support, and keeps the booking out of Job Orders.
- [x] Customer Support can submit another date after a rejection.
- [x] `reschedule-flagged` no longer moves a truck-problem booking without approval, and the 0067 text and button match. (unit tests)
- [x] Booking, Scheduling and Job Order flows for other bookings still pass their tests (dispatch 39 suites / 333 tests, booking 21 suites, web 25 tests).
- [x] Local browser check of Operations **Replace truck** and Customer Support **Send for approval** through Admin approval (booking flagged by hand).
- [x] Browser check of an Admin rejection and a second request after it.
- [x] A flag raised by Flow A itself (truck set to Under Repair in VMMMS), then Replace truck in the browser: not flagged again.


## Crew notice and Scheduling note

- [x] Replace truck sends the driver and helpers `Your truck was replaced` with both plates. (browser check)
- [x] No note under the status badge; the Action Menu shows only the truck reason when a replacement exists. (browser check)
- [x] With no replacement, the Action Menu shows only the CS reschedule note and no Replace truck. (browser check with the fleet list faked as all unavailable)
