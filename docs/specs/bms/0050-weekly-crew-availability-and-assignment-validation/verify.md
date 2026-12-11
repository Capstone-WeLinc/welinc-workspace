# Verify: Weekly crew availability and assignment validation · spec 0050

Steps derived from [spec 0050 acceptance criteria](index.md). Tick only what was actually checked.

## Verified locally (2026-12-03)

- [x] Dispatch and Web typechecks/builds pass; focused Dispatch availability (35 tests) and leave/notification (44 tests) suites and Web unit tests (52 tests) pass.
- [x] Relationship review confirmed Auth `userId` links to existing Driver/Helper records; availability uses `crewType` + `crewId` and does not add a duplicate identity.
- [x] Dispatch migration and persistence are implemented; focused availability tests cover per-person weekday schedules and assignment eligibility.
- [x] Approved-leave/assignment conflict detection and Operations notification tests pass.
- [x] Notification tests cover an emergency conflict immediately on filing and planned-leave conflicts after Admin approval, including booking, crew role/status, and the Scheduling link.
- [x] Web availability cards/details show weekdays and selected-date status; the shared date picker is used.
- [x] The demo crew seed writes varied schedules only when absent; repeated seeding preserves saved schedules.
- [x] Shared Scheduling and Job Order conflict UI typechecks/builds; affected assignments remain in place until Operations reassigns.
- [ ] Mobile typecheck/build and authenticated mobile-to-Dispatch-to-Web schedule synchronization still need an end-to-end confirmation.
- [ ] Authenticated browser verification of the shared Scheduling warning, reassignment action, and warning clearing after save remains pending.

## Local workflow

- [ ] As a Driver, save a weekly schedule, leave the screen, reopen it, and confirm the server-saved weekdays are displayed. Confirm Edit is required before changes and save feedback follows the result.
- [ ] Submit a leave request from mobile; confirm My Leave Requests retains its details and status after submission, and shows `Waiting to sync` while offline.
- [ ] Repeat as a Helper and confirm the Helper's schedule is independent from the Driver's.
- [ ] Attempt to access or change another person's schedule through the UI and backend; confirm it is denied.
- [ ] Save schedules with different weekday combinations. Select matching and non-matching dates in Vehicle & Team Availability and confirm dynamic statuses and reasons.
- [ ] Run the development crew seed and confirm demo schedules appear in cards and details without replacing previously saved schedules.
- [ ] Submit a leave request and confirm pending status does not block assignment. Reject it and confirm it remains non-blocking; approve a date range and confirm covered assignments are blocked even on normally available weekdays.
- [ ] Attempt assignment with an unavailable Driver, unavailable Helper, and both unavailable; confirm save is rejected and the message identifies each person and reason.
- [ ] Attempt assignments with an existing overlapping personnel booking and a conflicting truck booking; confirm each is blocked. Confirm a non-overlapping interval remains eligible when interval data exists.
- [ ] Change the booking service date and selected Driver/Helper; confirm eligibility refreshes. Submit a direct backend request with an ineligible selection and confirm the backend rejects it.
- [ ] Change a person's weekly schedule after a future assignment is confirmed; confirm the assignment remains unchanged and is flagged for Operations review.
- [ ] Approve leave overlapping an assigned booking; confirm the booking remains assigned but shows the affected crew and a reassignment warning in list, calendar, details, and Job Order. Reassign the crew and confirm the warning clears and the Job Order PDF is available.
- [ ] Confirm the existing card layout and relevant employee, role, contact, license, truck, status, and View details information remain intact.

## Regression

- [ ] Mobile and web use the same persisted availability source; seeded schedules are limited to known demo crew and never override saved availability.
- [ ] Existing authentication and personnel identifiers/relationships are unchanged.
- [ ] Existing booking, leave, and vehicle workflows continue to work.
- [ ] No existing confirmed booking is cancelled or modified as a side effect of a weekly schedule change.

## Admin leave decision notes (checked locally)

- [x] Web typecheck and targeted ESLint pass.
- [x] Booking service `approvals.crew.spec.ts`: 7 tests pass, including forwarding an Admin approval note to Dispatch.
- [x] Dispatch service `crew-leave.spec.ts`: 33 tests pass, including saving a decision note and audit reason.
- [x] Visual verification in a browser.
