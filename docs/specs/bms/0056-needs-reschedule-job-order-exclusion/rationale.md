# 0056. Rationale: exclude Needs Reschedule bookings from Job Orders

Decision record for [index.md](index.md).

## Decision 1: Booking status remains authoritative

Dispatch must read Booking status from the Booking service. It must not infer eligibility only from a VMMS impact record, because the impact can clear while staff still need to resolve the persistent `Needs Reschedule` status.

## Decision 2: hide, do not delete

An existing Job Order and its assignment remain stored for traceability. All user-facing Job Order lists and driver/helper feeds filter out a Booking while its status is `Needs Reschedule`. The existing Flow A rule keeps its Job Order `Pending`; the exclusion prevents distribution and presentation without destructive database edits.

## Decision 3: distribution requires a valid assignment and Booking state

Use the existing Dispatch completeness rules for confirmed assignment, dispatch time, helpers, and required in-house crew/vehicle/garage fields. Also verify the authoritative Booking remains eligible before surfacing the Job Order to Operations or the team. Assignment confirmation is the normal point that allows a rescheduled Booking to return to the Job Order flow.

## Boundaries

No schema migration or direct Booking database access is needed. No records are deleted, and no VMMS repository, API, database, documentation, or container is changed.
