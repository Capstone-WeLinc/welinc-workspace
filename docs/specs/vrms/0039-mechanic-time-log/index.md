# 0039. Mechanic time log

**Date**: 2026-12-03
**Status**: Proposed
**Scope row**: [77. Mechanic time log](../../../scope/vrms/repair-workflow.md#77-mechanic-time-log--in-progress--from-spec-0035-child-0002) (from spec 0035 child 0002, AC-10 and its Follow-up)

## Summary

Each mechanic gets a stopwatch per truck. Start work (or Resume) starts it, Pause stops it, and leaving In progress stops it for everyone on the ticket. It works on the phone (offline too, with the phone's own time) and on the web ticket, and nobody can run two at once. A clock left running stops itself at the shift end (a setting), and ticking a step with the clock off offers to start it from your last activity. At send, each issue's hours come filled in from the log. At verify, the chief sees the hours against the known fix's usual time and against what was typed. Every entry shows where it came from (Phone, Web, offline, auto stop, chief) so faked time is visible. Only a chief or admin can fix an entry, with a reason, never their own. A small report on the Analytics page shows each mechanic's logged hours and their efficiency against the usual times.

## Requirements

**User stories**:
- As a Mechanic, I want my clock to start when I start work and stop when I pause or send, so my hours add up without guessing.
- As a Mechanic in a dead spot, I want Start and Pause to count at the time I tapped them, so a lost signal doesn't cost me time.
- As a Mechanic, I want to see today's total and to be reminded when I forgot the clock, so the log stays right without effort.
- As a Chief Mechanic, I want to see each issue's hours against the usual time and against the log at verify, and to fix a wrong entry with a reason, so time is honest and checkable.
- As an Admin or Chief Mechanic, I want each mechanic's logged hours and efficiency against the usual times, so I can see who needs help and which jobs run long.

**Acceptance criteria**:

*Entries and the one clock rule*
- **AC-1**: A time entry is one ticket, one person (a `Mechanic` on that ticket), a start, and an end (empty while running). Time is stored to the millisecond and shown as "3 h 15 m" (minutes rounded down); quarter hours appear only in the send form (AC-23).
- **AC-2**: A person has at most one running entry at any time, enforced by the database (a partial unique index on running, not removed entries per person) and by the server's start path. Starting a clock on another ticket first ends the running one at the new start's time (end reason `SWITCH`), in the same transaction, and the answer names it ("Paused ABC 1234").
- **AC-3**: One person's entries never overlap (removed entries excluded). Incoming phone or web times fit into the gaps (AC-11); a chief's edit that would overlap is refused (AC-27).
- **AC-4**: Start is allowed only while the ticket is In progress, for a caller holding `ticket.work` who is assigned to the ticket (a `Mechanic` row with a current `ticket_assignments` row). `ticket.administer` gives no bypass: nobody clocks on a ticket they aren't on. Otherwise: 409 `TICKET_NOT_IN_PROGRESS` or 403 `NOT_ASSIGNED`. Pause is allowed for the entry's own person at any time (it only ends their entry). The detail's `can.clock` is exactly this check.
- **AC-5**: Start and Pause are safe to send twice: a start carries an entry id made by the client, a repeated start with the same id answers the existing entry, and a pause of an already ended entry answers it unchanged unless the pause time is earlier (AC-12). A start on a ticket where the same person already has a running entry (another device) creates nothing: it answers the running entry with `alreadyRunning: true`, and the phone rewrites the entry id of that ticket's waiting time rows to the answered one. A start earlier than that running entry (an offline replay) is not that clock: it gets its own entry, fitted in front and ended where the running one starts (amended 2026-12-08).

*Status, assignment and roster*
- **AC-6**: The caller's own move into In progress (Start work from Assigned, Resume from On hold) starts the caller's clock in the same transaction as the move, at the move's `clockAt` when it carries one (clamped: not later than now plus 2 minutes, not before the ticket's `statusChangedAt` as it stood before the move), else now. The move's audit row stores that time as `effectiveAt` in its `changes`, so the In progress period (AC-11) starts at the tap, not at the arrival. A move into In progress made by someone else (a chief's Return to mechanic, an admin's status override, an unlock) starts nobody's clock.
- **AC-7**: Any move out of In progress (Send for verification, On hold, Outsourced, Cancelled, a status override) ends every running entry on that ticket at the move's server time (end reason `STATUS`). The caller's own entry ends at the caller's `clockAt` when the move carries one, clamped to not later than now plus 2 minutes and not before the entry's start; the audit row stores it as `effectiveAt` too.
- **AC-8**: Removing a person from a ticket (assignment edit, transfer approval) ends their running entry on it at that moment (`UNASSIGNED`). Their entries stay (the assignment row is deleted, as today; the entries are their own table). A person deactivated by the roster sync has their running entry ended (`DEACTIVATED`).

*Phone, offline and web*
- **AC-9**: On the phone, the working on bar's right side shows the clock: running, "1 h 05 m" counting with a Pause button; stopped, a Start button (only while the ticket is In progress). While any clock of yours runs, the bar shows that ticket (ahead of child 0002 AC-10's last worked rule). The ticket screen carries the same control in its header, since the bar hides there.
- **AC-10**: Start and Pause go through the phone's outbox (spec 0035 child 0001) as new kinds `time.start` and `time.pause` in the ticket's lane, each with the phone's tap time and the entry id. Start work and Resume queue their move with `clockEntryId` and `clockAt`, so the clock starts at the tap time even when the move is sent later. Starting a clock on truck B while truck A's runs queues a `time.pause` for A at the same time, in A's lane. The phone shows the change at once with the outbox's Waiting marker.
- **AC-11**: The server accepts a client time unless it is impossible, and then moves it to the nearest possible time and marks the entry `adjusted`: later than now plus 2 minutes becomes now; a span is cut to the first In progress period of the ticket it overlaps (its start moves up to the period start, its end down to the period end), and dropped when it overlaps none; a start before the person's current assignment row's `assignedAt` moves to it (after an unassign and a new assignment, that is the new row); an end past the entry's cap (AC-17) becomes the cap. In progress periods come from the ticket's status changing audit rows (`STATUS_CHANGE`, `STATUS_OVERRIDE`, `UNLOCK`), each at its `effectiveAt` when stored, else its `createdAt`; the current period runs to now. A ticket with no such rows uses one period from `workStartedAt` to now (or to `closedAt`). If the person is no longer assigned when it arrives, it is Not applied ("You're no longer on this ticket"). A time arriving more than 2 minutes after the time it carries marks the entry `offline`. Chief corrections (AC-27) skip the period and assignment clamps; they stay inside the ticket's life (`createdAt` to `closedAt` or now) and must not overlap.
- **AC-12**: Overlaps with time the server already has for that person resolve in the server's favour: the incoming start moves to the end of the earlier entry, the incoming end moves to the start of the later entry (a running entry counts as later from its start, so an incoming entry that starts before it ends at that start), and an entry with nothing left is dropped. A replayed pause only ever moves an end earlier, never later. A pause or clamp that leaves an entry with an end at or before its start deletes that entry (it never held time) and the answer says so. The answer says what was trimmed, and the phone lists it under the ticket's Not applied list as "Trimmed 10:00 to 10:20: you already had time logged then" with Dismiss.
- **AC-13**: A queued time row of a ticket whose earlier status move was Not applied, or whose entry the server never created, is Not applied too (child 0001 AC-6's rule for later rows of that ticket).
- **AC-14**: On the web ticket, a person who is assigned, holds `ticket.work` and sees the ticket In progress gets the same Start and Pause, with the same one clock rule and the same "Paused ABC 1234" note. Entries started or ended there carry the source `WEB`.
- **AC-15**: The phone and the web always show the server's clock: the web ticket updates live through spec 0037's `ticket` signal (Start and Pause call `publish(tx, [{ k: 'ticket', t: [ids] }])` from `notify-channel.ts` with no audit row; corrections and auto stops send it through their audit row's trigger), and the phone reads the clock again when it comes to the foreground and on every ticket refresh.
- **AC-16**: A mechanic sees their own time: the phone's Repairs header shows "Today 5 h 40 m" (your entries today in Asia/Manila, the running one included, worked out on the phone from the cache plus waiting rows), and the web ticket shows "You: 2 h 10 m" next to the ticket's total. No percentages anywhere for mechanics.

*Safety nets*
- **AC-17**: Settings `timelog.shift_start` (default 07:00) and `timelog.shift_end` (default 17:00), Asia/Manila, every day; `shift_end` must be later than `shift_start` on the same day. Each entry's cap is worked out once, when it starts, and stored on it (`cap_at`), so a later settings change never ends a running entry in the past: "that day" is the Manila calendar day of `started_at`; an entry started before that day's shift end is capped at that shift end; an entry started at or after it is capped at its start plus `timelog.overtime_max_hours` (default 3; this cap may fall on the next day). A job every minute ends running entries whose `cap_at` has passed, at `cap_at` (end reason `SHIFT_END` or `OVERTIME_CAP`), writes a System audit row (`TIME_AUTO_STOPPED`), and sends the person the push "Your clock on ABC 1234 stopped at 17:00" (notification type `timelog.auto_stopped`, group "Your work", push on by default, email off, bell not locked, new recipient rule `{ kind: 'person' }` reading the mechanic's `authUserId` from the event data).
- **AC-18**: Ticking a step on the phone while your clock is off and the ticket is In progress asks "Your clock isn't running. Start it from 09:40?" with **From 09:40**, **From now** and **Not now**. 09:40 is the latest of: your last tick on this ticket today, the end of your last entry on this ticket today, the end of your last entry on any ticket, today's shift start, and now minus `timelog.backdate_max_minutes` (default 120). If that is within a minute of now, only **Start now** and **Not now** show. **Not now** keeps the prompt quiet on that ticket for 30 minutes (a phone constant).
- **AC-19**: A start sent with `backdated: true` is marked `backdated`; the server refuses a backdated start earlier than now minus `timelog.backdate_max_minutes` with 400 `BACKDATE_TOO_FAR` (offline replays measure from the tap time, not the arrival).
- **AC-20**: A step tick may carry the phone's tap time (`at`), clamped to not later than now plus 2 minutes and not before the ticket's `workStartedAt`, and stored as `checkedAt`, so ticks made offline keep their real order and time for the split (AC-22).

*Send and verify*
- **AC-21**: Send for verification on the phone (child 0002 AC-19) and on the web fills each issue's Hours stepper from the log; the stepper stays editable (0.25 to 200, quarter steps). With nothing logged on the ticket, the stepper starts empty and stays optional, as today.
- **AC-22**: The fill rule: the logged total is person seconds, every non removed entry of everyone on the ticket added up (two mechanics working the same hour log two hours). One issue gets it all. With several issues, when every issue has at least one ticked step, each logged second of each entry goes to the issue of the first step ticked after that second, by anyone, using the steps' current `checkedAt` (unticked steps don't count; seconds after the last tick go to the last tick's issue); otherwise the total is split evenly.
- **AC-23**: Each issue's share is rounded to the nearest quarter hour, at least 0.25 for an issue that got any time, at most 200. The rounded shares need not add up to the total.
- **AC-24**: At every send (a second send after Return to mechanic included), the server works out each issue's logged share again (`loggedHours`, the AC-22 and AC-23 rule on its own entries after every earlier queued row of that ticket) and stores it next to the entered `hoursSpent`: 0 when nothing was logged on the ticket, empty only on issues sent before this feature. The verify flags read the latest values.
- **AC-25**: At verify (web review and the phone's review screen, child 0002 AC-26), the chief sees one **Things to look at** panel (amended 2026-12-08, board `TICKET-R6-Verify-B`), headed by the count of things found (the total number of pills across issues) in the needs you red ("3 things to look at"; "Nothing to look at" at 0). Per issue it shows a bar of logged hours against the usual time (the full bar is twice the usual time, a tick marks the usual time; no bar when there is no usual time), the line "Logged 4 h 15 m, usual 2 h 30 m, typed 4 h 15 m" (labelled values separated by commas, never middle dots) (screens say "typed", fields keep "entered"; "usual …" is left out when there is no usual time, "typed …" when no hours were entered), and one amber soft square pill per thing found; an issue with nothing found reads "In line". **Time flags**: **Over usual time** or **Under usual time** when entered hours differ from the usual time by more than `timelog.usual_time_flag_percent` (default 50) of it; **Typed more than logged** or **Typed less than logged** when entered and logged differ by more than `timelog.entered_gap_flag_percent` (default 25) of the logged hours; **No time logged** when logged is 0 and hours were entered. Over and Under show only when hours were entered and the linked guide has a usual time above 0 (`knowledge.min_samples` past jobs); with no hours entered, no time flag shows. **Work checks**, from data the ticket already holds: **n of N steps not ticked** on an issue with steps (`repair_issue_steps.checked_at` null), with the text of the first unticked step by `position` beside it (unticking already clears `checked_at`); **No fix note** on an issue whose `resolution_note` is empty and whose mechanic did not tick Followed the guide (`followed_known_fix`); **No After photo** when the ticket has no live `PROOF` attachment (possible while the Admin switch `requireAfterToSend` is off, or when the photo was removed after send). The panel itself blocks nothing; Close keeps the spec 0018 photo rule (`requireAfterToClose`). The server computes every pill and adds `verifyChecks` to the ticket detail: per issue `{ flags[], stepsTotal, stepsUnticked, firstUntickedStep, hasFixNote }` and per ticket `afterPhotoCount`, so the web and the phone show the same list. The phone review screen shows the same rows as one stacked card in the same order; this replaces the flag wording of child 0002 AC-26. After Close the heading reads "Closed after review" and the rows stay, computed from current data, with "Closed at 16:21" (the latest `closedAt`, Manila time) under them.
- **AC-26**: The known fix's usual time (`stats.typicalHours`, the median in `knowledge-stats.ts`) counts only issues where `logged_hours is null or (logged_hours > 0 and abs(hours_spent - logged_hours) <= pct / 100 * logged_hours)`, with `pct` the current `timelog.entered_gap_flag_percent` passed into the query. So issues from before this feature still count, and typed hours with no time logged don't.

*Corrections and audit*
- **AC-27**: A holder of `ticket.time.manage` can, on someone else's entry: stop a running clock, change a start or end, add a missed entry for a person on the ticket, or remove an entry. Each needs a reason (5 to 500 characters), writes an audit row with before and after (new audit actions `TIME_STOPPED`, `TIME_CORRECTED`, `TIME_ADDED`, `TIME_REMOVED`, and the job's `TIME_AUTO_STOPPED`, in the same timeline category as step ticks, with timeline labels and their lines in `audit-coverage.spec.ts`), and marks the entry "Corrected" (source `CHIEF`). A removed entry stays, struck through, out of every total. An edit that would overlap another entry of that person is refused with 409 `TIME_OVERLAP`.
- **AC-28**: Nobody fixes their own entries: AC-27 on your own entry answers 403 `OWN_ENTRY`, whatever your keys. Mechanics never edit past entries; they change the send form's hours (AC-21), which the gap flag shows.
- **AC-29**: Entries of a Closed or Cancelled ticket are locked (409 `TICKET_LOCKED`) until the ticket is unlocked through the existing unlock flow.
- **AC-30**: Every entry shows its marks to anyone who can read the ticket: Web (start or end from the web), Offline, Adjusted, Backdated, Auto stopped 17:00, Corrected, and for a removed entry Removed with the reason.

*Web ticket and report*
- **AC-31**: The web ticket (`RepairDetailPage`) shows a Time block in the side panel under Mechanics (`TicketSidePanel`; the page redesign may move it, the content stays): the ticket's total ("Logged 3 h 15 m"), each person's total with a "Running" soft pill while their clock runs and plain muted text otherwise ("Paused at 11:58"; never a coloured dot), and an entries list (start, end, length, marks) that opens from it; the chief controls of AC-27 sit there. Next to the labour cost field, the costs block shows "Logged 3 h 15 m" as a hint; labour cost stays typed. **Layouts** (amended 2026-12-08, generator `design/gen/ticket_r6.py` in the design worktree): the mechanic's view is board `TICKET-R6-Mech-A`, a clock bar under the title with Start or Pause, the running time, a caption ("Running since 10:55. Your clock on NOV 1652 was paused.") and Send for verification, then the Issues card with one click steps, and a People card with each person's total and Entries; the chief's verify view is `TICKET-R6-Verify-B`, the AC-25 panel at the top of the side column with Close ticket and Send back, and a Time card with each person's total and View entries. Without `ticket.costs.view` (Mechanic by default) the ticket shows no Costs card and no peso amount anywhere, the send form included, rather than a masked one. With it, the costs block reads "Typed 7 h 15 m. Logged 6 h 35 m." under the total.
- **AC-32**: The **Mechanic workload** report (spec 0041, AC-12) gets labour columns, gated by `reports.labour.view` on top of the report's own keys, using the report's period and garage filter (amended 2026-12-08; there is no Labour section on Analytics and no separate route). Per mechanic, two figures on two stated bases: **logged repair hours** and **tickets worked**, from entries clipped to the range (removed ones out); and **efficiency**, from tickets whose `closedAt` (the latest close, so a reclosed ticket counts once) falls in the range and whose every issue has a usual time, with each ticket's whole logged time: Σ (the ticket's usual hours × the person's share of its logged seconds) ÷ Σ the person's logged hours on those tickets, shown with "based on N tickets", or blank with "Not enough past jobs" when N is below 3 (amended 2026-12-08: one or two quick jobs read as high as 195%). No direct labour percentage.
- **AC-33**: The demo seed (spec 0032) gives every In progress and finished ticket from the last 12 months realistic entries per assigned mechanic (marks in plausible shares: a few offline, adjusted, backdated, auto stopped and corrected ones, one removed), `loggedHours` on their issues, and a running clock for some mechanics with In progress work.

## Decision

**Chosen option**: one `time_entries` table per ticket and person, run by a server time log service that owns the one clock rule and the fit of client times, driven by the status move path, the phone's outbox and the web ticket, with entered and logged hours both kept on each issue.

**Implementation skills**: `prisma-client-api` (`.claude/skills/prisma-client-api/`) · `prisma-cli` (`.claude/skills/prisma-cli/`) · `nestjs-best-practices` (`.claude/skills/nestjs-best-practices/`)

## Feature design

**Data model** (welinc-backend-vrms, one migration, `20261211000000_mechanic_time_log`):

| Table or change | Fields | Rules |
|---|---|---|
| `time_entries` (new, `TimeEntry`) | `id` uuid primary key (made by the client for Start, by the server otherwise); `repair_ticket_id` uuid FK `repair_tickets` (cascade); `mechanic_id` uuid FK `mechanics`; `started_at` timestamptz(3); `ended_at` timestamptz(3) nullable; `cap_at` timestamptz(3) (AC-17, set at start); `start_source` `TimeSource`; `end_source` `TimeSource` nullable; `end_reason` `TimeEndReason` nullable; `offline` bool default false; `adjusted` bool default false; `backdated` bool default false; `corrected_at` timestamptz nullable; `corrected_by_user_id` uuid nullable; `corrected_by_name` varchar(100) nullable; `removed_at` timestamptz nullable; `removed_by_user_id` uuid nullable; `removed_by_name` varchar(100) nullable; `remove_reason` text nullable; `created_at`, `updated_at` | raw SQL partial unique index `time_entries_one_running` on `(mechanic_id)` where `ended_at is null and removed_at is null` (added to `src/shared/partial-indexes.spec.ts`); check `ended_at > started_at`; index `(repair_ticket_id, started_at)`; index `(mechanic_id, started_at)` |
| enum `TimeSource` | `PHONE`, `WEB`, `SYSTEM`, `CHIEF` | |
| enum `TimeEndReason` | `PAUSE`, `SWITCH`, `STATUS`, `UNASSIGNED`, `DEACTIVATED`, `SHIFT_END`, `OVERTIME_CAP`, `CORRECTED` | |
| `repair_issues` | adds `logged_hours` Decimal(5,2) nullable | set at send (AC-24), never typed |

Relationships: `RepairTicket` 1:N `TimeEntry`; `Mechanic` 1:N `TimeEntry`. Entries stay when the person is unassigned (history); the ticket's cascade removes them only with the ticket.

**Phone** (`vmms_mobile.db`): no new table. `sync_outbox.kind` gains `time.start` and `time.pause` (payload `{ entryId, at, backdated?, source: 'PHONE' }`); `vrms_tickets` cache keeps the detail's `timeLog`. `OFFLINE_DATABASE.md` lists the two kinds and their replay rules.

**Settings** (catalog group "Time log"; a new catalog value type `time`: an int of minutes after midnight, 0 to 1435 in steps of 5, shown as a time input; it touches the `ValueEntry` type and validation in `src/settings/catalog.ts`, the settings save DTO, the web Settings page field, and the phone's settings read):

| Key | Type | Default | Range |
|---|---|---|---|
| `timelog.shift_start` | time | 07:00 | |
| `timelog.shift_end` | time | 17:00 | after `shift_start` |
| `timelog.overtime_max_hours` | int, hours | 3 | 1 to 12 |
| `timelog.backdate_max_minutes` | int, minutes | 120 | 15 to 240 |
| `timelog.usual_time_flag_percent` | int, percent | 50 | 10 to 200 |
| `timelog.entered_gap_flag_percent` | int, percent | 25 | 5 to 100 |

**Permissions** (welinc-auth `prisma/catalog/vrms.ts`, group Tickets and Records, and welinc-backend-vrms `src/auth/permissions/catalog.ts`; no token change, the keys reach VRMS through the existing permission matrix sync):

| Key | Label | Defaults (Admin, Chief Mechanic, Mechanic) |
|---|---|---|
| `ticket.time.manage` | Fix other people's time entries | on, on, off |
| `reports.labour.view` | See the labour report | on, on, off |

Running your own clock reuses `ticket.work` plus being assigned. A custom role gets both new keys off. welinc-auth deploys first; until it does, VRMS treats the keys as off (fixes and the report stay hidden), which fails safe.

**State of one entry**: running (`ended_at` empty) → ended (by `PAUSE`, `SWITCH`, `STATUS`, `UNASSIGNED`, `DEACTIVATED`, `SHIFT_END`, `OVERTIME_CAP`, or a chief stop `CORRECTED`) → optionally corrected (times changed, `corrected_at` set) → optionally removed (`removed_at` set, out of totals). A removed entry never comes back; a chief adds a new one instead.

**API surface** (welinc-backend-vrms, under `/vrms`):

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/repairs/:id/time/start` | POST | `entryId` uuid (req), `at` ISO (opt, default now), `backdated` bool, `tappedAt` ISO (opt, only with `backdated`: the tap, which AC-19 measures from and the offline mark reads), `source` `PHONE`\|`WEB` | `entry`, `alreadyRunning`, `switched` (`{ entryId, ticketId, plate }` or null), `adjusted`, `trimmed[]` | `ticket.work` + assigned | 403 `NOT_ASSIGNED`, 409 `TICKET_NOT_IN_PROGRESS`, 400 `BACKDATE_TOO_FAR`, 409 `NOTHING_LEFT` (fully overlapped), 409 `ENTRY_ID_TAKEN` |
| `/repairs/:id/time/pause` | POST | `entryId` (req), `at` (opt), `source` | `entry` (null when deleted), `deleted`, `adjusted`, `trimmed[]` | the entry's own person | 404 `ENTRY_NOT_FOUND` |
| `/repairs/:id/status` | PATCH (existing) | adds `clockEntryId` uuid (opt), `clockAt` ISO (opt), `clockSource` (opt) | adds `timeLog` | as today | as today |
| `/repairs/:id/issues/:issueId/steps/:stepId` | PATCH (existing) | adds `at` ISO (opt) | as today | as today | as today |
| `/repairs/:id` | GET (existing) | | adds `timeLog`: `entries[]` (id, person id and name, start, end, length seconds, sources, end reason, marks, removed reason), `totals` (`allSeconds`, `perPerson[]` with `isMe`, `running`, `runningSince`, `lastEndedAt`; everyone assigned is listed, even with no time), `mineSeconds`, `myRunningEntryId`, `asOf`, `suggestedHours[]` (`issueId`, `hours`: the AC-22 and AC-23 fill, for the web's send form), `can` (`clock`, `manage`), `rules` (`shiftStartMinutes`, `shiftEndMinutes`, `backdateMaxMinutes`, for the phone's nudge); `verifyChecks.issues[]` (AC-25) adds `loggedHours`, `usualHours`, `enteredHours` and the time flags `OVER_USUAL`, `UNDER_USUAL`, `TYPED_MORE`, `TYPED_LESS`, `NO_TIME_LOGGED` | as today | |
| `/repairs/:id/time/entries` | POST | `mechanicId`, `startedAt`, `endedAt`, `reason` | `entry` | `ticket.time.manage` | 403 `OWN_ENTRY`, 409 `TIME_OVERLAP`, 409 `TICKET_LOCKED`, 400 person not on ticket |
| `/repairs/:id/time/entries/:entryId` | PATCH | `startedAt` (opt), `endedAt` (opt), `reason` | `entry` | `ticket.time.manage` | 403 `OWN_ENTRY`, 409 `TIME_OVERLAP`, 409 `TICKET_LOCKED` |
| `/repairs/:id/time/entries/:entryId/stop` | POST | `reason` | `entry` | `ticket.time.manage` | 403 `OWN_ENTRY`, 409 not running |
| `/repairs/:id/time/entries/:entryId/remove` | POST | `reason` | `entry` | `ticket.time.manage` | 403 `OWN_ENTRY`, 409 `TICKET_LOCKED` |
| `/time/me/today` | GET | | `seconds`, `running` (`{ entryId, ticketId, plate, startedAt }` or null) | signed in mechanic | |

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Start, pause | entry id | the client's random UUID (phone outbox row, web click) |
| Start, pause | time | `at` from the client (phone tap time, web click), clamped by AC-11; now when absent |
| Start, pause | source | `source` in the body (`PHONE` or `WEB`); `SYSTEM` for status, roster and job ends; `CHIEF` for corrections |
| Clamp | ticket's In progress periods | the ticket's `STATUS_CHANGE`, `STATUS_OVERRIDE` and `UNLOCK` audit rows (`changes` holds before and after status), each at `effectiveAt` when stored (AC-6, AC-7) else `createdAt`, read with the `(repair_ticket_id, created_at)` index; no rows: `workStartedAt` to now or `closedAt` |
| Clamp | assignment start | `ticket_assignments.assigned_at` of the current row |
| `offline` mark | arrival delay | server receive time minus `at` |
| Cap, auto stop | `cap_at` | worked out at start from `timelog.shift_end`, `timelog.overtime_max_hours` and the Manila day of `started_at` (fixed +08:00) |
| Push | recipient | `Mechanic.authUserId` of the entry's mechanic, put in the event data |
| Nudge time | last tick | the ticket's steps `checked_at` where `checked_by_email` is the person's, from the cached detail plus waiting tick rows |
| Nudge time | last entry ends | cached `timeLog.entries` plus waiting time rows |
| Nudge time | window | `timeLog.rules` on the cached ticket detail |
| Today total | seconds | the phone: cached entries plus waiting rows; the web: `mineSeconds`; the server: `/time/me/today` |
| Send prefill | issue hours | AC-22 and AC-23 on the cached entries and step `checked_at` (phone) or `timeLog.suggestedHours` (web) |
| Send | `loggedHours` | the server's own entries at send, AC-22 and AC-23 |
| Verify | usual time | the linked known fix's `stats.typicalHours` (existing, null under `knowledge.min_samples`) |
| Verify | flag thresholds | `timelog.usual_time_flag_percent`, `timelog.entered_gap_flag_percent` |
| Verify | work checks | `repair_issue_steps` (`checked_at`, `position`, `text`), `repair_issues.resolution_note`, live `attachments` of kind `PROOF` on the ticket; computed on the server into `verifyChecks` (AC-25) |
| Report | efficiency | Σ (ticket's usual hours × person's share of the ticket's logged seconds) ÷ Σ person's logged hours on those tickets; tickets closed in the range with a usual time on every issue |
| Push | plate | the ticket's vehicle plate |

**Server rules** (one `TimeLogService` in `src/modules/vrms/time-log/`, every write inside one transaction holding `pg_advisory_xact_lock` on the person, so two devices of one person can't race):
- Start: idempotent on `entryId`; a running entry of the same person on the same ticket is answered with `alreadyRunning: true` (AC-5); end the person's running entry on another ticket at the start time (`SWITCH`); set `cap_at`; fit the new entry into the gaps (AC-11, AC-12); if a later entry already exists, the new entry ends at that entry's start; publish the `ticket` signal for both tickets after commit.
- Pause: end at `min(existing end, at)` for an ended entry, else at `at`; never later than the cap.
- The status move (`apply-status-move.ts`), the status override, the assignment and transfer paths and the roster sync call the service in their own transaction (AC-6 to AC-8). An old phone that sends Start work without `clockEntryId` still starts the clock (server made id, now).
- `time-log-stop.job.ts`, `@Cron` every minute, Asia/Manila, claims entries whose `cap_at` passed with one update per entry (`where ended_at is null`), so two replicas never stop one twice.

**Key invariants**:
- At most one running, not removed entry per person (database index).
- One person's not removed entries never overlap (service, under the per person lock).
- An entry never ends after its cap; a replay never moves an end later.
- Totals, the send fill, the report and the usual time never count removed entries.
- Plain Start and Pause write no audit row (the entry is the record); every other change to an entry writes one.

**Security model**: your own clock needs `ticket.work` and an assignment on the ticket; nobody clocks for someone else. Fixes need `ticket.time.manage` and never touch your own entries (checked on the entry's mechanic against the caller, after the key). The report needs `reports.labour.view`. Entries are readable by anyone who can read the ticket. Marks are honesty signals, not proof: a client can claim `source` or its clock, which is why the server clamps times, keeps the arrival delay and shows the marks to the chief. No location data is collected.

**Configuration required**: no env vars. Six settings above; two permission keys; one notification type (`timelog.auto_stopped`, group "Your work", push on, email off, bell not locked) with the new recipient rule `{ kind: 'person' }` added to `RecipientRule`.

**Critical test scenarios** (backend unit tests on the service and rules; phone unit tests on replay and the fill rule; no UI tests until the screens are locked):
- Start work offline at 09:00, tick at 09:40, pause at 10:00, reconnect at 10:40: one entry 09:00 to 10:00 marked offline, the tick at 09:40. Verifies **AC-10**, **AC-11**, **AC-20**.
- Start on truck B while A runs, on two devices at once: A ends at B's start, one running entry. A second start on the same ticket from the web answers the running entry. Verifies **AC-2**, **AC-5**.
- Lane A held back by a failing row while lane B replays: B starts at 10:00; A's start (09:00) then arrives and ends at 10:00 (B counts as later); A's pause at 10:00 changes nothing. Verifies **AC-12**, **AC-13**.
- Start work queued offline at 09:00 and sent at 10:40, with a start at 09:45 behind it: the period starts at 09:00 (`effectiveAt`), so the 09:45 entry keeps its time. Verifies **AC-6**, **AC-11**.
- Offline entry 10:00 to 10:30 arrives after a web entry 10:20 to 11:00: stored as 10:00 to 10:20, trimmed note on the phone. Verifies **AC-12**.
- Pause at 09:50 replayed after a switch already ended the entry at 10:00: the end moves to 09:50. Verifies **AC-12**.
- Another mechanic sends for verification while mine runs: mine ends at the move. A chief's Return starts nobody's clock. Verifies **AC-6**, **AC-7**.
- Clock left running: ended at 17:00 with a push; a start at 18:00 ends at 21:00. Verifies **AC-17**.
- Backdated start 3 hours back answers `BACKDATE_TOO_FAR`. Verifies **AC-19**.
- Two issues, ticks at 09:30 (issue 1) and 10:15 (issue 2), logged 09:00 to 10:30: 0.5 h and 1 h. Two mechanics both 09:00 to 10:30: 1 h and 2 h. No ticks on one issue: even split. Verifies **AC-22**, **AC-23**.
- Settings change shift end from 17:00 to 15:00 at 16:00: a clock started at 08:00 still stops at 17:00 (its `cap_at`). Verifies **AC-17**.
- Entered 2 h, logged 3.25 h, usual 1.5 h: Typed less than logged and Over usual time; the issue leaves the median. Verifies **AC-25**, **AC-26**.
- A chief edits their own entry: 403 `OWN_ENTRY`; edits another's on a closed ticket: 409 `TICKET_LOCKED`; an overlapping edit: 409 `TIME_OVERLAP`. Verifies **AC-27** to **AC-29**.
- A person without `reports.labour.view` runs Mechanic workload: no labour columns on screen or in files. Verifies **AC-32**.

## Build plan

Tracer Bullet: a thin thread from the database to the phone first, then each slice end to end.

1. welinc-auth: the two keys in `prisma/catalog/vrms.ts` with their defaults, its catalog test. Branch and PR into `development`; it deploys before step 2's backend. Satisfies **AC-27**, **AC-32** (keys).
2. Backend thread: the migration, the enums, the partial index (and its guard test), `TimeLogService` start and pause with the lock, idempotency, the clamp and the gap fit, the two endpoints, `timeLog` on the detail, the `ticket` signal, `/time/me/today`, the two keys in the backend catalog. Unit tests for every rule. Satisfies **AC-1** to **AC-5**, **AC-11**, **AC-12**, **AC-15**, **AC-16**.
3. Backend status and assignment wiring: own move starts, leaving In progress ends all, override, unlock, unassign, transfer, roster deactivation, `clockEntryId` and `clockAt` on the move with `effectiveAt` on its audit row. Satisfies **AC-6** to **AC-8**, **AC-11**.
4. Phone thread: the two outbox kinds and their replay rules (Not applied, trimmed notes), Start work and Resume carrying the clock fields, the switch pause, the working on bar control and the ticket header control, the Today header. Satisfies **AC-9**, **AC-10**, **AC-12**, **AC-13**, **AC-16**.
5. Web ticket: the mechanic layout (board `TICKET-R6-Mech-A`, clock bar under the title), the People card with entries and marks, live updates, the labour cost hint; without `ticket.costs.view` the detail and send form payloads (web and phone) carry no money fields and the web shows no Costs card. Satisfies **AC-14**, **AC-15**, **AC-30**, **AC-31**.
6. Safety nets: the `time` setting type (catalog type and validation, save DTO, web Settings field, phone settings read) and the six settings, `cap_at`, the stop job with `TIME_AUTO_STOPPED` (audit category, label, coverage line), the `person` recipient rule and `timelog.auto_stopped`; the step tick `at`, the backdated start check, the phone nudge. Satisfies **AC-17** to **AC-20**.
7. Send: the server's split and `loggedHours` at send; the phone and web prefill with the same rule (shared test cases in both repos). Satisfies **AC-21** to **AC-24**.
8. Verify: `verifyChecks` on the ticket detail (time flags and work checks, AC-25), the Things to look at panel on the web review (board `TICKET-R6-Verify-B`) and the phone review screen; the usual time leaves out gap flagged issues. Satisfies **AC-25**, **AC-26**.
9. Corrections: the four chief endpoints with their audit actions (category map, timeline labels, `audit-coverage.spec.ts` lines) and the lock rule, the chief controls on the web Time block. Satisfies **AC-27** to **AC-30**.
10. Labour columns on the Mechanic workload report with their key gate (spec 0041, AC-12). Satisfies **AC-32**.
11. Demo seed: entries and `loggedHours` per spec 0032's rules; `OFFLINE_DATABASE.md` kinds. Satisfies **AC-33**, **AC-10**.

## Migration plan

**Strategy**: no data migration; additive schema and deploy order.
**Phases**:
1. welinc-auth (keys) to staging; its catalog sync adds them with the defaults.
2. welinc-backend-vrms (migration, endpoints, job). Tickets already In progress have no entries: their send form falls back to typed hours (AC-21), and the next own Start work or Start starts a clock.
3. welinc-web-vrms and the phone app. An older phone keeps working: its Start work still starts the clock on the server (now, server made id); it just lacks Pause until it updates.
**Rollback**: revert the backend and front ends; the new table and column are unused by old code, so they can stay.
**Risks**: the auto stop job on two replicas (handled by the claim update); a wrong phone clock (clamped and marked); the merge freeze from the evening of Dec 4 to the end of the Dec 5 mock (nothing of this merges in it).

## Consequences

**Positive**:
- Hours become measured, so the known fix's usual time, the verify check and the report rest on real numbers.
- Faked time is visible (marks, the gap flag, the chief's correction trail) without location tracking.
- Offline work keeps its real times, following the app's one conflict rule.

**Negative / tradeoffs**:
- More moving parts on every status move (the clock calls sit in the move's transaction).
- Mechanics must use Pause for breaks; a forgotten pause over lunch counts until the nudge, a chief or the shift end catches it.
- The issue split is an estimate from tick times; the stepper stays editable because of it.
- Client claimed sources and clocks can still be gamed in small ways; the design makes it visible, not impossible.

**Neutral**:
- Two new permission keys and six settings for admins to learn.
- `typicalHours` shifts as logged hours replace typed guesses.

## Follow-up

- [ ] Ticket boards (2026-12-08): the truck card shows a model year, but VRMS stores none. At build, drop the Year row unless VMMS exposes it.
- [ ] PM list (Jira), 2026-12-08: the verify panel now also lists work checks (unticked steps, no fix note, no After photo), and mechanics see no costs on a ticket.

- [ ] Lead: set the merge order (migration `20261211000000_mechanic_time_log` sorts after the existing `20261210…` one).
- [ ] PM list: Jira wording for row 77 (below in the report), and the two new welinc-auth keys `ticket.time.manage` and `reports.labour.view`.
- [ ] Build right after row 76 merges (its working on bar leaves room for the control). Nothing merges in the freeze from the evening of Dec 4 to the end of the Dec 5 mock.

## Rationale

Reasoning, options and the industry check: see [rationale.md](rationale.md).
