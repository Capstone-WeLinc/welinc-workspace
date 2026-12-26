# 0082: Checklist

## Automated

- [x] `npm run typecheck`
- [x] `npm run lint` (warnings only, no errors)
- [x] `npm run test:unit`, including the new `scheduleCalendar.logic.test.ts`
- [x] `npm run test:session`
- [x] `vite build` in the web container
- [x] `npm run build:prod` with the CI values

## Web (local, Operations account)

- [x] Month, Week and Day render, with no page errors
- [x] View all opens; its Month switch lists the month
- [x] A row opens the booking popup on top; View opens the schedule details on top of that
- [x] Esc closes the popups one at a time
- [ ] × , Close and backdrop click
- [ ] Assign and Edit from the booking popup (no unassigned booking in local data)
- [ ] Today's bookings with entries, and "Showing 10 of N"
- [ ] "+N more bookings" in Day view
- [ ] Status checkboxes and search
- [ ] Keyboard only pass (Tab order, selector, table)
- [ ] Narrow screen
- [ ] Admin account (no Assign or Edit)
- [x] (2026-12-20) In Transit in the Status card: count and checkbox, blue booking card on its day, and the started-trip booking left Assigned (real start-trip calls as the driver, fresh browser). Test data restored afterwards.

## Operations calendar: no truck maintenance (2026-12-21)

Web type check, lint and build were clean. Browser checks on 2026-12-22 (headless Chrome, local stack). The local database has no confirmed maintenance, so a maintenance block was fed to the page by changing the `maintenance-blocks` answer in the browser.

- [x] As Operations, with a truck that has confirmed VMMMS maintenance (fed in as above): Month, Week and Day show no "<plate> maintenance" block and no Under Repair or Under Maintenance text.
- [x] As Admin, the same maintenance block still shows in all three views.
- [ ] As Operations, Maintenance to review still lists the maintenance, and assigning that truck on a blocked date is still refused.
- [ ] A booking flagged Needs reschedule still shows its reason.

## View all restyle (2026-12-26)

- [x] Local browser, as Operations: header, controls and table match the mockup; a status chip updates rows and count; closes with ×, Close, Esc and backdrop
- [ ] Phone width: the Status column needs a sideways scroll
- [x] Web `lint`, `typecheck`, `test`, `build:prod` (2026-12-26)
