# Post-service shows completed bookings again

Status: merged

The CS and Admin Post-Service pages showed no records: a driver's submission marks the booking Completed, and dispatch's post-service readiness check only accepted Assigned, Confirmed or Scheduled. BMS dispatch service only.

## Behavior

- A Completed booking with a distributed job order and a complete assignment is ready for post-service.
- Needs Reschedule and Cancelled bookings stay out, as spec 0056 requires.
- Job order display and distribution rules are unchanged.
