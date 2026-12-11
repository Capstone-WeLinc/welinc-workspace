# Verify

## API and automated
- [x] Backend `lint:ci`, `typecheck`, `build`, `test`
- [x] Unit tests for B3, B4, B5 and the assignment refusal (`maintenance.spec.ts`)
- [x] Unit tests for flagging on confirm and for B6
- [x] Local run of the service code on real databases (2026-12-09): B2, B3, assignment refused during the hold, B4 flags the booking and Job Order and notifies both roles, B6 removes the flag. The HTTP routes were not called
- [ ] B1 to B6 called with a real `vmms` token (the scopes aren't granted yet)

## Database
- [x] Migration and lock query run on a throwaway local database
- [x] Hold and assignment raced against the local database (2026-12-09): the hold waited for a slow trip write; 20 simultaneous tries, none written despite a hold
- [x] Release, expiry and move on the local database (2026-12-09)

## Web
- [x] `lint`, `typecheck`, `vitest`, `vite build`
- [x] Local browser (2026-12-09): calendar label, Customer Support clash message and bell, Job Order hidden
- [ ] Assignment refusal seen on the Operations assign screen

## Schedule feed and review (2026-12-11)
- [x] Backend `lint:ci`, `typecheck`, `build`, `test`; web `lint`, `typecheck`, `test`, `build:prod`
- [x] Unit tests: pending block, approve, reject keeps the block, move, cancel, old version, failed read, VMMS item mapping (`schedule-feed.spec.ts`)
- [x] Local, test schedules: Operations refused a truck on a pending date (409, nothing saved)
- [x] Local: Admin approved a schedule clashing with a booked trip; trip flagged, booking `Needs Reschedule`, Operations and Customer Support notified
- [x] Local: Operations rejected a schedule; it stayed pending with the reason shown
- [x] Unit test: the feed is read with a `fleet.read` token, never `maintenance.schedule.read` (`vmms-fleet.provider.spec.ts`)
- [ ] Reading VMMS's real feed, with its pages, with the `fleet.read` token
- [ ] Out-of-date warning on the Scheduling page
- [ ] Customer email on approval
