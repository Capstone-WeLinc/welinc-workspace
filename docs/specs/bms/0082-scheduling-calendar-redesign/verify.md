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
