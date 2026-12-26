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

Records of the Approve and Reject build. The approve and reject items are superseded by the section below.

- [x] Backend `lint:ci`, `typecheck`, `build`, `test`; web `lint`, `typecheck`, `test`, `build:prod`
- [x] Unit tests: pending block, approve, reject keeps the block, move, cancel, old version, failed read, VMMMS item mapping (`schedule-feed.spec.ts`)
- [x] Local, test schedules: Operations refused a truck on a pending date (409, nothing saved)
- [x] Local: Admin approved a schedule clashing with a booked trip; trip flagged, booking `Needs Reschedule`, Operations and Customer Support notified
- [x] Local: Operations rejected a schedule; it stayed pending with the reason shown
- [x] BMS consumer requests `maintenance.schedule.read` for the VMMMS schedule feed (`vmms-fleet.provider.ts`, restored 2026-12-16; unit test)
- [x] Read VMMMS's real feed, including all pages, with the `maintenance.schedule.read` token (2026-12-16, local: 245 schedules over 3 pages; `fleet.read` gets 403. Read by script; the BMS poll itself is still switched off)
- [ ] Out-of-date warning on the Scheduling page
- [ ] Customer email on approval

## Acknowledge and resolution (2026-12-16, not yet built)

- [ ] Ingest blocks the truck and flags every overlapping trip with no user action
- [ ] Operations and Customer Support notified; with no overlap, the schedule still blocks and shows no trips
- [ ] Only Acknowledge is offered; approve and reject routes are gone; Admin can't acknowledge
- [ ] Acknowledge records user, time and version; block, booking, Job Order and conflict unchanged; nothing sent to VMMMS
- [ ] An acknowledged schedule with an open trip stays listed
- [ ] Reassigning to another truck resolves the trip and keeps the block
- [ ] With no replacement truck, the trip waits for Customer Support; after the new date, assigning resolves it
- [ ] A moved schedule moves the block, re-checks both dates and needs a new acknowledgment
- [ ] Cancelled, completed, deleted and `DONE` versions release the block and clear their conflicts
- [ ] A repeated or older version changes nothing; a failed read keeps blocks and shows the out-of-date warning
- [ ] Existing pending, approved and rejected schedules carry over as described
- [ ] VMMMS saves a schedule with BMS stopped
- [ ] Backend and web checks pass

## Acknowledge and resolution (2026-12-17)

Unit tests pass (`schedule-feed.spec.ts`). Run locally on 2026-12-17 against the local VMMMS feed (10 schedules read), with one test block pointed at a booked trip by editing the BMS database.

- [x] A new active schedule blocks the truck and date and flags the booked trip before anyone acts.
- [ ] Operations sees Acknowledge only; Admin sees the state without the button.
- [x] After acknowledging, the schedule stays listed while a trip is Open or Waiting for Customer Support.
- [x] Replacing the truck or rescheduling turns the trip to Resolved and the acknowledged schedule leaves the list.
- [ ] A moved schedule needs a new acknowledgment; a cancelled or done one releases the block.

Not run: the Admin view, rescheduling instead of replacing, a moved or cancelled schedule from VMMMS, and the customer email (mail was switched off).

## Customer email and stale feed (2026-12-18)

Unit tests pass (`mark-needs-reschedule.spec.ts`: no email by default, email only with `notify`). Run locally on 2026-12-18; local databases restored afterwards.

- [x] A trip flagged on ingest sends the customer no email.
- [x] Swapping the truck sends no email.
- [x] Moving the booking to another date emails the customer once.
- [x] The assign window shows "Maintenance schedule not recently verified" beside the Vehicle title when the feed is stale (status forced in the browser), and a truck with no block is assigned. The 5 minute wait itself was not run.
- [x] A truck with a known block is refused (409 `VEHICLE_MAINTENANCE_PENDING`) and a free truck is assigned. Run with VMMMS reachable and the feed off: assignment code does not read the stale flag. With VMMMS unreachable the feed showed stale and kept the block listed.
- [ ] After VMMMS is reachable again the warning clears within a minute.

Not run: a real VMMMS outage (no truck can be assigned then, as before), the stale state reached by waiting, number coding with a stale feed, mail delivery to an inbox (emails were checked as queued), and staging.

## Joint session with VMMMS (to run together)

Feed pagination across all pages; duplicate and older versions ignored; terminal statuses incl. DONE release the block; a new schedule blocks and flags trips before any acknowledgment; Acknowledge; resolution by truck swap and by reschedule; moved and cancelled schedules; stale feed behavior; VMMMS saving a schedule while dispatch assigns the same truck (race).

## Confirmation dialog (2026-12-25)

- [x] Web `lint`, `typecheck`, `test`, `build:prod`
- No unit test: the repo has no component-test setup
- [x] Local browser, as Operations (2026-12-25, two test schedules, removed after): affected trip listed; empty message; Cancel and Escape send nothing; Acknowledge saves once and records user, time and version
- [x] Redesigned dialog and the booking rows without the repeated date (2026-12-25): local browser, desktop and phone width; web checks rerun

## Collapsible banner (2026-12-26)

- [x] Web `lint`, `typecheck`, `test`, `build:prod`
- [x] Local browser, as Operations (2026-12-26, eight test schedules, removed after): starts collapsed, expands and collapses (click and Enter), acknowledging removes the row and updates the count, banner hides at 0 and stays hidden after reload
- [x] Toggle button: no border until hover or keyboard focus, and no count on it (2026-12-26); web checks rerun
- [x] Toggle button styled like Filters, with a chevron (2026-12-26): web checks rerun
