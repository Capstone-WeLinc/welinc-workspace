# Verify: Needs Reschedule notice and direct reschedule · spec 0067

Tick an item only after it has been checked.

## Automated

- [x] Backend lint, typecheck, build and tests pass (the CI script runs gateway, booking, dispatch, completion and analytics projection).
- [x] Web lint, typecheck, tests and production build pass.
- [x] Unit tests cover the email's once-only rule and text, each check of the direct reschedule, the refusal on assign, confirm and Job Order creation, and Flow A passing the cause.

## Local stack, 2026-12-07 (three made up bookings, removed afterwards; the booking service ran with no mail password, so emails stayed in the queue and nothing was sent)

- [x] Flagging two assigned bookings (one under repair, one under maintenance) queued one "We need to reschedule" email each, naming the cause in plain words. The booking that was already flagged got none.
- [x] The same flag call again queued nothing and changed nothing.
- [x] The email text asks for a reply with dates and shows no ticket number, cost or repair detail.
- [x] Operations side: assigning a real flagged booking is refused with 409 and the reason (read-only call to the validate step).
- [x] Customer Support, in the browser: the dialog on a flagged booking says the date takes effect right away with no Admin approval, the button reads **Reschedule now** and is off until the date changes, and past dates are greyed out.
- [x] Customer Support, in the browser: **Reschedule now** with a new date moved the booking to `Rescheduled` on that date, wrote the `rescheduled_direct` audit entry with old date, new date and reason, queued the "rescheduled" customer email, sent Operations "Rescheduled booking needs team assignment", and dispatch received the event.
- [x] A normal (not flagged) booking still shows "Only the booking date can be changed." and **Save date**, which sends a request for Admin approval.

## Second local run, 2026-12-07, real sign ins through the gateway (six made up bookings, removed afterwards; mail password blank again, nothing sent)

- [x] As Customer Support, the direct route refused: no date, an impossible date, a past date and the booking's current date (400 each), a reason over 500 characters (400), a booking with a pending request (409), a booking already distributed (409), a booking that is not flagged (409), an unknown booking (404). None of those bookings changed or emailed anyone.
- [x] As Operations, the route answers 403.
- [x] As Admin, the route answers 403. (The first run allowed Admin and it moved a booking; Admin was then removed from the route and this was checked again on the rebuilt service. A unit test now fixes the role list to Customer Support only.)
- [x] As Customer Support, the route moved another; Operations then assigned it for the new date through the real assign route, the assignment confirmed, the booking became Assigned, and a Job Order was created.
- [x] Flagging that booking again queued a new "We need to reschedule" email.
- [x] The Operations bell showed "Rescheduled booking needs team assignment" for both rescheduled bookings, and the Activity Log line "Rescheduled booking flagged for a truck problem" was recorded.

## Still to check

- [ ] The email as rendered in a mail client (only the queued text was read).
- [ ] Staging, with the real mail settings.
