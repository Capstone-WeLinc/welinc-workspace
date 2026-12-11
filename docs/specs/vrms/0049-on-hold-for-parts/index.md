# 0049. On hold: a hold with a reason, an expected date and a paused due clock

**Date**: 2026-12-10
**Status**: Accepted (cross checked 2026-12-10 by a second model; 18 findings applied)
**Updated**: 2026-12-10 (cross check: reason codes on lookup values, due date writers refused while held, phone clock fields and offline kinds, reject after resume, one BMS update per action, transfers while held, every lateness reader listed, concurrency, notification defaults)
**Scope**: VRMS feature 31 (On hold for parts). It also sets the hold rules that feature 43 (stuck and stale alerts) builds on, and settles the "time on hold extends the due date" candidate of feature 75.
**Builds on**: [0014](../0014-ticket-status-lifecycle/index.md) (moves M7 and M8, switched on here), [0010](../0010-data-model-v2/index.md) (the `TicketHold` sketch, replaced by the model below), [0015](../0015-chief-mechanic-role/index.md) (Chief default for the approve key), [0030](../0030-deadlines-fix-time-estimates/index.md) (due dates, `setDueAt`), [0033](../0033-admin-status-override/index.md) (override), [0034](../0034-transfer-requests/index.md) (the request and decide pattern), [0038](../0038-outsourced-repairs/index.md) (shop dates), [0039](../0039-mechanic-time-log/index.md) (clocks stop and start with the moves), [0027](../0027-navigation-redesign/index.md) (sub pages and nav counts), [0047](../0047-dashboard-by-garage/index.md) (Need you), [0041](../0041-reports/index.md) (reports), [0046](../0046-branches/index.md) (garage scope)

## Summary

A mechanic who cannot go on with a job puts the ticket **On hold**: they pick a reason from an Admin list, give the date work can go on, and for a parts hold list the missing parts. The ticket goes On hold at once and every clock on it stops. The Chief then confirms or rejects the hold, even after it has ended. While a ticket is on hold its due clock is paused: the due date (and the expected back date BMS sees) moves with the expected date, and the ticket only counts as late when that expected date passes ("Parts late"). Someone resumes the ticket by hand when the parts are in, and the listed parts are then offered as the ticket's part lines. Holds show on an On hold sub page with a sidebar count, as a banner on the ticket, as Need you rows on the dashboard, in the phone app, and in a new Holds report. Two Admin settings set how long an unconfirmed hold may wait and how long a hold may last before it is flagged.

## Requirements

**User stories**:
- As a mechanic, I want to put a ticket on hold from my phone with the reason and the parts I'm waiting for, even with no signal, so the ticket says why it's stopped and my clock stops.
- As a Chief Mechanic, I want to confirm or reject a hold, so a hold is never used to hide a slow job.
- As a Chief or Admin, I want a held ticket's due date to stand still while it waits and to see which holds are past their expected date, so Overdue means a slow repair, not a late parts delivery.
- As BMS Operations, I want the truck's expected back date to move with the hold, so I plan trips on a true date.
- As an Admin, I want to report time on hold by reason, so I can see where parts delays cost us downtime.

**Acceptance criteria**:

*Data and moves*
- **AC-1**: `LookupValue` gains `code` (nullable varchar 20, unique per `list` where set). Codes are fixed: a rename changes `name` and `nameKey`, never `code`. A new lookup list `hold_reason` (title "Hold reasons", managed like `transfer_reason` under `lookups.manage`). The migration seeds, in order: **Waiting for parts** (code `parts`), **Waiting for approval** (`approval`), **Waiting for a tool or equipment** (`tool`), **Other** (`other`). The hold rules read `code`, never the name. Admin may rename any value and add or retire uncoded ones; the lookups service refuses to retire a value that has a code (409 `LOOKUP_CODED`, "This reason is built in; rename it instead").
- **AC-2**: Moves M7 (`IN_PROGRESS` to `ON_HOLD`) and M8 (`ON_HOLD` to `IN_PROGRESS`) switch on through `applyStatusMove` with trigger `hold`; their owner action is this feature's hold routes. No other move or status is added. A hold starts only from `IN_PROGRESS`.
- **AC-3**: A ticket has at most one open hold (`ended_at IS NULL`), enforced by a partial unique index in raw SQL (see Data model). It may be held again after a hold ends; every hold stays on record.
- **AC-4**: Any move out of `ON_HOLD` other than M8 ends the open hold in the same transaction (pattern of `closeWaitingTransfer`), with the end cause named by the move: `OUTSOURCED` (M9), `CANCELLED` (M14), `OVERRIDE` (spec 0033). These ends do **not** write the due date: M9's outsourcing sets the shop date itself, a cancel or an override to Closed or Cancelled finishes the ticket. Only M8 and an override to an open status restore the due date (AC-11).
- **AC-4a**: `ON_HOLD` joins `TRANSFERABLE_STATUSES` (`transfers/transfer-rules.ts`), so a hold no longer System-cancels a waiting transfer request and a held ticket can be transferred (spec 0034's follow up). A test proves a waiting transfer survives M7.

*Putting a ticket on hold*
- **AC-5**: `POST /vrms/repairs/:id/holds` puts a ticket on hold. The caller holds `ticket.work` and is assigned to the ticket, or holds `ticket.hold.approve` and may read the ticket (garage rules of spec 0046). Body: `reasonId`; `note` (optional, required when the reason code is `other`, at most 500 characters); `expectedAt` (required, after the hold's start time and at most 60 days after it); `parts` (list, required and non empty when the reason code is `parts`, otherwise empty: each `name` 1 to 100 characters, `quantity` 1 to 999, `supplier` optional up to 100); `lastUpdatedAt`; and the clock fields of spec 0039 AC-7, `clockAt` (optional: when the phone queued the action, clamped as spec 0039 AC-6, not later than now plus 2 minutes and not before the ticket's `statusChangedAt`). The hold's start time is the clamped `clockAt`, or the server's now. A queued hold whose `expectedAt` has already passed when it arrives is accepted (it is then "Parts late" at once). Answers 201 with the ticket.
- **AC-6**: In one transaction, the hold route: takes the ticket (AC-13a); writes the `TicketHold` and its parts; pauses the due clock (AC-11) through `setDueAt` with `skipBmsUpdate` and `skipDueNotice`; then makes move M7 at the start time with BMS reason "On hold, <reason name in lower case>" (AC-25), so every running clock on the ticket ends with reason `STATUS` (spec 0039 AC-7) and one BMS update carries the new status and date; writes one `HOLD_STARTED` audit row; and notifies (AC-19). A caller who holds `ticket.hold.approve` places the hold already **confirmed** (`decision = CONFIRMED`, decided by themselves); anyone else places it **waiting for confirmation** (`decision = PENDING`).
- **AC-7**: Errors: 409 `STALE` on a stale `lastUpdatedAt`; 400 `INVALID_TRANSITION` when the ticket is not In progress (message from `invalidMoveMessage`); 409 `HOLD_OPEN` when an open hold exists (the unique index is the backstop); 400 `VALIDATION_FAILED` with field messages for the reason, note, date and parts rules; 403 for a caller outside AC-5.

*Confirm and reject*
- **AC-8**: A new permission key `ticket.hold.approve` ("Confirm or reject holds"), added to `catalog.ts` and to welinc-auth's `prisma/catalog/vrms.ts`: on for Admin and **on for Chief Mechanic** (spec 0015's decision), off for Mechanic. The key count tests in both catalogs go up by one. The welinc-auth catalog change ships first; until VRMS has synced it the key counts as off.
- **AC-9**: `POST /vrms/repairs/:id/holds/:holdId/confirm` and `.../reject` (`ticket.hold.approve`, garage rules, `lastUpdatedAt`) decide a `PENDING` hold, **open or ended**. The requester may never decide their own hold (spec 0014's no self verification rule); an approver's own hold is already confirmed (AC-6). Confirm sets `decision = CONFIRMED` and writes `HOLD_CONFIRMED`. Reject needs `reason` (5 to 500 characters), sets `decision = REJECTED` and writes `HOLD_REJECTED`; then:
  - **open hold**: ends it (end cause `REJECTED`), restores `dueAtBefore` and `dueSourceBefore` through `setDueAt` (skip BMS and notice), then makes move M8 with BMS reason "Hold rejected"; a rejection starts nobody's clock.
  - **ended hold** (resumed, outsourced, cancelled or overridden before anyone decided): no status move. On a ticket still open whose date was restored by AC-11 (end cause `RESUMED` or an override to an open status) and not changed since, the due date moves back by the hold's length (`endedAt − startedAt`) through `setDueAt` (one BMS update, reason "Hold rejected"). Otherwise the date is left alone and only the decision is recorded.
  A hold already decided answers 409 `HOLD_DECIDED`. An undecided hold stays on the Chief's lists (AC-21, AC-23) until decided, ended or not.

*Resume and the expected date*
- **AC-10**: `POST /vrms/repairs/:id/holds/current/resume` (assigned with `ticket.work`, or `ticket.hold.approve`; `lastUpdatedAt`) ends the open hold (end cause `RESUMED`) and makes move M8 with BMS reason "Work resumed". It takes spec 0039's clock fields `clockEntryId`, `clockAt` and `clockSource`, exactly as the status endpoint's Resume does: an assigned caller's clock starts with the move (spec 0039 AC-6). It works on a `PENDING` hold too (the hold ends undecided, AC-9). An approver who resumes a ticket that has no assigned mechanic left (removed or transferred while held) gets 409 `NO_MECHANIC`, "Assign a mechanic first". Nothing ever resumes a hold by itself.
- **AC-11 (pause the due clock)**: When a hold starts, the hold row saves `dueAtBefore`, `dueSourceBefore` and `workLeftMinutes` = the whole minutes from the start to `dueAtBefore`, never below 0 (a ticket already late keeps no extra time). While the hold is open, the ticket's due date is `expectedAt + workLeftMinutes`, source `HOLD` (new `DueAtSource` value). On M8 (resume) or an override to an open status, the due date becomes the end time plus `workLeftMinutes` and the source goes back to `dueSourceBefore`. A ticket with no due date keeps none. Every change goes through `setDueAt`.
- **AC-12 (one writer while held)**: While a ticket is `ON_HOLD`, every other due date writer refuses or skips it:
  - the hand change and reset routes (`ticket-edits.service.ts`) answer 409 `TICKET_ON_HOLD`, "Change the hold's expected date instead";
  - an expedite accept that carries a date (`expedite-decisions.service.ts`) answers the same 409; an accept with no date is allowed;
  - `recomputeDueAt` skips a `HOLD` date always, whatever `includeManual` or `includeOutsource` says, and so does `npm run due:backfill`;
  - issue edits on a held ticket change neither the date nor `workLeftMinutes`.
- **AC-13**: `PATCH /vrms/repairs/:id/holds/current` changes `expectedAt` (same rights as resume; `reason` 5 to 500 characters; `lastUpdatedAt`; optional `clockAt` for a queued change, validated like AC-5 against the hold's start), moves the due date per AC-11 through `setDueAt` (its usual one BMS update; `skipDueNotice`), writes `HOLD_DATE_CHANGED` (before, after, reason), and clears `partsLateNotifiedAt`. The parts list and reason are not editable after the start; a wrong hold is resumed and placed again.
- **AC-13a (concurrency)**: Every hold route takes the ticket with the guarded conditional update on `updatedAt` (as `stampEdit` does) as its first write; confirm and reject bump `updatedAt` too. Hold rows change only with a conditional `updateMany`: `where { id, endedAt: null }` for resume and date change, `where { id, decision: PENDING }` for confirm and reject. A count of 0 answers 409 (`STALE` or `HOLD_DECIDED`).

*Lateness and limits*
- **AC-14 ("Parts late")**: An `ON_HOLD` ticket is late only when its open hold's `expectedAt` is before now, whatever the reason (the UI says "Parts late" for a parts hold, "Hold past its date" otherwise). Every reader of lateness applies this rule to `ON_HOLD` instead of the `dueAt` rule, and loads the open hold where it needs it:
  - `is-late.ts`: `isLate`, `lateTicketWhere`, `notLateTicketWhere`, `stageWhere` (and every select that feeds `isLate` adds the open hold);
  - the overdue filter of `GET /vrms/repairs` and the `overdue` nav and pulse counts;
  - the dashboard's late counts and Need you (AC-21);
  - reports: the due status `CASE` in `report-definitions/ticket-sql.ts` (OVERDUE and DUE_SOON branches), `due-result.ts`, and the `overdue-tickets` report;
  - the due alerts job: `ticket.overdue` and `ticket.due_soon` skip `ON_HOLD` tickets.
  Analytics has no overdue read on `due_at` at spec time; a build that finds one applies the same rule. Every status other than `ON_HOLD` is unchanged.
- **AC-15**: Two new settings in the Thresholds group (catalog in `src/settings/catalog.ts`), never constants: `tickets.hold_confirm_hours` (number, default 24, 1 to 168: an undecided hold older than this is flagged) and `tickets.hold_max_days` (number, default 7, 1 to 60: a hold open longer than this, from its start, is "On hold too long").
- **AC-16**: Feature 43's stuck and stale checks leave `ON_HOLD` tickets out; held tickets are watched only through AC-14 and AC-15. (Recorded here so feature 43's spec reads it.)

*Where holds show*
- **AC-17 (ticket page, web)**: An In progress ticket shows **Put on hold** in its actions for a caller allowed by AC-5. The dialog (pattern of `RequestTransferDialog`) holds: Reason (the `hold_reason` list), Expected back to work (date and time, a calendar like spec 0048 AC-11, quick picks **Tomorrow 08:00** and **In 3 days 08:00**, Asia/Manila), Parts (shown only for the `parts` code: rows of part name, quantity, supplier, add and remove), Note. A held ticket shows a **hold banner** in `TicketBannerStrip`: "On hold, Waiting for parts · since Tue 9:40 (2 d) · back Thu 14", the parts list, the note, "Waiting for the Chief to confirm" while `PENDING`, and "Parts late" in the danger style once AC-14 applies. The banner's actions: **Resume** (AC-10), **Change date** (AC-13, same quick picks), and for approvers on a `PENDING` hold **Confirm** and **Reject** (reason dialog). An ended undecided hold shows a small "Hold to confirm" note with the same two buttons for approvers. While held, the side panel's due date reads "Paused for the hold" (web `DueAtSource` gains `HOLD`, `TicketSidePanel` labels it) and its due edit and reset are hidden. Past holds appear in the timeline through their audit rows.
- **AC-18 (parts after the hold)**: Parts lines of a hold that ended with cause `RESUMED`, `OUTSOURCED` or `OVERRIDE` and were never added are offered to holders of `ticket.costs.edit`, only while the ticket's costs are editable (not locked; the existing parts edit rules). The Costs section shows "Add parts from the hold (n)"; it opens a dialog like `TypicalPartsDialog`, each line prefilled with name and quantity and a unit cost to fill. Ticked lines go through the existing parts edit path (same limits, same `ticketTotal`) and set the hold part's `repairPartId` and `addedAt`; unticked lines can be dismissed (`dismissedAt`). Lines of a rejected or cancelled hold are never offered.
- **AC-19 (notifications)**: Four new types in `NOTIFICATION_TYPES`, all through `notify(tx, …)`, target `REPAIR_TICKET`, `bellLocked: 'none'`, each with its email and push defaults in the settings catalog and an entry in the phone's `vrms/logic/inboxGroups.ts`:

  | Type | Group, severity | To | Email, push | Text |
  |---|---|---|---|---|
  | `hold.requested` | Requests, INFO | holders of `ticket.hold.approve` in the ticket's garage; only for a `PENDING` hold | on, on | "<mechanic> put NBT 6340 on hold: Waiting for parts, back Thu" |
  | `hold.confirmed` | Requests, INFO | the requester while still assigned, else nobody | off, on | "Your hold on NBT 6340 is confirmed" |
  | `hold.rejected` | Requests, WARNING | the requester while still assigned, else the ticket's assigned mechanics | on, on | "Hold on NBT 6340 rejected: <reason>" |
  | `hold.late` | the group of `ticket.overdue`, WARNING | the assigned mechanics and the approvers in the garage; once per hold when AC-14 starts to apply, sent by the due alerts job, stamped `partsLateNotifiedAt` | on, on | "Parts for NBT 6340 were due Tue" |

- **AC-20 (On hold sub page)**: `REPAIR_VIEWS` (backend `repair-views.ts` and web `features/repair/lib/repairViews.ts`) gains `onhold` ("On hold", `/repairs?view=onhold`): every `ON_HOLD` ticket, for callers with `ticket.view_all`, following the garage picker. `GET /vrms/nav/counts` returns its count through the same `viewWhere`. The sidebar shows it under Repair tickets after "Waiting for sign off". Its rows show the plate, the reason, time on hold, the expected date, and a tag "To confirm" or "Parts late"; default sort: late first, then the oldest hold.
- **AC-21 (dashboard)**: Spec 0047's Need you gets three kinds: **Parts late** (`ticket.view_all`, AC-14: "Parts late, expected Tue"), **On hold too long** (`ticket.view_all`, AC-15 `hold_max_days`: "On hold 9 days, waiting for parts") and **Hold to confirm** (`ticket.hold.approve`, any undecided hold, open or ended: "The mechanic put it on hold, waiting for parts"; its age turns amber past `hold_confirm_hours`). The existing **late** kind leaves `ON_HOLD` tickets out, so a held ticket past its date shows once, as Parts late. The order in 0047 AC-13 becomes: late, parts late, BMS, VMMS, shop quote, approval, on hold too long, costs, sign off, hold to confirm, hand off, no mechanic. The age is the hold's `startedAt`, or `expectedAt` for Parts late. The On hold part of the Where they stand bar opens `view=onhold`.
- **AC-22 (phone, mechanic)**: In the shared app (`welinc-mobile-vrms_vmms`), an In progress ticket's "…" menu gets **Put on hold** next to Ask for a transfer, opening a form screen like `TransferFormScreen`: reason chips, expected date (quick picks Tomorrow 08:00, In 3 days 08:00, Pick a date), part lines for Waiting for parts, note. Three new outbox kinds in `vrms/sync/replayRules.ts` work offline and replay in order with the phone's time: `hold.start` (sends `clockAt`), `hold.resume` (sends `clockEntryId`, `clockAt`, `clockSource`, like the Resume move in `vrms/logic/timeLog.ts`, and starts the local clock at once) and `hold.date`. Confirm and reject are online only. A held ticket shows a hold card at the top (reason, since, back date, parts, "Waiting for the Chief" while pending, "Parts late") with **Resume** in place of the main action, and Change date in the "…" menu (a form with the new date, the same quick picks, and the reason AC-13 requires). The working on bar hides for a held ticket (no clock runs). In My tickets, a held ticket stays in the In progress section with "On hold · back Thu" (or "Parts late") in place of its next step. The toasts are "Put on hold" and "Job resumed" (already in `moves.ts`); `moves.ts` maps the two hold actions to the hold routes instead of the status endpoint.
- **AC-23 (phone, chief)**: The chief's To check list gets undecided holds next to transfer requests ("Hold on NBT 6340 from the mechanic, waiting for parts"), opening a sheet with the hold's details and Confirm and Reject (reason). An ended undecided hold stays there until decided.
- **AC-24 (reports)**: The Repair tickets report (`repair-tickets`) gains two optional columns: **Time on hold** (sum over the ticket's holds that were not rejected, open ones counted to now, shown as days and hours) and **Holds** (that count). A new report **Holds** (`holds`, `reports.view`), one row per hold: ticket number, plate, garage, reason, parts (joined text), placed by, started, ended, time on hold, expected date, decision, end cause, late (ended or now after `expectedAt`). Summary strip: holds, total time on hold, share past their expected date, top reason. Below it, a **Time on hold by reason** breakdown: one row per reason with holds, total time on hold, average time on hold and share past their expected date, sorted by total time. Filters, columns and exports follow spec 0041 (period on `startedAt`, garage, reason, decision); the breakdown follows the same filters and goes into the Excel and PDF exports.

*Integration and audit*
- **AC-25**: No contract change. Route 10 (BMS) already sends `ON_HOLD` and `expectedReturnAt`, and route 2 (VMMS) sends `STATUS_UPDATED` `ON_HOLD` as today. `MoveOptions` gains `bmsReason` (the `changeReason` text; default `bmsChangeReason(move.to)`), and `setDueAt` gains `skipDueNotice` (no `ticket.due_changed`; hold notices cover it) beside its existing `skipBmsUpdate`. Each hold action sends exactly **one** BMS update: start "On hold, waiting for parts", resume "Work resumed", reject "Hold rejected", date change the usual due date text from `setDueAt`.
- **AC-26**: New audit actions `HOLD_STARTED`, `HOLD_CONFIRMED`, `HOLD_REJECTED`, `HOLD_ENDED` (carrying the end cause) and `HOLD_DATE_CHANGED`, all in category `STATUS`, each with a `changes` list (reason, expected date, parts, decision, end cause as fields). Writing several rows in one action stamps them 1 ms apart (`stampedAt`).
- **AC-27**: The seed (the seed rules: every state, realistic counts) adds holds across the states: a confirmed parts hold on time, a parts hold past its date, a pending hold under 24 hours and one over, an approval hold, an ended hold whose parts were added, one whose parts wait to be added, a hold resumed before anyone decided, and a rejected hold, spread over the garages. Counts are reasoned in the seed file's comment.

## Decision

**Chosen option**: a hold record of its own (`TicketHold` with parts), placed by the mechanic and taking effect at once, decided afterwards by the Chief (open or ended); the due clock paused by moving `dueAt` with a new `HOLD` source and no other writer while held. Full reasons in [rationale.md](rationale.md).

**Implementation skills**: `nestjs-best-practices` · `prisma-client-api` · `prisma-cli` (raw SQL index, drift check) · `react-hook-form` (the hold dialog) · `shadcn` (dialog and banner) · `ask-sonner` (toasts).

## Feature design

**Data model** (migration `20261214000000_ticket_holds`):

```prisma
enum HoldDecision { PENDING CONFIRMED REJECTED }
enum HoldEndCause { RESUMED REJECTED OUTSOURCED CANCELLED OVERRIDE }
// DueAtSource gains HOLD
// LookupValue gains: code String? @db.VarChar(20)  // fixed; @@unique([list, code])
//                    holds TicketHold[]
// RepairTicket gains: holds TicketHold[]

model TicketHold {
  id                   String        @id @default(uuid()) @db.Uuid
  repairTicketId       String        @map("repair_ticket_id") @db.Uuid
  reasonId             String        @map("reason_id") @db.Uuid          // lookup list hold_reason
  reasonName           String        @map("reason_name") @db.VarChar(100) // copy at the start
  note                 String?       @db.Text
  expectedAt           DateTime      @map("expected_at") @db.Timestamptz(6)
  decision             HoldDecision  @default(PENDING)
  requestedByUserId    String        @map("requested_by_user_id") @db.Uuid // welinc-auth id, no FK
  requestedByName      String        @map("requested_by_name") @db.VarChar(100)
  decidedByUserId      String?       @map("decided_by_user_id") @db.Uuid
  decidedByName        String?       @map("decided_by_name") @db.VarChar(100)
  decidedAt            DateTime?     @map("decided_at") @db.Timestamptz(6)
  decisionReason       String?       @map("decision_reason") @db.Text  // the rejection reason
  startedAt            DateTime      @map("started_at") @db.Timestamptz(6)
  endedAt              DateTime?     @map("ended_at") @db.Timestamptz(6)
  endCause             HoldEndCause? @map("end_cause")
  endedByUserId        String?       @map("ended_by_user_id") @db.Uuid  // null for System
  endedByName          String?       @map("ended_by_name") @db.VarChar(100)
  dueAtBefore          DateTime?     @map("due_at_before") @db.Timestamptz(6)
  dueSourceBefore      DueAtSource?  @map("due_source_before")
  dueAtRestored        DateTime?     @map("due_at_restored") @db.Timestamptz(6) // the date AC-11 wrote at the end, for AC-9's "not changed since"
  workLeftMinutes      Int           @default(0) @map("work_left_minutes")
  partsLateNotifiedAt  DateTime?     @map("parts_late_notified_at") @db.Timestamptz(6)
  createdAt            DateTime      @default(now()) @map("created_at") @db.Timestamptz(6)

  repairTicket RepairTicket     @relation(fields: [repairTicketId], references: [id], onDelete: Cascade)
  reason       LookupValue      @relation(fields: [reasonId], references: [id])
  parts        TicketHoldPart[]

  @@index([repairTicketId, startedAt])
  @@index([decision, endedAt])
  @@map("ticket_holds")
}

model TicketHoldPart {
  id           String    @id @default(uuid()) @db.Uuid
  holdId       String    @map("hold_id") @db.Uuid
  name         String    @db.VarChar(100)
  quantity     Int       @default(1)
  supplier     String?   @db.VarChar(100)
  repairPartId String?   @map("repair_part_id") @db.Uuid  // set when added as a ticket part line
  addedAt      DateTime? @map("added_at") @db.Timestamptz(6)
  dismissedAt  DateTime? @map("dismissed_at") @db.Timestamptz(6)

  hold TicketHold @relation(fields: [holdId], references: [id], onDelete: Cascade)
  @@map("ticket_hold_parts")
}
```

Raw SQL in the same migration: `CREATE UNIQUE INDEX ticket_holds_one_open ON ticket_holds (repair_ticket_id) WHERE ended_at IS NULL;`, the `code` column and its unique index, and the four `hold_reason` values with their codes. Prisma cannot see the partial index: add it to the trigger and index guard (`src/shared/triggers.spec.ts` or a sibling) so a later generated migration that drops it fails the build. `repairPartId` has no foreign key on purpose (a part line may be deleted later; the hold keeps its history).

**API surface** (all under `/vrms`, garage rules of spec 0046, every write with `lastUpdatedAt`):

| Route | Key | Does |
|---|---|---|
| `POST /repairs/:id/holds` | `ticket.work` (assigned) or `ticket.hold.approve` | AC-5, AC-6 |
| `POST /repairs/:id/holds/:holdId/confirm` | `ticket.hold.approve` | AC-9 |
| `POST /repairs/:id/holds/:holdId/reject` | `ticket.hold.approve` | AC-9 |
| `POST /repairs/:id/holds/current/resume` | as the first row | AC-10 |
| `PATCH /repairs/:id/holds/current` | as the first row | AC-13 |
| `POST /repairs/:id/hold-parts/add` | `ticket.costs.edit` | AC-18: `{ lines: [{ holdPartId, unitCost, quantity }], dismiss: [holdPartId] }` |
| `GET /repairs/:id/hold-parts` | `ticket.view` or `ticket.view_all`, ticket readable | AC-18: the offered lines |
| `GET /holds/to-decide?garageId=` | `ticket.hold.approve` | AC-23: undecided holds the caller may decide |
| `GET /repairs?view=onhold` and `GET /nav/counts` | as spec 0027 | AC-20 |

The single ticket response gains `hold: { id, reasonCode, reasonName, note, expectedAt, decision, requestedByName, startedAt, late, parts[], canConfirm, canResume, canChangeDate } | null` (the open hold), `holdToDecide: { id, reasonName, startedAt, endedAt, requestedByName } | null` (an ended undecided hold, for approvers) and `holdPartsToAdd: number`. List rows gain `hold: { reasonName, startedAt, expectedAt, decision, late } | null`. The phone reads the same fields.

`GET /vrms/repairs/:id/hold-parts` (`ticket.view` or `ticket.view_all`, ticket readable) answers the AC-18 offered lines: `[{ id, holdId, name, quantity, supplier }]` (`supplier` may be null), lines of holds ended `RESUMED`, `OUTSOURCED` or `OVERRIDE`, not rejected, neither added nor dismissed. `GET /vrms/holds/to-decide?garageId=` (`ticket.hold.approve`) answers AC-23's undecided holds, open or ended, that the caller may decide (approveHold on the ticket's garage, not their own), oldest start first, at most 200: `[{ holdId, ticketId, plate, reasonName, reasonCode, requestedByName, startedAt, endedAt, expectedAt, late, parts[] }]`, where `parts[]` has the hold-parts item shape and `late` is `(endedAt ?? now) > expectedAt`. Lookup values (`GET /vrms/lookups/:list`) carry `code` (null on uncoded values).

**Value sourcing**:
- The reason list: `hold_reason` lookup values; rules read `code`; `reasonName` is copied at the start so a renamed value does not rewrite history.
- Lateness: `hold.expectedAt` against now (AC-14), worked out on read, never stored.
- "Too long" and "to confirm" flags: `startedAt` against the two settings, on read.
- Due date while held: `expectedAt + workLeftMinutes` (AC-11), written through `setDueAt`.

**Key invariants**:
- One open hold per ticket (unique index), and an open hold exists exactly when the ticket is `ON_HOLD` (every move into `ON_HOLD` is the hold route; every move out ends it).
- While held, only the hold routes write `dueAt`, always through `setDueAt`; status only through `applyStatusMove`.
- One BMS update per hold action.
- A rejected hold gives the ticket no extra time.
- Nobody decides their own hold.

**Security model**: AC-5, AC-8 and AC-9 rights, checked server side through the CASL ability; garage scope per spec 0046; reads follow `ticket.view`/`ticket.view_all` as today. No costs appear on hold data; the parts add route needs `ticket.costs.edit`.

**Configuration required**: settings `tickets.hold_confirm_hours` and `tickets.hold_max_days` (AC-15), the four notification types' email and push defaults (AC-19); permission key `ticket.hold.approve` in both catalogs (AC-8). No env vars.

**Critical test scenarios** (backend unit and db tests; UI checks wait for lock in):
- Assigned mechanic places a parts hold: ticket `ON_HOLD`, hold `PENDING`, running clocks ended `STATUS`, due date = expected + work left, source `HOLD`, exactly one BMS update reading "On hold, waiting for parts" with the new date, no `ticket.due_changed`, `hold.requested` to approvers, verifies **AC-5**, **AC-6**, **AC-11**, **AC-19**, **AC-25**.
- A queued phone hold with `clockAt` 40 minutes ago: start at `clockAt`, `expectedAt` checked against it; with `clockAt` before `statusChangedAt`: clamped, verifies **AC-5**.
- A Chief places a hold: `CONFIRMED` at once, no `hold.requested`, verifies **AC-6**.
- Second hold while one is open: 409 `HOLD_OPEN`; hold from Assigned: 400 `INVALID_TRANSITION`; parts hold with no parts and Other with no note: 400; retiring the `parts` reason: 409 `LOOKUP_CODED`; renaming it keeps the rules working, verifies **AC-1**, **AC-3**, **AC-7**.
- A waiting transfer request survives M7; a held ticket can be transferred, verifies **AC-4a**.
- Reject an open hold: ticket In progress, due date and source restored, nobody's clock started, one BMS update, requester notified; the requester rejecting their own: 403, verifies **AC-9**.
- Resume before anyone decided, then reject: no status move, due date moved back by the hold's length; with the date changed by hand after the resume: date left alone, verifies **AC-9**.
- Resume two days after the start with 5 h of work left: due date = resume + 5 h, source back, the caller's clock started from `clockEntryId`; approver resume with no mechanic assigned: 409 `NO_MECHANIC`, verifies **AC-10**, **AC-11**.
- A ticket already 3 h late when held: work left 0, due at the end time on resume, verifies **AC-11**.
- While held: hand due change, reset and an expedite accept with a date answer 409 `TICKET_ON_HOLD`; `recomputeDueAt` with `includeManual` and the backfill leave the `HOLD` date alone, verifies **AC-12**.
- Two approvers confirm and reject at once: one wins, the other 409; resume racing a date change: one 409, verifies **AC-13a**.
- Expected date passes: ticket in the overdue filter, `isLate`, the reports' OVERDUE status and the dashboard as Parts late (not late), `hold.late` sent once, not again until the date changes, no `ticket.overdue`, verifies **AC-13**, **AC-14**, **AC-19**, **AC-21**.
- Outsource from On hold: hold ended `OUTSOURCED`, due date only the shop's; cancel: ended `CANCELLED`, no date write; override to In progress: date restored; override to Closed: no date write, verifies **AC-4**, **AC-11**.
- `view=onhold` count equals the list; Need you order and kinds with both settings changed; an ended undecided hold stays as Hold to confirm, verifies **AC-15**, **AC-20**, **AC-21**.
- Add parts from a resumed hold: ticked lines become `RepairPart` rows through the parts edit path, `ticketTotal` includes them; lines of a rejected hold not offered; locked costs: not offered, verifies **AC-18**.
- Holds report rows, the by reason breakdown, and the two Repair tickets columns, rejected holds left out of Time on hold, verifies **AC-24**.

## Build plan

1. Migration: enums, models, `LookupValue.code` and its index, raw SQL partial index and its guard test, `hold_reason` values, `DueAtSource.HOLD`; the lookups service refusal, satisfies **AC-1**, **AC-3**.
2. Permission key in both catalogs (count tests), its CASL rule; the two settings; notification defaults, satisfies **AC-8**, **AC-15**.
3. `MoveOptions.bmsReason`, `setDueAt` `skipDueNotice`; `ON_HOLD` in `TRANSFERABLE_STATUSES`, satisfies **AC-4a**, **AC-25**.
4. `holds/` module in `src/modules/vrms/`: pure rules (validation, work left, due while held, clamp), service and controller for start, confirm, reject (open and ended), resume and date change with AC-13a's guards; switch on M7 and M8; end the hold on M9, M14 and override inside `applyStatusMove`; the due date writers' refusals and recompute skips, satisfies **AC-2** to **AC-13a**.
5. Lateness in every reader listed in AC-14, the due alert job (skip held, send `hold.late`), notification types, audit actions, satisfies **AC-14**, **AC-19**, **AC-26**.
6. `onhold` view and nav count; ticket and list response fields; Need you kinds and the late kind change; the parts add route, satisfies **AC-18**, **AC-20**, **AC-21**.
7. Reports: the two columns, the Holds report and its by reason breakdown, satisfies **AC-24**.
8. Seed holds, satisfies **AC-27**. Backend unit tests from the scenarios above.
9. Web: `DueAtSource` type and side panel label, Put on hold dialog, hold banner and its actions, Add parts from the hold, the sub page, dashboard kinds, satisfies **AC-17**, **AC-18**, **AC-20**, **AC-21**.
10. Phone: outbox kinds and replay, Put on hold form, hold card with Resume, My tickets text, inbox groups, chief To check rows and sheet, satisfies **AC-19**, **AC-22**, **AC-23**.

## Consequences

**Positive**:
- Overdue now means a slow repair, not a parts delay, and BMS sees a true expected back date with one update per action.
- The reason and the parts show where parts delays cost downtime (the Holds report and its by reason breakdown).
- Feature 43 gets one ready set of rules for held tickets.

**Negative / tradeoffs**:
- The due date of a held ticket moves each time the expected date changes; BMS gets one update per change.
- A hold on a ticket that had a hand set (`MANUAL`) date moves that date too; the source comes back as `MANUAL` on resume. While held, the date can only change through the hold's expected date.
- A raw SQL index Prisma cannot see; guarded by a test.
- `LookupValue.code` is a new column every lookup list now carries (null for all but hold reasons).

**Neutral**:
- The parts lines are free text, not a parts catalog (VRMS has none); they become normal part lines at the end.

## Follow-up

- Feature 43's spec reads AC-16 and the two hold settings.
- Feature 75's spec drops "time on hold extends the due date" from its candidates (settled here, always on).

## Rationale

See [rationale.md](rationale.md).
