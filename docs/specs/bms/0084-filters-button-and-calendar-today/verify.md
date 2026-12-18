# Verify

Type check, lint (0 errors) and the 25 web tests pass; production build passes.

Checked in the local browser on 2026-12-18:

- [x] Month view has no Today button (Week and Day share the same toolbar code).
- [x] Operations Scheduling: Filters opens the panel under the button; ticking a status filters the list.
- [x] CS Bookings: choosing a date inside the panel filters the list, the button shows a count, the panel stays open.
- [ ] Week and Day views show no Today button (same toolbar code as Month; not opened).
- [x] Every other page opens the panel with the expected sections, ticking a status shows a count of 1 and Clear removes it and closes the panel, and Escape closes the panel: Operations Job Order and Vehicle Availability; CS Post Service, My Submissions and Booking Archive; Admin Bookings, Post Service, Approvals, Activity Logs, Crew Management, Booking Archive, Vehicle Availability and Scheduling.
- [ ] Not exercised: Approvals History (Decision) and Booking requests, the Drivers and Helpers tabs of Vehicle Availability, applying a Role, Action or date on Activity Logs and Booking Archive, keyboard reach of every option.
- [ ] Narrow phone screen: the panel fits and scrolls.
