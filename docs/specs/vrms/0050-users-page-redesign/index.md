# 0050. Users page redesign: one list, a person dialog about the work

**Date**: 2026-12-11
**Status**: In Progress
**Amended**: 2026-12-12: AC-31, no temporary role badge, and the Manage account link follows the admin split.

## Summary

The Users page keeps its one table of everyone, but the status tiles become Active, Inactive and Deleted tabs, the filters (Role, Garage, Work) combine and live in the address, and you can sort the table and move through it with the keyboard. The person dialog is rebuilt around what that person is doing: one summary line ("Occupied on NCV 3390 since 08:10 · 6 open · 1 overdue"), their open tickets sorted by due date with the work written out, a "Reassign all" for sick days, a Chief's crew, and a compact Garages block with Undo.

For building: the backend adds a few read fields (overdue counts, each ticket's work, truck and due date, the current job's start, the last job done, last active in VRMS, and when an account went inactive) with one small migration. The web app rebuilds the page and dialog. Backend and web run in parallel; the web side builds on a fixture first and connects at the end.

## Requirements

> **Note (2026-12-11)**: the open picks are confirmed (rationale.md, Decisions confirmed after the draft) and a cross check by a second model is folded in. It tightened AC-1, AC-4, AC-6, AC-11 to AC-14, AC-16, AC-18 to AC-22, AC-24, AC-25 and AC-27, the Value sourcing for `current` and `lastJobDoneAt`, and the tests. The AC count stays 30.

Board: `design/users/Users-R4-Dialog.html` (round 4) in the team design folder, with `Users-R4-Compare.html` for the side by side against round 3. Round 3's list and look are kept; round 1 and round 2 were rejected and carry nothing. Accepted picks: a busy Chief's dialog scrolls (no cap on the crew); Reassign all suggests free mechanics first; a crew row opens that mechanic with a back link; the phone version gets its own design round after this build.

**User stories**:
- As an Admin, I want to see who is drowning and who is free at a glance, so I can balance the work.
- As an Admin, I want to open a person and see what they are working on, what is late, and move their tickets in one go when they are out.
- As an Admin, I want to filter and sort the team and share that view as a link.

**Acceptance criteria**:

*List*
- **AC-1**: The page shows one table of people (Name with email, Role, Garage, Work) in the shared `DataTable`. There are no grouped sections (no Office divider, nothing pinned at the bottom). Above it sit tabs **Active**, **Inactive**, **Deleted**, each with its count; Active is the default. Tab counts ignore the filters. Inactive and Deleted people never show in the Active tab. In the Inactive and Deleted tabs the last column is **Status** ("Deactivated Nov 12, 2026", "Deleted Dec 1, 2026": status dates are always absolute with the year; the date is left out when unknown) and the Work filter is hidden. Search, Role and Garage stay set when you switch tabs; Work is ignored outside Active.
- **AC-2**: Filters: **Search** (name or email, 300 ms after typing stops, as today), **Role** (pick several, the VRMS catalog roles with a count each in the current tab), **Garage** (pick several, every garage plus **No garage**) and **Work** (Occupied or Free; Active tab only). They combine with AND across filters and OR inside one filter. A set filter becomes a filled chip showing its values ("Garage: Sta. Rosa +1") with its own ×; **Clear all** sits after the chips; a live count ("12 people") sits at the end of the bar.
- **AC-3**: The Garage column and filter use one rule (Garage rule in Feature design): a limited person shows the garages they can see, a person on the mechanic roster who is not limited shows their home garage (Works at), and an unlimited person off the roster shows "All garages". "No garage" shows in the warning text color.
- **AC-4**: In the Active tab only, when any active person has no garage (Garage rule), an amber chip button beside the tabs reads "1 person has no garage" or "N people have no garage". It toggles the Garage filter to exactly No garage and shows pressed while that is the filter.
- **AC-5**: Tab, filters, sort and page live in the address (URL contract below), are written with history replace, and an unknown or malformed value reads as its default. Changing a filter, the tab or the sort goes back to page 1. Old links with `?garages=none` still open the No garage view.
- **AC-6**: Name, Role, Garage and Work headers sort. Clicking the active header flips the direction. Defaults: Name, Role and Garage ascending; Work descending, meaning most overdue first, then most open tickets, then Occupied before Free, then name. People off the roster always sit after roster people under Work, in either direction. Keys: Name sorts by name (accent and case insensitive), then email; Role by the label the Role column shows (the first VRMS role, as today's `UserRoleCell`), then name; Garage by the text the Garage column shows (the first garage name alphabetically), with "All garages" after named garages and "No garage" last, then name. Every key ties on name, then email. The sorted header carries `aria-sort`. The Status column in Inactive and Deleted does not sort.
- **AC-7**: The Work cell shows the Occupied or Free pill, then "6 open" (or "No open tickets"), then "1 overdue" in red semibold when above 0. People off the roster show nothing visible (screen reader text "Not on the mechanic roster"). A roster person who is inactive, deleted or not assignable shows no pill (today's `workStateOf` rule).
- **AC-8**: Rows are one line high (no wrapping; long names and emails cut with an ellipsis and a title). Hovering a row shows a quiet "Open ›" before the `⋮` menu. The row menu keeps Open tickets (roster people only) and Manage account ↗. Clicking a row opens the person dialog.
- **AC-9**: Keyboard: one row is in the tab order at a time. ↑ and ↓ move between rows, Home and End jump to the first and last row on the page, Enter opens the person. The footer shows the hint "↑ ↓ move · Enter open" from 768px up on a fine pointer. When the dialog closes, focus returns to the row it was opened from (or to the search box when that row is gone, as today). The focused row shows the focus ring only, no tint.
- **AC-10**: 25 rows per page with Previous and Next in the footer and "1–25 of 40". From 768px up the page itself never scrolls; the table body scrolls inside its card.
- **AC-11**: Empty, loading and error states: a skeleton table while loading; "Couldn't load the team" with Try again on error; "No one matches these filters" with Clear all when filters hide everyone; "No inactive people" or "No deleted people" in an empty tab. The workload loading late or failing never blocks the list. Until it lands (or after it fails with nothing loaded before): the Work cell and the Garage cell of people who are not limited show a dash, the Work filter and the Work sort are disabled (a `sort=work` address sorts by name meanwhile), and the no garage chip is hidden, because roster membership and home garages come from the workload.

*Person dialog*
- **AC-12**: The dialog is one column, 720px wide, at most 85% of the viewport high, and scrolls inside. Order: header, summary line, then the person's work (Crew, Open tickets), then Garages. The header holds initials, name, role pill (plus Temporary, You, Inactive or Deleted pills when they apply), email, a quiet "Manage account ↗" link to the portal, and Close. The old line "Name, email, role, reset codes, sessions and deactivation are in the portal." moves into the link's title and a visually hidden description tied to the link with `aria-describedby` (a title alone never reaches touch or screen readers).
- **AC-13**: The summary line is one row of facts separated by small dots, built from what is true of the person (never from a role code), in this order:
  - inactive: "Deactivated *Nov 12, 2026*" and "was at *Marikina*" (the Garage rule's garages joined with commas; "no garage" when empty);
  - deleted: "Deleted *Dec 1, 2026*" and "can be restored in the portal";
  - limited: "Sees *Sta. Rosa, Pulilan*" (or "Sees *no garage*"); unlimited and off the roster: "Sees *every garage*";
  - a temporary role: "Temporary role";
  - on the roster, active and Occupied: "*Occupied* on *NCV 3390* since 08:10", or "*Occupied*" alone when `current` is null (its ticket is at a garage the viewer can't read, or the tickets haven't loaded); Free: "*Free*" and "last job done Yesterday 16:40" (or "no finished jobs yet");
  - on the roster (active or not): "*6* open" when above 0 and "*1 overdue*" in red when above 0;
  - off the roster: "Last active *Today 08:31*" (or "Not active in VRMS yet").
  Activity times ("since", "last job done", "Last active") follow one `formatWhen` helper: "Today 08:10" and "Yesterday 16:40" by the calendar day in Asia/Manila (midnight there is the boundary), a weekday plus time ("Wed 15:30") within the last 6 days, else "Nov 30" (with the year when not this year). Status dates ("Deactivated", "Deleted") are always "Nov 12, 2026".
- **AC-14**: **Open tickets** (roster people, active or not) lists the person's open tickets that the viewer can read: overdue first (red "Overdue" over the date), then by due date, tickets with no due date last. Each row: the work on line 1 (the first issue's description, one line with ellipsis, plus "+2 more" when the ticket has more issues), and "**NCV 3390** · Isuzu Elf NKR · REP-20261205-8A1C · with Ana Cruz" in muted text on line 2 (co-workers as today's `coworkerSplit` and `namesSummary`: up to 3 names, else 2 and "and N more"). The status pill (the shared `StatusBadge`) and the due column sit in fixed columns; the due column shows a small "Due" or red "Overdue" label over the date ("Dec 12", no time; the year when not this year), or "No due date" in muted text. A ticket with no issue yet shows the plate first on line 1 instead. The first 5 show, then "Show all N" (N is the total). When the viewer cannot read some of the person's tickets, a line under the list says "1 more at another garage" (today's `elsewhere`).
- **AC-15**: Clicking a ticket row opens the ticket in a new tab. Its `⋯` menu holds **Reassign…**, **Unassign** and **Open ticket ↗**. Reassign and Unassign show only with `ticket.assign`; Unassign keeps today's confirm with its effect text.
- **AC-16**: Reassign is a step inside the same dialog (no second modal), with a back link "‹ *person name*". Its title is "Reassign NCV 3390" and its subtitle names the work (left out when the ticket has no issue), the ticket ID and the due state: "overdue, was due Dec 9" in red, "due Dec 12", or "no due date". The picker searches mechanics and lists the ticket's garage first, Free before Occupied, then other garages, each with open count and pill (today's order). The footer says "Moves it from Carlo Santos to Ana Cruz" with Cancel and Reassign. Saving uses today's call, `setMechanics(ticketId, swapMechanic(ticket.mechanics ids, personMechanicId, pickedId), { lastUpdatedAt: ticket.updatedAt })` (`PUT /vrms/repairs/:id/assignments`); the server runs any status move as it does today. On success it returns to the person view with a toast; a 409 says "REP-… changed since this list loaded. Check it and try again.", any other failure shows the server message, else "Couldn't move this ticket.".
- **AC-17**: A free roster person with no open tickets sees a calm empty state: "No open tickets. Free for the next one." plus "New Marikina tickets list them first." (or "Set a garage so pickers list them first." when they have none). An inactive person with none sees "Nothing was left on them."
- **AC-18**: **Reassign all…** shows above the list when the person has 2 or more open tickets the viewer can read and the viewer holds `ticket.assign`. It opens a step listing every such ticket (work, plate, due state) with one suggested mechanic each, chosen by the Reassign all rule over a fresh `GET /vrms/mechanics/available` loaded when the step opens, and the reason under the pick. Reason templates: the garage part is "this garage" or the other garage's name; the load part is "free, no open tickets", "free, 2 open", "occupied, 3 open", or "gets 2 here" once the list already gave them another; joined with a comma ("Sta. Rosa, occupied, 3 open"). Each pick can be changed (the AC-16 picker) or set to "Keep on *person*". A ticket with no eligible mechanic starts on Keep with the reason "No one available". The footer says "Takes Carlo Santos off 5 tickets" with Cancel and "Reassign 5".
- **AC-19**: Reassign all saves the tickets marked for a move one at a time through the same call as AC-16, each with its own stale check and the same failure wording on its row. While it runs the buttons, Close, Esc, the scrim and the back link are disabled, no confirm prompt opens, and each row shows its result (moved, or the reason it failed). When done: all moved closes the step with a toast "Moved 5 tickets off Carlo Santos"; some failed keeps the failed rows on screen with a "Try the 1 left" button and a toast "Moved 4 of 5. 1 couldn't move." The list, the dialog and the workload reload either way.
- **AC-20**: **Crew** shows for an active lead (the workload row's `isLead`, which the roster sync sets from `ticket.verify`): every active, assignable roster person except themselves whose home garage is one the lead can see (any garage when the lead is unlimited; mechanics with no home garage are never in a crew). Header "Crew 10" with "5 free · 5 occupied" on the right. Rows: initials, name, home garage, Occupied or Free pill, "6 open · 1 overdue"; sorted by the Work order (AC-6). All rows show; the dialog scrolls. A lead with no crew sees "No mechanics have a home garage in Sta. Rosa yet." (their garages joined with commas; "No mechanics have a home garage yet." when the lead is unlimited; "Give them a garage to see their crew." when they can see none). The lead's own Open tickets show under Crew only when they have any.
- **AC-21**: Clicking a crew row swaps the dialog to that mechanic's view with a back link "‹ *lead name*". Back returns to the lead's view with focus on the crew row. Closing the dialog from either view returns focus to the list row the dialog was opened from. If a refetch drops the crew member while their view is open, the dialog goes back to the lead's view (or closes when the lead is gone too).
- **AC-22**: **Garages** shows compact rows: **Works at** (roster people) with "New Marikina tickets list them first when assigning." under it, and **Can see** (limited people) with "Their ticket lists and dashboard show these garages." Each has a Change link. Change edits in place: Works at as a garage select with "No garage"; Can see as toggle chips with Save and Cancel shown once something changed and a hint naming the effect ("Adds Marikina: its tickets show in their lists."). Can see may be saved empty (spec 0046 allows it; the summary then says "Sees no garage"). A save shows a toast ("Works at saved: Sta. Rosa") with **Undo**, which writes the previous value back (No garage included) through the same route, but only when the person's value still matches what this save wrote, judged from the list refetched after the save; otherwise it writes nothing and toasts "Changed since, so nothing was undone." An unlimited person off the roster has no Garages block.
- **AC-23**: The Garages block is read only, with the reason on the right of its heading, when: the person is you ("You can't change your own garages. Ask another admin."), the account is inactive or deleted ("Inactive accounts can't be changed."), or the viewer lacks `team.garages.manage` (no reason shown, just no Change links).
- **AC-24**: While the open tickets load, the Open tickets section shows 3 skeleton rows and the summary line shows the workload facts it already has (Occupied or Free, counts) without "since" or "last job done". A failed load shows "Couldn't load their tickets." with Try again, and the rest of the dialog still works. A list refetch that drops the open person from the whole people list (not the filtered rows) closes the dialog, as today, so a garage save that moves them out of the current filter keeps the dialog and its Undo open.

*Backend reads*
- **AC-25**: `GET /vrms/mechanics/workload` rows add `overdue` (open tickets the viewer can read that are late by `isLate`, so On hold past due counts and Pending approval never does) and `isLead` (already selected by `rosterWithOpenStatuses` and sent by the roster route; `workload()` only has to pass it on). The backend always sends both; the web types mark them optional (AC-28).
- **AC-26**: `GET /vrms/mechanics/:authUserId/open-tickets` adds per ticket `work`, `issueCount`, `vehicleModel`, `dueAt`, `overdue` and `garageId`; sorts tickets overdue first, then `dueAt` ascending with nulls last, then workflow rank, then ticket number; and adds `current` and `lastJobDoneAt` at the top level (Value sourcing).
- **AC-27**: `GET /vrms/people` rows add `lastActiveAt` and `statusChangedAt`. `lastActiveAt` is stamped by VRMS when the person makes an authenticated VRMS request (web or phone), except the background polls (permissions, nav counts, notification count and any other route the web app polls on a timer), so a tab left open does not look active. The database write is conditional (`lastActiveAt` null or older than 10 minutes), so across replicas the column moves at most once per 10 minutes per person; it never slows or fails the request. `statusChangedAt` is stamped by the directory sync when a person's active or deleted state changes.
- **AC-28**: All new fields are additive: older web builds keep working, and the web app reads each new field as optional (missing `overdue` hides the overdue count, missing `work` uses the plate first row, missing `current` leaves out "since", missing dates leave the date out).

*Phone and sweep*
- **AC-29**: Below 768px the page stays usable until the phone round: no horizontal page scroll, search visible with the other filters folded into one "Filters" button with a count (the VRMS phone filter rule), the dialog opens as today's bottom sheet, and the keyboard hint is hidden. The phone look itself is a later design round.
- **AC-30**: The old parts this replaces are removed (status tiles, the no garage line component, the separate Reassign modal, the old dialog layout); lint, typecheck, build and the unit tests for the pure list and dialog logic pass in both repos.

- **AC-31** (added 2026-12-12): Temporary access is removed (suite spec 0013 AC-35), so the "Temporary role" summary flag (AC-12) and its list badge are gone and `temporaryRoles` is read as empty. A deleted person shows a "Deleted account" tag (spec 0036 AC-16). The **Manage account** link opens the portal person page, where a system admin runs their system's people and a suite admin acts only on admin accounts (suite spec 0013 AC-37, AC-38).

## Decision

**Chosen option**: Option 1: rebuild the page and dialog on today's routes, with additive read fields and VRMS local activity tracking.

Rebuild the web page and dialog to board R4 on the existing `/vrms/people`, workload and open tickets routes, add the missing facts as optional fields on those routes, record "last active" inside VRMS instead of reading welinc-auth, and save Reassign all one ticket at a time through the existing assignment route.

**Implementation skills**: `nestjs-best-practices` · `prisma-client-api` · `prisma-cli` (migration) · `vercel-react-best-practices` · `vercel-composition-patterns` (dialog views) · `ask-sonner` (toasts with Undo) · `shadcn` (all in `.claude/skills/`)

## Rationale

See [rationale.md](rationale.md).

## Feature design

### Data model

One migration in welinc-backend-vrms, `20261214000000_users_page_activity` (the lead sets the final timestamp against other open migrations):

| Table | Column | Type | Null | Written by |
|---|---|---|---|---|
| `vrms_people` | `last_active_at` | `timestamptz(3)` | yes | the activity touch (AC-27) |
| `vrms_people` | `status_changed_at` | `timestamptz(6)` | yes | `applyPerson` in `directory/people-copy.ts` |

- No backfill: existing rows read null and the UI leaves the date out.
- `applyPerson`'s upsert never writes `last_active_at`, so the sync can't wipe it. An erased person's row is deleted as today, so their activity goes with it (no erasure rewrite needed).
- `status_changed_at`: on update, set to now when `isActive` or `deleted` differs from the stored row; on create, left null (the history before VRMS saw them is unknown).
- No new index: both columns are read per row of a small table.

### API surface

All existing routes, same permissions. Only additions.

| Endpoint | Method | Auth | Added output |
|---|---|---|---|
| `/vrms/people` | GET | `team.manage` | per row `lastActiveAt: string \| null`, `statusChangedAt: string \| null` |
| `/vrms/mechanics/workload` | GET | `team.manage` | per row `overdue: number`, `isLead: boolean` |
| `/vrms/mechanics/:authUserId/open-tickets` | GET | `mechanics.view` or `team.manage` | per ticket `work: string \| null`, `issueCount: number`, `vehicleModel: string \| null`, `dueAt: string \| null`, `overdue: boolean`, `garageId: string`; top level `current: { ticketId, repairNumber, plateNumber, since } \| null`, `lastJobDoneAt: string \| null` |
| `/vrms/repairs/:id/assignments` | PUT | as today | unchanged; Reassign and Reassign all both use it |
| `/vrms/mechanics/available` | GET | as today | unchanged; the candidate list for both pickers |
| `/vrms/mechanics/:authUserId/garage`, `/vrms/people/:authUserId/garages` | PUT | `team.garages.manage` | unchanged; Undo writes the previous value through the same route |

Only the Users page dialog reads the open tickets route today (`getMechanicOpenTickets` in `vrmsConfigApi.ts`, called only from `MechanicOpenTickets.tsx`, plus the dev fixture; no reference in `welinc-mobile-vrms_vmms`), so the new sort changes nothing elsewhere.

### Value sourcing

| Action | Value | Source |
|---|---|---|
| Tabs and counts | Active, Inactive, Deleted | `getAccountStatus` on `/vrms/people` rows (today's rule) |
| Status column, summary line | "Deactivated / Deleted *date*" | `statusChangedAt` (AC-27); null leaves the date out |
| Garage column and filter | garages | `limited` + `garages` on people rows; home garage from workload `garage`; on roster = has a workload row (`onMechanicRoster`) |
| Garage filter options | garage list | `GET /vrms/config/garages` |
| Role filter options and counts | roles | `useVrmsRoles` (welinc-auth catalog), counted over the current tab |
| Work cell, Work sort, Work filter | Occupied/Free, open, overdue | workload `occupied`, `total`, `overdue` (AC-25) via `workStateOf` |
| Summary "Occupied on *plate* since *time*" | plate, start | open tickets `current`, from the readable tickets only: the person's running `TimeEntry` (spec 0039: `mechanicId` = their Mechanic id, `endedAt` and `removedAt` null, newest `startedAt`; index `mechanicId, startedAt`) when its ticket is one of their readable In progress tickets gives that ticket and its `startedAt`; else the readable In progress ticket with the latest `max(statusChangedAt, their assignedAt)`, and that time; else null. Workload `occupied` counts every open status, so `current` can be null while Occupied (AC-13 handles it) |
| Summary "last job done" | time | `lastJobDoneAt`: one query, `auditLog.findFirst` where `actorUserId` = the person, `action` = `STATUS_CHANGE` and `changes` contains `[{ field: 'repairStatus', after: 'FOR_VERIFICATION' }]` (Prisma `array_contains`, a jsonb `@>`; the shape `statusEvent` writes), newest `createdAt` first; null when none. No row window, so an actor with many other status moves is never missed |
| Summary "Last active" | time | `lastActiveAt` (AC-27) |
| Summary "Sees ..." | garages | `limited` + `garages` on people rows |
| Summary "Temporary role" | flag | `temporaryRoles` non empty |
| Ticket row line 1 | work, "+N more" | `work` = first issue's `description` by `createdAt`, then `id`; `issueCount` |
| Ticket row line 2 | plate, truck, ID, co-workers | `plateNumber`, `vehicleModel` (`makeModel(make, model)` from `vehicle-model.ts`), `repairNumber`, `mechanics` minus the person |
| Ticket row due column | date, overdue | `dueAt`, `overdue` (`isLate`) |
| Reassign picker order | ticket's garage first | `garageId` on the ticket vs `MechanicOption.garage.id` |
| Reassign all suggestion | mechanic and reason | Reassign all rule below, over `/vrms/mechanics/available` |
| Crew | members, counts | workload rows (`isLead`, `garage`, `assignable`, `occupied`, `total`, `overdue`) joined to people rows by `authUserId`, filtered by the lead's `limited` + `garages` |
| Undo after a garage save | previous value | held by the web app from before the save |

### Rules (pure functions in the web app's `lib/`)

- **Garage rule** (`personGarages`): limited → their `garages` (empty means No garage); not limited and on the roster → their home garage (null means No garage); otherwise → every garage. A filter value matches when the person's set contains it; No garage matches the empty set. `hasNoGarage` (AC-4) is: active, and (limited with no garages, or on the roster with no home garage). This widens today's `noGarageCount`, which counted only limited people.
- **Work sort key**: roster and active → `[overdue, total, occupied ? 1 : 0]` compared in order; off roster → always after. Ties break on name (accent and case insensitive), then email.
- **Reassign all rule** (`suggestReassignments`): tickets in the dialog order. For each ticket, candidates are every `/available` mechanic (the route already keeps only active, assignable people; `isAvailable`, which means zero open tickets, is not a filter here, so occupied mechanics stay eligible and rank lower) who is not the person and not already on the ticket. "Free" is `busy` false (no In progress ticket, the same rule as Occupied and Free everywhere). Rank by: (1) free and not yet suggested in this list, (2) home garage is the ticket's garage (`garage.id` = the ticket's `garageId`), (3) fewest of `openCount` plus tickets already suggested to them in this list, (4) name. No candidate means Keep with "No one available". The reason uses the AC-18 templates. Pure and unit tested.
- **Crew** (`crewOf`): AC-20's selection and the Work sort, plus the free and occupied counts. Pure and unit tested.
- **formatWhen** (`relativeTime.ts`): AC-13's activity time rule in Asia/Manila, plus the absolute status date format. Pure and unit tested (Manila midnight, the 6 day boundary, other years).
- **Summary facts** (`summaryFacts`): AC-13 as a function of the person, workload row and open tickets payload, returning an ordered list; the component only renders it.

### URL contract

`/users?status=inactive&role=MECHANIC,CHIEF_MECHANIC&garage=<id>,none&work=free&sort=work&dir=asc&q=ana&page=2`

| Key | Values | Default (left out) |
|---|---|---|
| `status` | `inactive`, `deleted` | Active |
| `role` | comma separated catalog codes (shape checked as today) | none |
| `garage` | comma separated garage ids and `none` | none |
| `work` | `occupied`, `free` (ignored outside Active) | none |
| `sort` | `name`, `role`, `garage`, `work` (`work` reads as `name` outside Active) | `name` |
| `dir` | `asc`, `desc` | the sort key's default |
| `q`, `page` | as today | |

`garages=none` reads as `garage=none` and is rewritten on the next write. Unknown garage ids are dropped once the garage list loads. The open dialog is not in the address (it would fight `ConfirmProvider`, which answers open prompts "no" on any URL change).

### Web structure

In `welinc-web-vrms/src/features/user-management/`:
- `pages/UsersPage.tsx`: tabs, filter bar, table, dialog host.
- `components/UserTabs.tsx` (with the no garage chip), `components/UserListFilters.tsx` (multi select Role and Garage with chips), `components/usersColumns.tsx` (sortable headers, Work cell, hover hint).
- `components/person/PersonDialog.tsx` holds a small view stack (`person`, `reassign`, `reassignAll`, plus a pushed crew member) so steps and the crew back link never open a second modal. Children: `PersonHeader`, `SummaryLine`, `OpenTicketsSection` (rows and `⋯` menu), `ReassignStep`, `ReassignAllStep`, `CrewSection`, `GaragesSection` (absorbs `MechanicGarageField` and `PersonGaragesField`).
- `lib/`: `userFilters.ts` (multi values, tab, sort, URL), `personGarages.ts`, `workSort.ts`, `summaryFacts.ts`, `reassignAll.ts`, `crew.ts`, `relativeTime.ts` (or reuse the app's date helper if one already formats "Today 08:10").
- `DataTable` (shared) gets opt in sortable headers and opt in row keyboard navigation; both default off so other tables don't change.
- Removed at the end: `UserStatusTiles.tsx`, `UserNoGarageLine.tsx`, `ReassignDialog.tsx`, `TeamPersonDialog.tsx`, `MechanicOpenTickets.tsx` (once nothing imports them).
- The dev fixture (`features/dev-ui/worst-case/usersData.ts`) gains the new fields, a busy lead with 10 crew, a mechanic with 9 tickets (3 overdue), an inactive mechanic still holding tickets, and long names, so the web work builds before the backend lands.

### Backend structure

In `welinc-backend-vrms/src/`:
- `prisma/schema.prisma` + the migration.
- `modules/vrms/directory/people-copy.ts`: `statusChangedAt` stamping; `list()` and `toTeamPerson` return both new fields.
- A `PersonActivity` provider (in the auth module, called from `JwtAuthGuard` after a user token is accepted and after `accountCheck.confirm`; service tokens and the poll routes skip it): one conditional `updateMany` (`lastActiveAt` null or older than 10 minutes), fired without awaiting; failures log at debug and never reach the request. An in memory map of the last attempt per user in this replica skips the write for 10 minutes (set before the write; entries older than 10 minutes are swept so the map stays small). The conditional write is the real guard across replicas; the map only saves round trips. A person with no `vrms_people` row updates 0 rows.
- `modules/vrms/mechanic-work.service.ts`: `rosterWithOpenStatuses` also selects `dueAt` and the `AT_SHOP` outside jobs to count `overdue` with `isLate` (it already selects `isLead`); `workload()` returns `overdue` and `isLead`. `openTickets()` selects `issues` ordered by `createdAt`, `id` with `take: 1`, `_count.issues`, vehicle make and model, `dueAt`, the `AT_SHOP` outside jobs and `garageId`; sorts as AC-26; builds `current` and `lastJobDoneAt` as in Value sourcing.

### Security

- Unchanged gates: the page and `/vrms/people` stay behind `team.manage` (Admin only, `adminOnly` in the catalog); garage edits behind `team.garages.manage`; Reassign and Unassign behind `ticket.assign` in the UI and on the assignment route.
- `lastActiveAt` is staff activity, shown only to holders of `team.manage`. It records a time only (no IP, no device), coarse to 10 minutes.
- Open tickets keep the garage scope: `current`, `overdue` and `lastJobDoneAt` are worked out from the tickets the viewer can read, except `lastJobDoneAt`, which reads only the person's own audit rows (a time, no ticket shown).
- The server still refuses changes to your own garages (403); the UI hides the controls.

### Critical test scenarios

- Backend unit: workload `overdue` matches `isLate` (On hold past due counts, Pending approval never, a late outside job counts), verifies **AC-25**.
- Backend unit: open tickets sort (overdue, due, nulls last), `work` is the first issue, `current` prefers the running timer, ignores a timer on an unreadable or not In progress ticket and falls back to the latest In progress start, `lastJobDoneAt` finds a move to For verification even behind 200 newer status moves by that actor, verifies **AC-26**.
- Backend unit: the activity touch writes only when the stored time is older than 10 minutes, skips service tokens and the poll routes, and a failing write leaves the request untouched; `applyPerson` stamps `statusChangedAt` only on an active or deleted change and never writes `lastActiveAt`, verifies **AC-27**.
- Web unit: URL read and write (multi values, defaults left out, `garages=none`, bad values), the Garage rule, the no garage count, every sort key and its ties, verifies **AC-1** to **AC-6**.
- Web unit: the workload missing fallback (dash cells, Work filter and sort disabled, chip hidden) and old payloads without the new fields, verifies **AC-11**, **AC-28**.
- Web unit: `summaryFacts` for inactive, deleted, admin, limited off roster, occupied with and without `current`, free with and without a last job, lead with a temporary role; `formatWhen` at Manila midnight, the 6 day boundary and another year, verifies **AC-13**.
- Web unit: `suggestReassignments` (free first, garage next, load counted across the list, nobody already on the ticket, no candidate gives Keep, reason text) and `crewOf` (selection, unlimited lead, no home garage left out, sort, counts), verifies **AC-18**, **AC-20**.
- Web unit: Undo writes nothing when the value changed since the save, and the dialog stays open when a save moves the person out of the filter, verifies **AC-22**, **AC-24**.
- Manual (no Playwright until lock-in): Reassign all with one stale ticket shows 4 moved and 1 to retry, verifies **AC-19**.

## Build plan

The UI refresh phase builds Facade first: the web pages build on the fixture while the backend adds its fields, then they connect. Tasks B1 to B3 and W1 to W3 run in parallel (two builders); W4 waits for B1 to B3 to merge.

**Backend (one builder, branch `feat/users-page-redesign` in welinc-backend-vrms)**
- **B1**: migration and people copy: the two columns, `statusChangedAt` stamping in `applyPerson`, both fields on `GET /vrms/people`, satisfies **AC-27**, **AC-28**.
- **B2**: the activity touch in `JwtAuthGuard` with its throttle and tests, satisfies **AC-27**.
- **B3**: workload `overdue` and `isLead`; open tickets fields, sort, `current` and `lastJobDoneAt`, with unit tests, satisfies **AC-25**, **AC-26**, **AC-28**.

**Web (one builder, branch `feat/users-page-redesign` in welinc-web-vrms)**
- **W1**: list on the fixture: tabs and counts, multi filters with chips, the Garage rule and no garage chip, the URL contract, sortable headers, Work cell with overdue, hover hint, keyboard rows, 25 per page, inner scroll, states, phone fallbacks, with unit tests for the pure libs, satisfies **AC-1** to **AC-11**, **AC-29**.
- **W2**: person dialog on the fixture: shell and header, summary line with `formatWhen`, open tickets rows and menu, Reassign step, empty and loading states, Garages block with in place edit and Undo, satisfies **AC-12** to **AC-17**, **AC-22** to **AC-24**.
- **W3**: Crew with the back link view stack, and Reassign all (rule, step, one by one save with per row results), satisfies **AC-18** to **AC-21**.
- **W4** (after B1 to B3 merge): read the real fields (types optional), drop fixture only fallbacks that no longer apply, remove the old components, sweep (lint, typecheck, `build:local`, unit tests), satisfies **AC-28**, **AC-30**.

Each task ends green and committed. No `/check verify` or `/test` until the page is locked in.

## Migration plan

**Strategy**: no migration needed beyond one additive, nullable migration. Backend first or web first both work: the web reads every new field as optional (AC-28).
**Rollback**: revert the web PR to get the old page back; the new columns can stay.

## Consequences

- The dialog's ticket rows lead with the work, not the plate. This is a written exception to the "plate leads" rule in `docs/context/vrms/design.md` (Naming a ticket): only in the person dialog, plate first when a ticket has no issue, and every other ticket list keeps plate first.
- "Last active" means last active in VRMS (web or phone), not the last suite sign in. Someone who signs in to the portal for VMMS only does not move it.
- "Last job done" counts only moves to For verification made by the person themselves; a ticket a Chief sent for them does not count.
- Reassign all can end half done (some moved, some not). That is shown honestly with a retry instead of hidden behind an all or nothing save. Its suggestions use the open counts from when the step opened; another Admin or Chief moving work meanwhile can unbalance them, though each move still passes its own stale check.
- No backfill: people already inactive or deleted at deploy show "Deactivated" or "Deleted" without a date until their state changes again. Restoring a deleted person also stamps `statusChangedAt` on an Active row, which nothing shows.
- `noGarageCount` widens to mechanics with no home garage, so the amber chip's number goes up on staging.
- Every authenticated request (polls excepted) may trigger one small conditional write per person per 10 minutes.
- The phone layout is only kept usable here; it needs its own round.

## Follow-up

- Phone version: a design round for the Users page and dialog at 375px after this build, then a build task.
- `MechanicOpenTickets` and `ReassignDialog` were shared with nothing else at the time of writing; if the Chief dashboard's Team dialog wants the new rows, it can reuse `OpenTicketsSection`.
- Temporary role end dates are not in VRMS's directory copy; the summary says "Temporary role" without a date until the directory carries it.
