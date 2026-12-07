# Rationale · spec 0067

## Context

Found while testing spec 0057 on 2026-12-07. The user asked for three things: block Operations on a flagged booking, tell the customer, and let Customer Support reschedule without waiting.

## Decisions

**Customer Support reschedules directly, with no Admin approval.** The approval step exists to check changes the customer or staff ask for. Here the company's own truck problem forced the change, and the flag proves it. Waiting for approval delays a customer who is already waiting. Admins can already change a date directly, so this extends a path BMS already has, for this one status. It stays accountable through the audit entry and the customer email. The user chose this over keeping approval.

**Only for `Needs Reschedule`.** Every other booking keeps the request and approval flow, so the shortcut cannot be used to skip approval in general.

**Customer Support only, not Admin.** The user asked for Customer Support to reschedule flagged bookings. Admin was first allowed on the route as an extra, and was removed on 2026-12-07. Admin loses nothing: Admin can already change a booking's date directly on the Admin Booking page.

**Same effects as an approved request, shared code.** A second copy would drift. Dispatch already reacts to `BOOKING_RESCHEDULE_APPROVED`, so using the same event keeps the old assignment and Job Order handled the same way.

**The customer is emailed automatically.** The user decided no Customer Support review is needed. The text is generic so there is little to review.

**The customer replies by email (Option A).** The tracking page was removed (spec 0065) and customers have no sign-in, so a date picker for them would need a public page, a secure link and abuse limits. Replying to the email needs none of that, and Customer Support already works from the support inbox. Option B can follow if replies prove slow.

**Generic reason only.** The customer needs to know why, not the repair's ticket, cost or notes.

**One email per flagging.** Sent only for bookings whose status changed in that call, so Flow A's repeated checks and retries cannot send twice.

**Operations lock-out was already built, so it is tested, not rebuilt.** Checked on 2026-12-07: every route Operations uses to change a flagged booking's team already refused. Only the Job Order wording differed. Tests were added so the refusal cannot be removed by accident.

**The cause comes from Flow A's impact record.** It already stores UNDER_REPAIR or UNDER_MAINTENANCE (or a lifecycle change) for each booking, so dispatch passes it along. unavailable covers retired or deleted trucks and any missing cause.
