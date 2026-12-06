# Verify: dashboard today's jobs limit · spec 0064

Tick an item only after it has been checked.

## Automated, 2026-12-06

- [x] Unit tests (`tests-unit/dashboardLists.test.ts`): 10 or fewer are all shown; with more than 10 the list starts at the first job still to come; near the end of the day it is filled with the latest earlier jobs; the number can be changed.
- [x] Web CI sequence passes: `lint` (0 errors), `typecheck`, `test` (25 session and 58 unit tests) and `build:prod`.

## Local

- [x] The Operations dashboard loads with the change (no jobs today in the local data, so the "No jobs scheduled today" card shows).
- [x] The Admin dashboard loads with the change (also no jobs today locally).
- [ ] With more than 10 jobs today: the card lists 10, **View all (N)** shows the true total and opens Scheduling, and the **Jobs Today** figure shows the true total. Local data has at most 4 bookings a day, so this needs extra test bookings or staging.

## On staging, after the deploy

- [ ] Admin dashboard: Today's Jobs lists at most 10 and the View all button shows when there are more.
- [ ] Operations dashboard: the same, and the Assign button still works on an unassigned row.
- [ ] Customer Service dashboard looks unchanged.
