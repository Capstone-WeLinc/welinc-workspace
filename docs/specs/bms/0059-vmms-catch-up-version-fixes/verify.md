# Verify: VMMMS catch-up version fixes · spec 0059

Tick an item only after it has been checked.

## Automated, 2026-12-05

- [x] Backend lint and dispatch typecheck, build and tests pass (255 Jest, 44 node tests).
- [x] Tests cover version 0, a higher stored version, and a status that arrived after the read began.

## Local database, 2026-12-05 (rolled back)

- [x] The new statement takes a different status and keeps the stored version.

## Local stack

- [x] With the dispatch service rebuilt, the catch-up succeeds against VMMMS (no `last_error`).
- [x] Guide Flow A test step 7: a status changed without A2 is fixed within 30 seconds and the trips are flagged.

Checked 2026-12-05 on the rebuilt service. Step 7 was simulated by editing the truck's status in the VMMMS database (then putting it back); impacts were checked in the database, not on screen.

On screen, 2026-12-05: after the same kind of change, Scheduling flagged the affected trips and Vehicle & Team Availability showed CAK 9043 Under Maintenance. After putting it back, availability no longer showed it and the flagged bookings stayed "Needs reschedule".
