# 0048. New ticket form: three steps with live due date, work estimate and mechanic load

**Date**: 2026-12-10
**Status**: Proposed
**Amended**: 2026-12-12: AC-27, mechanic pickers show email.
**Supersedes**: [0005](../0005-repair-form-refresh/index.md) (the form layout; 0016's create rules and 0030's due date rules stay)
**Design source**: the locked board `NewTicket-R8.html` and its `NOTES.md` (rounds 1 to 8, the gap list), in `/Users/sam/Documents/welinc-worktrees/design/new-ticket/`, locked 2026-12-10. Shots `shots/R8-*.png` at 1280x800.

## Summary

The New ticket page becomes the locked three step board: Truck, Issues, then Billing, when and who. Each step has a side panel that explains the current choice (the truck's trips and open ticket, help for the open issue, when the ticket will be due and ready, and what the picked mechanics already have on their plate). The due date and the work estimate are worked out live while you type, using the same rules the server uses, and you can set your own due date instead of the priority's. Four small read routes feed the form; ticket create gains an optional due date and two permission checks. There is no migration.

## Requirements

**User stories**:
- As an Admin or Chief, I want to pick a truck and see at once whether it is already in repair, when it next leaves for BMS, and what was fixed on it lately, so I don't open a duplicate ticket or miss a trip.
- As an Admin or Chief, I want to see the due date, the work estimate and whether the truck will be ready before its next trip while I choose the priority, so I pick the right one the first time.
- As an Admin or Chief, I want to see what each mechanic already has queued before I assign them, so I don't overload one person.

**Acceptance criteria**:

Step 1, Truck
- **AC-1**: The truck list shows the garage picked in the top bar first (only its trucks; no Garage column). "All garages" shows every garage's trucks with a Garage column. Search matches plate and model across all garages and shows "Home garage X" for a truck outside the picked garage. Trucks already in repair are the last group, with their open ticket code and status instead of the trip and odometer cells.
- **AC-2**: Each row shows plate, model, next BMS trip and last odometer. Trips arrive after the list (the list never waits on BMS); a failed or slow BMS read shows "Trips unavailable" in that column only.
- **AC-3**: Arrow keys move the highlight, Enter picks the highlighted truck, and the side panel previews the highlighted row. After a pick the panel holds This visit (odometer, with VMMS's last reading; driver, with the last driver marked "(drove it last)" and Add new driver), Next BMS trip (one line plus "N more this week"), and Recent repairs (date, work, mechanic).
- **AC-4**: A truck already in repair shows its open ticket in the panel (ticket, status, priority, due, mechanics, issues) and "Add the new issues to this ticket", which opens that ticket's Add issue. The form does not let you create a second ticket for it (0016's open ticket rule stays; the server's `OPEN_TICKET_EXISTS` is the backstop).
- **AC-5**: Opening the form from a truck's page (`?truck=<vehicleId>`) or from a referral (`?referral=`, prefilled as spec 0029 and 0016 already do) starts on step 2 with the truck picked.

Step 2, Issues
- **AC-6**: Issues are compact rows with one open at a time (up to 10). Picking a guide sets System and hours in one tap and keeps a Root cause that still fits; guides carry no root cause yet, so the cause is picked by hand. System narrows Root cause, and changing System clears a cause that no longer fits.
- **AC-7**: "Common on <model>" chips offer the five most used ACTIVE guides on trucks of the same make and model in the last 12 months (at least 2 uses each); tapping one adds an issue from that guide (system and hours as in AC-6; the root cause is picked by hand). No chips when nothing qualifies.
- **AC-8**: The side panel shows help for the open issue: the comeback card when the truck has a recurring issue in that system (spec 0036 rule) naming the earlier ticket and who fixed it, suggested guides (match and Use, or Used; matched and ranked by the existing `/knowledge/search` the ticket page uses), and "Earlier on <plate>" with that system's past repairs on this truck. Above the suggested guides, an "AI suggestions" card shows spec 0042's typing hints for the open issue (AC-15, AC-16): up to three guides with their match ("86% match") and Use, "Already listed: issue N", and "Repeat repair: same fix closed N days ago" with a link. It needs the AI module and `ai.use` (guides also need the knowledge module), shows nothing while loading, on failure or when AI is unusable (`meaning: false`), and never blocks Create. A guide shown there is not repeated under suggested guides. Use there does what a suggested guide's Use does (AC-6): no description is filled and the priority is not changed. On create, each issue's offers are the AI card's guides first (`source: AI`), then the suggested guides (`source: WORD_SEARCH`), at most 5.

Step 3, Billing, when and who
- **AC-9**: Five cards: Critical, High, Medium, Low (each with its due date) and Custom. The due date follows spec 0030 exactly (the larger of the priority's hours and the sum of the issues' hours, from now) and matches what the server saves for the same input.
- **AC-10**: The lowest priority whose due date is before the truck's next BMS trip carries a "Suggested" tag, and the When hint says why ("Suggested: High, the lowest priority due before the BMS trip."). No trip, no tag.
- **AC-11**: Custom opens a day button with a month calendar (Mon to Sun, previous and next month, past days greyed, today outlined, BMS trip days marked) and a 24 hour time field. Any time after now is allowed, with no reason asked. While it is set, the priority cards read "Order only" and the chosen priority still sets the queue order. Shown only to people who hold `ticket.due_date.edit`.
- **AC-12**: The When it is due card leads with the due date and "In N days, <priority> priority" (or "custom date"), then "About N h of work, ready <time>", then one trip line ("BMS trip Tomorrow 14:00", "No upcoming BMS trip" or "Pick a truck to see its BMS trips") and the verdict ("Ready N h before the trip leaves" or "Not ready before the trip leaves"). The ready time is flagged when it is after the due date.
- **AC-13**: The work estimate is the sum of the issues' hours (straight hours, not split across mechanics and not bounded by shifts). The ready time is the earliest start plus that estimate. A mechanic's "Free from" is now when they are Available, their current job has no due time, or that job is overdue; else that job's due time. The earliest start is now with no mechanic picked, else the smallest "Free from" of the picked ones (never before now). With an issue that has no system yet, the card says "Work time shows once the issues have a system".
- **AC-14**: Bill to (Online customer or Corporate account, with the corporation picker and "The corporation pays. Our mechanics still do the work.") sits between When and Who.
- **AC-15**: The Who table lists the ticket's garage mechanics who are assignable: available first, then most fixes in 90 days summed over the ticket's systems, then fewest open jobs, then name. Ticks are checked again each time the list loads (garage or systems changed, draft restored); a tick on someone no longer listed is dropped with a one line note. Columns: Mechanic, Right now ("Available" or "On <plate>"), Open jobs, Fixes in 90 days per system (a dash until the issues have a system). The top one is ticked as "Best fit" until the user touches the list. A mechanic who fixed the comeback issue shows "Did the fix that came back" and is never preticked. Shown only to people who hold `ticket.assign`; without it the ticket is created Open.
- **AC-16**: One mechanic ticked: the panel shows their state, a headline ("Can start and finish today" with the hours left until the garage shift end, "Shift over, starts tomorrow" after the shift end, or "N open jobs, M due before this ticket"; all worked out in the browser from `shiftEnd`, the live due date and `openJobs[].dueAt`), their open jobs (plate, work, due; the ones due before this ticket in bold), their two latest fixes in this ticket's systems, and their last work on this truck. Several ticked: "N mechanics" with when they can start, a comparison (Mechanic, Free from, Due before) and one merged list of their open jobs, soonest first, three shown plus "N more". Mechanics are equal; there is no lead.

Whole form
- **AC-17**: Step headers are clickable and summarise their step; a step with a problem shows it in its header. Create is always enabled and jumps to the first step that needs something, with a line saying what. Input is kept when moving between steps.
- **AC-18**: A half done form is saved in this browser per user and offered back next time ("You left a ticket half done", Restore or Discard). It is cleared on create or discard and dropped after 7 days. On restore the truck is checked again (now in repair shows AC-4) and a custom date already past is dropped.
- **AC-19**: Dates follow suite spec 0023 rule 5: near dates as day words ("Today 17:40", "Tomorrow 09:40", "Sun, Dec 13 09:40"), others as "Dec 24 09:40"; past dates "Nov 24". No ISO on screen.
- **AC-20**: At 1280x800 every step fits one screen with no page scroll. Below 768px the side panel stacks under the step and the mechanic table becomes rows; every control is reachable with one thumb.
- **AC-21**: No keyboard shortcut hints next to buttons.
- **AC-22**: Create keeps 0016's rules (odometer floor and jump confirm, driver chosen or added, open ticket rule, the VMMS fresh read) and shows their errors on the step they belong to.

Server
- **AC-23**: `POST /vrms/repairs` accepts an optional `dueAt`. It must be after now (400 `DUE_DATE_OUT_OF_RANGE`, the code the due date edit already uses), needs `ticket.due_date.edit` (403 otherwise), saves `dueAtSource = MANUAL` and writes the same audit row as a later due date change (from none, to the date, reason none) through a helper shared with `changeDueDate`. Without it, 0030's rule sets the due date as today.
- **AC-24**: A create with a non empty `mechanics` list needs `ticket.assign` (403 otherwise), closing today's gap where `ticket.create` alone could assign. Each mechanic must be active and assignable (400 `MECHANIC_NOT_ASSIGNABLE`); a mechanic from another garage is allowed (spec [0046](../0046-branches/index.md) AC-15). The mechanic list on the form shows the ticket's garage only; typed text also finds mechanics from other garages, each marked "from {garage}" (`GET /vrms/repairs/new/assignees` takes an optional `search` and returns each person's `homeGarage`).
- **AC-25**: The manual due date cap (`MAX_MANUAL_DAYS`, 90) is removed from create, `changeDueDate` and `previewDueAt` (and any web copy), so every path allows any time after now. A far date is an accepted risk; the audit row and the due date edit correct it.
- **AC-26**: The four read routes below answer within one garage's scope for a limited person (spec 0046) and never leak another garage's mechanics.

- **AC-27** (added 2026-12-12): Every mechanic picker shows the person's email under their name and searches it: new ticket, Assign, transfer and Reassign. The new ticket assignees list returns `email`. Two people with the same name can now be told apart.

## Decision

**Chosen option**: Option 2: a thin form context API (one call per step) on top of the existing create route, with the due and work math shared between server and web.

The server keeps owning the saved due date (0030); the web mirrors `computeDueAt` for the live preview, and a shared test vector file keeps the two equal.

**Implementation skills**: `nestjs-best-practices` (`.claude/skills/nestjs-best-practices/`) · `prisma-client-api` (`.claude/skills/prisma-client-api/`) · `react-hook-form` (`.claude/skills/react-hook-form/`) · `vercel-composition-patterns` (`.claude/skills/vercel-composition-patterns/`)

## Feature design

**Data model**: no migration. Reused: `RepairTicket.dueAt` and `dueAtSource` (`MANUAL` already exists), `TicketAssignment`, `TimeEntry` (a running clock is `endedAt IS NULL AND removedAt IS NULL`), `IssueCategory.fixHours`, `KnowledgeEntry` with the computed `typicalHours`, `RepairIssue.knowledgeEntryId`, settings `tickets.due_hours_*` and `timelog.shift_end`. The draft lives in `localStorage` under `vrms:new-ticket-draft:<userId>` as `{ savedAt, step, values }`.

**API surface** (all under `/vrms`, all scoped by the garage rules of spec 0046):

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/repairs/new/options` | GET | none | `priorityHours {CRITICAL,HIGH,MEDIUM,LOW}`, `maxIssueHours`, `shiftEnd` (minutes), `canSetDueDate`, `canAssign` | `ticket.create` | 403 |
| `/repairs/new/trucks` | GET | none | every active linked truck: `id, plateNumber, make, model, homeGarage {id,name}, lastOdometer, openTicket {id, repairNumber, repairStatus} or null` | `ticket.create` | 403 |
| `/repairs/new/trips` | GET | `garageId` (req) | a thin batch over the existing `UpcomingTripsService.forVehicle` for that garage's trucks: `{ vehicleId, available, next {bookingNumber, jobOrderNumber, serviceDate, dispatchTime, status} or null, countThisWeek }[]`; cancelled and completed bookings dropped; "this week" = the next 7 days | `ticket.create` | 403, 400 |
| `/vehicles/:id/summary` | GET (extended) | `:id` | today's fields plus `recentRepairs[]` (last 5 closed: `closedAt, repairNumber, work, categoryIds, mechanics[name]`), `openTicket` widened (`priority, dueAt, issues[categoryName], mechanics[name]`), `commonIssues[]` (`knowledgeEntryId, name, categoryId, count`, top 5), and on each `recurringIssues` item `lastTicketId` and `lastMechanics [{id,name}]` | `ticket.create` | 404 |
| `/repairs/new/assignees` | GET | `garageId` (req), `vehicleId`, `categoryIds[]` | per assignable mechanic: `id, name, rightNow {state: AVAILABLE or ON_TICKET, plate, repairNumber, dueAt}`, `openJobs[] {repairNumber, plate, work, dueAt}`, `fixes90 [{categoryId, count}]`, `latestFixes[] {work, closedAt, categoryId}` (two per asked category), `lastOnTruck {closedAt, work} or null` | `ticket.assign` | 403, 400 |
| `/repairs` | POST (extended) | 0016's body plus `dueAt?: string (ISO)` | as today | `ticket.create`; plus `ticket.due_date.edit` with `dueAt`, `ticket.assign` with mechanics | 403, 409 `OPEN_TICKET_EXISTS`, 400 `DUE_DATE_OUT_OF_RANGE` and `MECHANIC_NOT_ASSIGNABLE`, 0016's odometer and VMMS codes |

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Priority card due | due time per priority | web `computeDueAt` mirror: `now`, `options.priorityHours`, issue hours, `maxIssueHours` |
| Issue hours | hours per issue | guide `typicalHours`, else guide `estimatedHours`, else `IssueCategory.fixHours`, else 0 (0030's order; `/knowledge/entries/options` and `/knowledge/categories`) |
| Work estimate | "About N h" | sum of issue hours, capped at `maxIssueHours` |
| Earliest start, Free from | "ready <time>" start | AC-13's rule from `rightNow` (`state`, `dueAt`) and now |
| Open ticket in list | in repair group | `openTicket` on each truck, only tickets not CLOSED or CANCELLED (0016's open ticket rule) |
| Suggested tag | lowest priority before the trip | priority dues against `trips.next` (`serviceDate` + `dispatchTime`, Asia/Manila; a null `dispatchTime` counts as 00:00) |
| Next trip, N more | trip line | `/repairs/new/trips` for the list; the picked truck's panel uses the existing `/repairs/vehicle-schedule` (its window is the one `forVehicle` already uses) |
| Picked garage, Garage column | list filter | the top bar garage picker on the web; "All garages" shows the column |
| Last driver, VMMS last reading, drivers | step 1 panel | `/vehicles/:id/summary` (`lastDriver`, `vmmsOdometer`, `lastOdometer`) and `/config/drivers?q=` |
| Trip destination | not shown | BMS's schedule has no destination field; the line reads "BMS trip Tomorrow 14:00" |
| Right now | Available or On <plate> | running `TimeEntry` for the mechanic, its ticket's plate and `dueAt` |
| Open jobs, Due before | counts and list | the mechanic's `TicketAssignment`s on tickets not CLOSED or CANCELLED, ordered by `dueAt`; "due before" compares with this form's due date |
| Fixes in 90 days | count per system | the mechanic's assignments on tickets CLOSED in the last 90 days, by `RepairIssue.categoryId` |
| Can finish today | hours left | `options.shiftEnd` today (Asia/Manila) minus now, against the work estimate |
| Work text | "Brake caliper rebuild" | first issue's guide name, else its root cause |
| Comeback mechanic | "Did the fix that came back" | `recurringIssues[].lastMechanics`: people with time entries on `lastTicketId`, else its assignments |
| Common chips | five guides | `RepairIssue` joined to tickets of vehicles with the same `make` and `model`, `createdAt` in 12 months, grouped by `knowledgeEntryId`, count at least 2 |
| Draft | restored values | `localStorage` key above |
| Dates on screen | words | `formatNearDateTime` in `src/lib/utils/format.ts` (0023 rule 5) |

**Key invariants**:
- The saved due date is computed on the server only; the preview never travels in the create body unless Custom was set.
- `dueAt` from the body is honoured only with `ticket.due_date.edit`; mechanics only with `ticket.assign`.
- Only assignable mechanics (`Mechanic.assignable`) of the ticket's garage are listed and accepted.
- The trips route never blocks the trucks route; a BMS failure is per truck `available: false`.

**Security model**: `ticket.create` opens the form and its truck, trip, summary and option reads. `ticket.assign` gates the assignees read, the Who section and the mechanics in create. `ticket.due_date.edit` gates Custom. Limited people (0046) see their garages only; the trucks list still shows other garages' trucks for search (plate, model, home garage only, as the referral flow already allows), but assignees and trips are scoped. No PII beyond names; no new audit kinds (the due date row reuses the existing kind).

**Configuration required**: none (no new env vars or settings).

**Critical test scenarios**:
- Happy path: pick a truck, add two issues from guides, pick Medium, tick two mechanics, create; the saved `dueAt` equals the preview, verifies **AC-9**, **AC-22**
- Custom date: create with `dueAt` tomorrow 12:00 as Admin saves `MANUAL` and an audit row; a person without `ticket.due_date.edit` gets 403; a past time gets 422, verifies **AC-11**, **AC-23**
- Mechanics without `ticket.assign` in the body get 403, verifies **AC-24**
- BMS down: trucks load, trips show "Trips unavailable", the When card says no trip info, create still works, verifies **AC-2**, **AC-12**
- Mirror check: the shared vectors (with `now` fixed as an input) give equal dues in the server's `computeDueAt` and the web mirror; live, the preview and the saved date match to the minute, verifies **AC-9**
- A mechanic who is not assignable (or unknown), in the create body, gets 400 `MECHANIC_NOT_ASSIGNABLE`; one from another garage is accepted, verifies **AC-24**
- One end to end browser flow: Create with step 1 empty jumps to step 1 with its line; all steps fit 1280x800; 390px stacks the panel, verifies **AC-17**, **AC-20**
- Earliest start: two picked mechanics both on jobs due 15:00 and 16:00 gives a start of 15:00, verifies **AC-13**
- Limited Chief of Marikina asks assignees for Sta. Rosa: 403, verifies **AC-26**
- Draft restore after reload, cleared after create, verifies **AC-18**

## Build plan

Feature 12 is a UI refresh row, so it runs Facade first (the UI on fixtures), then the backend, then the wiring, like spec 0045.

1. Web: `formatNearDateTime` (0023 rule 5) with tests; the `computeDueAt` mirror plus the shared vector file (`due-vectors.json`, copied into both repos' tests), satisfies **AC-9**, **AC-19**
2. Web: the three step shell, step headers, Create jump, draft store, on a fixture matching the API shapes above (`?fixture=1` in dev only). The new form lives at `/repairs/new?v2=1` beside the old one until task 9 switches over, satisfies **AC-17**, **AC-18**, **AC-20**, **AC-21**
3. Web: step 1 list, keyboard, panel and in repair group; step 2 rows, guide fill, chips and help panel, satisfies **AC-1** to **AC-8**
4. Web: step 3 cards, Custom calendar, When card, Bill to, Who table and both mechanic panels, satisfies **AC-10** to **AC-16**
5. Backend: create gains `dueAt` (`DUE_DATE_OUT_OF_RANGE`, `ticket.due_date.edit`, `MANUAL`, the audit helper shared with `changeDueDate`), the `ticket.assign` and `MECHANIC_NOT_ASSIGNABLE` checks, and `MAX_MANUAL_DAYS` removed from every path, satisfies **AC-23** to **AC-25**
6. Backend: `/repairs/new/options`, `/repairs/new/trucks`, `/repairs/new/trips` (the existing per truck read, at most 4 at once, a 5 minute in memory cache per truck), satisfies **AC-1**, **AC-2**, **AC-26**
7. Backend: the summary extensions (recent repairs, widened open ticket, common issues, comeback mechanics), satisfies **AC-3**, **AC-4**, **AC-7**, **AC-8**
8. Backend: `/repairs/new/assignees`, satisfies **AC-15**, **AC-16**, **AC-26**
9. Web: swap the fixture for the real calls, map server errors to their steps, delete the old `repair-form` components and hooks, satisfies **AC-22** and every AC end to end
10. Seed check: local seed has a truck with a recurring issue, mechanics on clocks, and BMS trips so every panel state shows, satisfies **AC-8**, **AC-12**, **AC-16**

## Consequences

**Positive**:
- The person creating the ticket sees duplicates, trips, workload and the due date before saving, not after.
- No migration; the custom due date reuses the manual due date path.

**Negative / tradeoffs**:
- The due math lives in two places (server and web); the shared vectors are the only guard against drift.
- The trips route makes up to one BMS call per truck; the cache hides it, but a cold garage list is slower and adds load on BMS.
- Straight hours overstate the time when several mechanics share the work; the card says "About".
- Removing the 90 day cap lets a mistaken far date through; the audit row and the ticket's due date edit are the fix.

**Neutral**:
- 0005 is superseded; 0016 and 0030 keep their rules. Root causes stay client constants (`repairOptions.ts`).

## Follow-up

- [ ] If BMS adds a destination to its schedule items, show "to <place>" on the trip line (ask BMS; goes on the group message list).
- [ ] Workspace: mark 0005 superseded by 0048 and link 0048 from scope feature 12.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
