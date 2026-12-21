# 0056. Rationale: exclude Needs Reschedule bookings from Job Orders

Decision record for [index.md](index.md).

## Decision 1: Booking status remains authoritative

Dispatch must read Booking status from the Booking service. It must not infer eligibility only from a VMMMS impact record, because the impact can clear while staff still need to resolve the persistent `Needs Reschedule` status.

## Decision 2: hide, do not delete

An existing Job Order and its assignment remain stored for traceability. All user-facing Job Order lists and driver/helper feeds filter out a Booking while its status is `Needs Reschedule`. The existing Flow A rule keeps its Job Order `Pending`; the exclusion prevents distribution and presentation without destructive database edits.

## Decision 3: distribution requires a valid assignment and Booking state

Use the existing Dispatch completeness rules for confirmed assignment, dispatch time, helpers, and required in-house crew/vehicle/garage fields. Also verify the authoritative Booking remains eligible before surfacing the Job Order to Operations or the team. Assignment confirmation is the normal point that allows a rescheduled Booking to return to the Job Order flow.

## Boundaries (original change)

No schema migration or direct Booking database access is needed. No records are deleted, and no VMMMS repository, API, database, documentation, or container is changed.

## Amendment decisions (2026-12-16)

### Decision 4: try another truck before moving the date

A flagged booking is flagged because of our truck, not the customer's choice. Moving the customer's date is the costly outcome, so a replacement of the same type goes first. Operations picks it; automatic assignment is not introduced because crew and vehicle choice is Operations' job.

### Decision 5: a new date always goes through Admin

Spec 0067 let Customer Support move the date directly for a truck problem. The new rule is that Admin approval is never bypassed when a date changes, so the direct route is withdrawn for these bookings. The date and status stay unchanged until Admin decides, so Booking and Scheduling cannot disagree while a request is pending.

### Decision 6: reuse the Admin Approval path

Submit, approve, reject, the single pending request rule and `rescheduleUpdate` already exist and are what the pre-trip hold uses. The amendment reuses them and adds only the reassignment step and the extra request details.


### Decision 7: one note, chosen by what Operations can do

The truck reason and "CS needs to reschedule" were shown together, which is wrong while a replacement truck exists. The note now says why the truck is out when Operations can act, and hands the booking to CS only when it cannot. A truck change also tells the crew, because the people driving it need the plate.
