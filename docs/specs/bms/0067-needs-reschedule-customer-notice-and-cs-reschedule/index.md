# Needs Reschedule: tell the customer, and let Customer Support reschedule directly

Status: merged. Section 3 (direct reschedule) is withdrawn by the [0056 amendment](../0056-needs-reschedule-job-order-exclusion/index.md#amendment-reassign-a-truck-first-then-request-a-new-date): a new date always needs Admin approval. Follows [spec 0055](../0055-flow-a-reschedule-status-sync/index.md), [0056](../0056-needs-reschedule-job-order-exclusion/index.md) and [0060](../0060-one-needs-reschedule-in-scheduling/index.md).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms` (booking service and dispatch service, no migration) and `welinc-web-bms` (Customer Support Bookings). `welinc-mobile-bms` is not changed.

## Problem

When a truck goes under repair or maintenance, Flow A flags its bookings **Needs Reschedule**. Two gaps remained:

1. The customer is never told. Spec 0055 forbids customer emails on this flag.
2. Customer Support can only reschedule through a request that an Admin must approve. The company caused this change, not the customer, so the wait has no purpose.

Operations was already blocked from changing a flagged booking (spec 0060 on the web, and the server refuses to assign it). That is checked again below, not rebuilt.

## What it does

### 1. Operations cannot touch a flagged booking (already built, now tested)

While a booking is `Needs Reschedule`, assigning it (vehicle, driver, helpers, time, garage), confirming or retrying an assignment, and creating its Job Order all refuse with 409 `Booking needs to be rescheduled before it can receive a Job Order`. The assign, validate and confirm steps already did; creating a Job Order now gives the same wording instead of "Only assigned bookings can have a job order". Tests now cover assign, confirm and Job Order creation. Admin can still release an assignment, which only removes the crew.

### 2. The customer is emailed once

When a booking first becomes `Needs Reschedule`, BMS emails the customer:

- Subject: `We need to reschedule your booking (<booking no>)`, status "Needs a new date".
- Says the truck planned for the trip on the service date is under repair, under maintenance, or unavailable, and that the booking needs a new date.
- Asks the customer to reply with the dates that suit them. Replies go to the support address BMS emails already use (`replyTo`).
- Gives no ticket number, cost, plate or repair detail. The cause comes from Flow A's impact record: `UNDER_REPAIR` says "under repair", `UNDER_MAINTENANCE` says "under maintenance", anything else (a retired or deleted truck, or no cause) says "unavailable".
- No review step: it sends automatically.

It is sent only for bookings whose status changed in that call, so Flow A's repeated checks add nothing, and a booking that was already flagged is not emailed. A booking that is rescheduled and flagged again is a new impact and gets a new email. A failed email never undoes the flag. Customer Support still gets the in-app notice from Flow A (spec 0055).

### 3. Customer Support reschedules directly

New route `POST /booking/:id/reschedule-flagged` `{ date, reason? }`, role Customer Support only (Admin and Operations get 403), and only while the booking is `Needs Reschedule`.

- The date must be a real calendar date, today or later in Manila, and not the booking's current date.
- 409 if the booking has a pending reschedule or cancellation request, is already distributed, or changed while the request ran. 409 if the booking is not `Needs Reschedule`: every other booking still uses the request and Admin approval.
- It applies the same booking update as approving a reschedule request (`rescheduleUpdate`, shared with the approval path): status `Rescheduled`, new date, `operationalHold` off, assignment reference cleared, version up. It sends the same `BOOKING_RESCHEDULE_APPROVED` event, so dispatch clears the old assignment as it does today.
- It writes an audit entry (`rescheduled_direct`: who, old date, new date, reason) and an Activity Log line ("Rescheduled booking flagged for a truck problem"), sends the in-app "rescheduled" notices (Operations is told the booking needs a team), and sends the customer the existing "Your booking has been rescheduled" email.
- Afterwards the booking is back in the normal flow: Operations can assign it for the new date, and a Job Order can be made (spec 0056).

## Screens

- **Customer Support Bookings:** the existing **Reschedule** action. For a `Needs Reschedule` booking the dialog says the date takes effect right away with no Admin approval and the customer is emailed, and the button reads **Reschedule now**. It calls the new route and shows "Booking rescheduled". For every other booking the dialog and button are unchanged and still send a request.
- **Admin:** no change. Admin already changes a booking's date directly on the Admin Booking page; the new route is not open to Admin.
- **Operations:** unchanged (spec 0060).

## Changes to earlier specs

- Spec 0055: the "no customer email" rule (criterion 5) no longer applies to the one email in section 2. Everything else in 0055 stands. A pointer to this spec is added there.

## Not in this change

- A page where the customer picks a date themselves (Option B). To decide after Option A has run.
- Any change to when a booking is flagged (still Flow A).
- Restoring the booking when the truck is fixed (it stays `Needs Reschedule`, spec 0055).

## Testing

- Unit tests: the email text and cause wording; the once-only and already-flagged rules and a failed email (`mark-needs-reschedule.spec.ts`, `needs-reschedule-email.spec.ts`); every check of the direct reschedule (`reschedule-flagged.spec.ts`); dispatch refusal on assign, confirm and Job Order creation (`job-order-eligibility.spec.ts`); Flow A passing the cause (`vmms-flow-a.service.spec.ts`).
- Live checks: [verify.md](verify.md).

## Deploy notes

No migration and no new setting. Deploy booking and dispatch together: dispatch now passes each booking's cause to the booking service (an older booking service ignores it; an older dispatch makes the email say "unavailable").
