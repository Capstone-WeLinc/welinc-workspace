# 0033. Admin status override

**Date**: 2026-12-01
**Status**: In Progress

## Summary

An Admin can put a ticket into a different status when the normal workflow can't fix a mistake, for example a ticket closed by accident. The override goes around the transition table (the list of allowed moves, spec 0014), but it still runs the same side effects as a normal move, needs a written reason, and is logged as `STATUS_OVERRIDE`, so nothing is hidden. The mechanics on the ticket always get one message, and the Chiefs get one when verification is affected. A closed ticket can be reopened as the same ticket, which needs a small, additive change in VMMS (accept a repair that opens again after it finished). A reopen keeps the rule that a truck has at most one open ticket: it's refused when the truck already has another open ticket or has left the active fleet, checked under the truck's row lock like create, and the dialog says so before you confirm. There is no database change: one new permission key, two notification types, one route and a dialog in the ticket's ⋮ menu.

## Requirements

**User stories**:
- As an Admin, I want to set a ticket to the right status with a reason, so that I can fix a mistake (a ticket closed or cancelled by accident, a ticket stuck in the wrong status) without touching the database.
- As a mechanic, I want to be told when an Admin changes my ticket's status, so that I'm not surprised by work that reappeared or disappeared.
- As a Chief Mechanic, I want to know when an override skips or changes my verification queue, so that I know which closed tickets nobody checked.
- As an Admin reading the history, I want every override marked as one, with who and why, so that it can't be used to hide anything (Jira WL-108).

**Acceptance criteria**:
- **AC-1**: A person holding `ticket.status.override` sees "Change status…" in the ticket detail page's ⋮ menu (above Cancel ticket) on a ticket in any status. Nobody else sees it, and `POST /vrms/repairs/:id/status-override` answers 403 for them. The key is Admin on, Chief Mechanic and Mechanic off by default, and is listed in Settings, Permissions like every key.
- **AC-2**: The dialog offers only the core statuses (Open, Assigned, In progress, For verification, Closed, Cancelled), never the ticket's current one. It offers Open only when no mechanic is assigned, and Assigned only when at least one is (never both). On hold, Outsourced and Pending approval are never offered. The reason is required: 5 to 500 characters after trimming.
- **AC-3**: Confirming moves the ticket at once, skipping the move checks a normal move has: the photo rule, "What fixed it" resolutions, and "Require costs before closing". It runs every other effect of a normal move (`applyStatusMove`): the stale check, `statusChangedAt`, the lock cleared, the work start time (set once, never cleared, so a ticket reopened to Open or Assigned keeps it, spec 0018), clearing `resolvedAt` on a move back to Open, Assigned or In progress (ticks, notes, hours and the followed choice stay), `closedAt` written fresh on any move into Closed or Cancelled (including Cancelled to Closed), declining waiting expedites on Closed or Cancelled, and the VMMS and BMS events. Leaving Outsourced or Pending approval clears the outside shop (`vmmsProviderId`, `outsideShopName`). An override to Cancelled stores its reason as the `cancellationReason`.
- **AC-4**: The move writes one `STATUS_OVERRIDE` audit row (category `STATUS`) with the `repairStatus` before and after and the reason as its note, and no `STATUS_CHANGE` row. The Audit log page shows it as "Status overridden" with the before and after statuses and the reason.
- **AC-5**: An override that closes a ticket records no verifier (the verifier fields stay empty). The ticket detail page and the History page show "Closed by override" with the Admin's name instead of a verifier, only when a `STATUS_OVERRIDE` row closed it; any other closed ticket without a verifier reads "Closed without a verifier". The History page's "Verified by" filter and facet leave override closes out on purpose (nobody verified them). An override that leaves Closed clears `closedAt` and the verifier fields. One that leaves Cancelled clears `closedAt` and the cancellation reason. The audit log keeps the earlier close or cancel.
- **AC-6**: A closed or cancelled ticket reopened by override is the same ticket (same number, issues, files and history). VRMS sends VMMS `STATUS_UPDATED` with the new open status, which the amended contract (`docs/integration/repair-integration.md`, route 2) defines as a reopen: VMMS marks its record open and the truck Under Repair. VMMS's reads (routes 4 and 5) then return the open status and a null `closedAt`, and a later close sends `COMPLETED` again. A truck not linked to VMMS sends nothing, as today. Until VMMS ships that, the event fails on their side and shows on the Deliveries page with Retry, like any failed delivery. The ticket in VRMS works normally.
- **AC-7**: The ticket's assigned mechanics get one `ticket.status_overridden` item: "<Admin> changed REP-… from <old> to <new>: "<reason>"". When the override moves a ticket into or out of For verification, or closes it, everyone holding `ticket.verify` also gets one `ticket.override_verification` item with the same text. No normal move notification is sent (no "verified", "cancelled", "waits for verification" or "sent back"). The person who made the override gets nothing, as with every type, and someone who is both an assigned mechanic and a verifier gets one item, not two.
- **AC-8**: An override is never a send back. Every override sets `sentBackAt` to null, so the ticket leaves the mechanic's Sent back list and the "Sent back" banner, and it never marks photos as added after a return (that mark still comes only from a real Return to mechanic). An override after a send back ends it: the banner stays gone even if the ticket comes back to In progress, until a Chief returns it again.
- **AC-9**: While the ticket's latest status move is an override, the detail page shows a grey line under the status: "Status changed by <Admin> on <date>: <reason>". The next status move of any kind hides it.
- **AC-10**: The dialog says what will happen before confirming:
  - "Reopens the ticket." when it leaves Closed or Cancelled, plus "VMMS will show the truck Under Repair again." when the truck is linked to VMMS.
  - "Closes without a Chief's check." when it moves to Closed.
  - "This ticket will show Overdue. Change the due date after." when it moves to an open status and the due date has passed.
  The lines are advice only: the server never refuses an override for them. The due date itself never changes. A reopened ticket past its date gets the Overdue alert once per date as usual (`due-alerts.job.ts`): it alerts now unless that date was already alerted before the close.
- **AC-11**: The route refuses, writing nothing:
  - a stale dialog (`expectedStatus` differs from the ticket's status), with 409 `STATUS_CHANGED`, after which the web reloads the ticket;
  - the current status, with 409 `SAME_STATUS`;
  - Open with mechanics assigned, with 409 `HAS_MECHANICS`;
  - Assigned with none, with 409 `NO_MECHANICS`;
  - a status outside the six, or a bad reason, with 400.
  
  The mechanic checks run inside the transaction after the conditional update takes the row lock, so an assignment saved at the same moment can't slip past them (a mismatch throws and rolls back). Two overrides racing on one ticket: one wins, the other gets the existing 409 `STALE_TICKET`.
- **AC-12**: A reopen (an override from Closed or Cancelled to Open, Assigned, In progress or For verification) keeps a truck to one open ticket. The route refuses it, writing nothing:
  - when the truck has another ticket in any open status (`OPEN_STATUSES`, so On hold, Outsourced and Pending approval count), with 409 `OPEN_TICKET_EXISTS` and the body create uses: `ticket: { id, repairNumber }` and the message "This truck already has an open repair, REP-…. Close or cancel it first.";
  - when the truck is no longer in the active fleet (`is_active` false or `deleted_at` set), with 409 `TRUCK_INACTIVE` and the message "This truck is no longer in the active fleet, so this ticket can't reopen.".

  Both checks run inside the override's transaction after it locks the truck's `vehicles` row (`FOR UPDATE`, by id), before `applyStatusMove` locks the ticket, in this order: the fleet check first, then the open ticket check (so a truck that fails both answers `TRUCK_INACTIVE`). That is create's lock and create's order (truck, then ticket), so a create and a reopen on one truck, or two reopens of different tickets on one truck, can't both pass: the second waits and then sees the first. A move from Closed to Cancelled or back is not a reopen and takes no truck lock. The guard passing doesn't save a stale request: if the ticket changed after the route loaded it, `applyStatusMove`'s conditional update still answers the existing 409 `STALE_TICKET` and the transaction rolls back.

  The dialog says it first. When the ticket is Closed or Cancelled and either check would fail, it shows one line, in the server's order and with the server's exact text ("This truck is no longer in the active fleet, so this ticket can't reopen." when `truckInFleet` is false, else "This truck already has an open repair, REP-…. Close or cancel it first." with REP-… linking to that ticket), and greys out every open status the dialog offers; Closed or Cancelled stays selectable. If the server still refuses on Confirm (the other ticket opened after the page loaded), the dialog shows the server's message the same way under the picker, keeps the reason, and reloads the ticket.

## Decision

**Chosen option**: Option 2: one override route on top of `applyStatusMove`, reopening the same ticket.

The override is a single new route that builds a one off move from the current status to the target and runs it through `applyStatusMove`, with an `override` option that writes `STATUS_OVERRIDE`, skips the move checks, records no verifier, clears the finished fields when it leaves Closed or Cancelled, and sends the override notifications instead of the normal ones.

Reasoning and options: see [rationale.md](rationale.md).

**Implementation skills**: `nestjs-best-practices` (`.claude/skills/nestjs-best-practices/`) · `prisma-client-api` (`.claude/skills/prisma-client-api/`) · `react-hook-form` (`.claude/skills/react-hook-form/`)

## Feature design

**Data model sketch**: no migration.
- `repair_tickets`: unchanged. An override writes `repairStatus`, `statusChangedAt`, `updatedAt`, `lastActivityAt` and `isUnlocked` as any move does. Leaving Closed it sets `closedAt`, `verifiedByUserId`, `verifiedByName` and `verifiedAt` to null; leaving Cancelled it sets `closedAt` and `cancellationReason` to null. Closing by override writes `closedAt` and leaves the verifier fields null. Cancelling by override writes `cancellationReason` from the reason. Leaving Outsourced or Pending approval sets `vmmsProviderId` and `outsideShopName` to null. Every override sets `sentBackAt` to null.
- `audit_logs`: `STATUS_OVERRIDE` rows in the existing shape (spec 0021): `changes` = `[{ field: 'repairStatus', before, after }]`, `note` = the reason, the actor as on every row. The type is already in the catalog; this spec adds its builder.
- Permission key `ticket.status.override` in welinc-backend-vrms `src/auth/permissions/catalog.ts` and welinc-auth `prisma/catalog/vrms.ts` (label "Override ticket status", group Tickets, description "Put a ticket into any status, with a reason, when the normal steps can't fix a mistake.", defaults Admin on, Chief Mechanic off, Mechanic off). Rows arrive through `catalog:sync`, as in spec 0030.
- Notification catalog (`notification-catalog.ts`), two entries:
  - `ticket.status_overridden`: label "An Admin changes your ticket's status", group Your work, category REPAIR, severity WARNING, recipients `assigned`, bell not locked, email off by default.
  - `ticket.override_verification`: label "An override skips or changes verification", group Verification, category VERIFICATION, severity WARNING, recipients `permission: ticket.verify`, bell not locked, email off by default.
  
  Both have the title "REP-… status changed" and the message `<actor> changed it from <old> to <new>: "<reason>"`. `data` holds `repairNumber`, `plate`, `from` and `to` (status labels) and `reason`; the actor comes through the text callback's `actor` argument, as for every type. Both events are queued with `queueNotification` in the override's transaction and sent by the action's one `notify()` call after commit; mechanics are resolved by the `assigned` rule at send time.

**State transitions**: the transition table (spec 0014) is unchanged. The override adds one path outside it:
- **From** any status.
- **To** OPEN (no mechanics), ASSIGNED (at least one mechanic), IN_PROGRESS, FOR_VERIFICATION, CLOSED or CANCELLED.
- **Not to** the current status.

`MoveTrigger` gains `'override'`. The move is built at request time as `{ id: 'OV', from: [current], to, trigger: 'override', kind }`, where `kind` is `cancel` for CANCELLED, `forward` for a target that `isFinished` (Closed) or that comes later in `OPEN_STATUSES` order than the current status, and `back` otherwise (`ticket-statuses.ts`, no new list). It never enters `TICKET_MOVES`, so `findMove` and the status endpoint never see it.

**API surface**:
| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/vrms/repairs/:id/status-override` | POST | `status` (one of the six, req), `reason` (string 5..500 trimmed, req), `expectedStatus` (RepairStatus, req) | 200, the ticket detail (same shape as `GET /vrms/repairs/:id`) | user token, `ticket.status.override` | 400 validation · 403 · 404 · 409 `STATUS_CHANGED`, `SAME_STATUS`, `HAS_MECHANICS`, `NO_MECHANICS`, `OPEN_TICKET_EXISTS` (with `ticket`), `TRUCK_INACTIVE`, stale ticket |
| `/vrms/repairs/:id` | GET | | adds `override: { byName, at, reason, from } \| null`, `closedByOverride: boolean`, `vehicleOpenTicket: { id, repairNumber } \| null` and `truckInFleet: boolean` | unchanged | unchanged |
| `/vrms/repairs/history` (History page rows) | GET | | adds `closedByOverride: boolean` per row | unchanged | unchanged |

The new route uses `@ApiErrorMap` with its codes (spec 0026), and `npm run openapi` regenerates `docs/openapi.json`.

**Value sourcing**:
| Action | Value produced / displayed | Source |
|---|---|---|
| Show "Change status…" | whether the person may override | `/me` permissions: `ticket.status.override` |
| Dialog: statuses offered | the six minus current; Open or Assigned by mechanics | the ticket's `repairStatus` and its assignment list on the detail response |
| Dialog: consequence lines | reopen, close, overdue | current and target status; `dueAt` against the browser's now |
| Override | the move | input `status` and the ticket's `repairStatus` (built `OV` move) |
| Override | the reason on the audit row and notices | input `reason`, trimmed |
| Override | the stale check | input `expectedStatus` against `repairStatus`, then the existing `updatedAt` conditional update |
| Override | the actor | the request's user token (`RowActor`) |
| Notices | the mechanics | the `assigned` rule: the ticket's assignments at the moment of the override |
| Notices | the Chiefs | the `permission` rule on `ticket.verify`, only when `from` or `to` is FOR_VERIFICATION, or `to` is CLOSED |
| Notices | old and new status labels | `STATUS_LABELS[before]`, `STATUS_LABELS[after]`, frozen into `data` |
| VMMS event | event type and status | `vmmsEventFor(to)` as today: `STATUS_UPDATED` for an open status, `COMPLETED`, `CANCELLED` |
| Detail: override line | who, when, why, from | the ticket's newest `STATUS_OVERRIDE` row (`orderBy createdAt desc, id desc`, `take 1`), used only when its `createdAt` equals the ticket's `statusChangedAt`. The override passes `auditAt = now`, the same `now` it writes to `statusChangedAt`, so any later move, whatever audit type it writes, hides the line |
| Detail and History: "Closed by override" | the flag and the name | `repairStatus = CLOSED`, `verifiedByUserId` null, and the ticket's newest `STATUS_OVERRIDE` row has `after = CLOSED` (its actor gives the name); without such a row the ticket reads "Closed without a verifier" |
| Send back banner | whether one is in force | `repairs.service.ts` lastRejection read changes its `where` to `action in [STATUS_CHANGE, STATUS_OVERRIDE]`; `lastRejectionFrom` ends the scan with null at any override row |
| Sent back list | whether the ticket is in it | `sentBackAt`, which every override sets to null |
| Override to Cancelled | the cancellation reason | input `reason`, trimmed |
| Reopen guard | whether this move is a reopen | `isFinished(from) && !isFinished(to)` (`ticket-statuses.ts`) |
| Reopen guard | the truck lock and its state | `SELECT is_active, deleted_at FROM vehicles WHERE id = ticket.vehicleId FOR UPDATE`, inside the override's transaction, before `applyStatusMove` |
| Reopen guard | the other open ticket in the 409 body | `repairTicket.findFirst({ vehicleId, repairStatus in OPEN_STATUSES, id not this ticket }, orderBy createdAt desc)`, read after the truck lock (uses the `vehicleId` index) |
| Detail: `vehicleOpenTicket` | the truck's other open ticket | the same `findFirst`, run only when the ticket is Closed or Cancelled and the caller holds `ticket.status.override`; null otherwise (no lock, advice only) |
| Detail: `truckInFleet` | whether the truck is still in the active fleet | `vehicle.isActive && vehicle.deletedAt === null` in `formatTicket` (`ticketInclude` adds `deletedAt` to its vehicle select). For every ticket, unlike `truckRemoved`, which stays false on finished tickets |
| Dialog: reopen blocked line | which line, and whether the open statuses are greyed | a pure `reopenBlock(ticket)` in `statusOverride.ts` (returns `{ kind: 'inactive' } \| { kind: 'open', ticket } \| null` from `repairStatus`, `truckInFleet` and `vehicleOpenTicket`), which `overrideTargets` takes |
| Dialog: refusal on Confirm | the message and the link | the 409 body, read with the existing `getOpenTicketExists` and a new `getTruckInactive(err)` beside it (`welinc-web-vrms/src/lib/api/errors.ts`) |

**Key invariants**:
- Every status change is either a move from `TICKET_MOVES` or an override. Nothing else writes `repairStatus`.
- An override always writes exactly one `STATUS_OVERRIDE` row and never a `STATUS_CHANGE` row.
- Open means no mechanic is assigned, and Assigned means at least one is. An override never breaks this, and mechanics change only through the assignment control. A reopened ticket may be Open or Assigned with a work start time from before (the work start time is never cleared).
- A ticket closed by override has no verifier. Reports and screens never show an override as a Chief's check.
- Every override sets `sentBackAt` to null. `lastReturnAt` keeps reading only `STATUS_CHANGE` (a return mark comes only from a real Return to mechanic).
- A Chief cleared as verifier by a reopen may then be assigned to the ticket (the rule that bars the verifier from joining reads the cleared fields).
- `workStartedAt` is never cleared, by override or otherwise (spec 0018).
- The system actor never overrides. The route takes user tokens only.
- A truck has at most one open ticket, whether the ticket was created or reopened. Both paths decide it under the truck's `vehicles` row lock.
- A transaction that locks both a truck and one of its tickets takes the truck first (create, the reopen guard), so the two can't deadlock.

**Security model**: only holders of `ticket.status.override` (Admin by default; an Admin may grant it to a custom role in the portal) may call the route, checked on the server with `@RequirePermission`. It's view scoped like other ticket writes: the ticket must exist and be visible to the caller. Every override is in the append only audit log (spec 0021) with the actor and reason. No PII beyond what the audit row already holds.

**Configuration required**: none. Run `catalog:sync` in welinc-auth once per environment for the new key.

**Critical test scenarios**:
- Happy path: Admin reopens a ticket closed by mistake to In progress with a reason. The status changes, `closedAt` and the verifier clear, one `STATUS_OVERRIDE` row is written, the mechanic gets the notice, the Chiefs get the verification notice, and VMMS gets `STATUS_UPDATED IN_PROGRESS`. Verifies **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-7**.
- Close by override: a For verification ticket with no photos, the costs switch on and no costs closes anyway. The verifier stays empty, "Closed by override" shows on the detail and History pages, and no "verified" notice goes out. Verifies **AC-3**, **AC-5**, **AC-7**.
- Send back trap: Chief returns a ticket (it's in the Sent back list), Admin overrides it to Open with no mechanics left, then to In progress. No banner shows, it's no longer in the Sent back list, and `sentBackAt` is null. A unit test puts an override row between the return and the read. Verifies **AC-8**.
- One item per person: an Admin overrides a ticket out of For verification whose assigned mechanic also holds `ticket.verify`. That person gets one item. Verifies **AC-7**.
- Mechanic race: an assignment saved during an override to Open rolls the override back with a 409. Verifies **AC-11**.
- Stale and invalid: a dialog opened before a mechanic's Start work gets 409 `STATUS_CHANGED`; Open with a mechanic gets 409 `HAS_MECHANICS`; Assigned with none gets 409 `NO_MECHANICS`; a 4 character reason gets 400. Verifies **AC-2**, **AC-11**.
- Reopen blocked: a Closed ticket whose truck has another ticket On hold. The dialog shows the line with the link and greys out the open statuses; a direct call answers 409 `OPEN_TICKET_EXISTS` with that ticket; Closed to Cancelled still works. A retired truck answers 409 `TRUCK_INACTIVE`. Verifies **AC-12**.
- Reopen race: a create and a reopen on one truck in parallel (or two reopens of different closed tickets on it). Exactly one succeeds and the other gets 409 `OPEN_TICKET_EXISTS`; the truck never ends with two open tickets. Verifies **AC-12**.
- Auth/permission: a Chief Mechanic and a Mechanic get no menu item and 403 on the route. An Admin with the key turned off in Settings gets the same. Verifies **AC-1**.

## Build plan

Tracer Bullet: milestone 1 runs one override end to end (route, effects, audit, VMMS event, menu and dialog) before notices, the read side and the contract thicken it.

1. **One override end to end.**
   * The key in both catalogs, `ability.factory.ts`, `permissions.fake.ts` and the web `keys.ts` (run `catalog:sync` locally).
   * `MoveTrigger` `'override'` and the `override` option in `applyStatusMove`: no move checks, `auditAt = now`, the `STATUS_OVERRIDE` audit builder in `audit-events.ts`, no verifier, the finished fields cleared when leaving Closed or Cancelled, the shop cleared when leaving Outsourced or Pending approval, `cancellationReason` from the reason, `sentBackAt` null, the `resolvedAt` clearing widened from `to === IN_PROGRESS` to Open, Assigned and In progress, and `moveNotification` skipped.
   * The mechanic count checked inside the transaction after the row lock.
   * The DTO and route with `expectedStatus`, the mechanic rules, the error codes and `@ApiErrorMap`, then `npm run openapi`.
   * The ⋮ menu item and the dialog (status picker, reason, consequence lines, submit, reload on `STATUS_CHANGED`).
   
   Satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-10**, **AC-11**.
2. **Notices.** The two catalog entries; the override path queues them instead of `moveNotification` (the Chiefs' one only when the move touches For verification or closes); the settings view lists both. Satisfies **AC-7**.
3. **The read side.**
   * `override` and `closedByOverride` on the detail response, and `closedByOverride` on History rows.
   * The grey override line, and "Closed by override" on the side panel and History page.
   * The lastRejection read takes both actions, and `lastRejectionFrom` stops at an override row (with its unit test).
   * The History "Verified by" filter and facet stay on `verifiedByUserId`, so override closes drop out of them on purpose.
   * "Status overridden" in the web's audit event labels.
   
   Satisfies **AC-4**, **AC-5**, **AC-8**, **AC-9**.
4. **Reopen and VMMS.**
   * Amend `docs/integration/repair-integration.md` route 2: an open status after `COMPLETED` or `CANCELLED` is a reopen, so VMMS marks its record open and the truck Under Repair, version rules unchanged.
   * In the same amendment: routes 4 and 5 return the open status and a null `closedAt` after a reopen, and a reclose sends `COMPLETED` again.
   * Note in `bms-vrms-integration.md` that a finished repair can reopen (BMS hasn't built its receiver yet, so it builds this in from the start).
   * Run a reopen locally against the VMMS stack and confirm the failed delivery shows on Deliveries with Retry until VMMS ships.
   
   Satisfies **AC-6**.
5. **Reopen guard.**
   * In `repairs.service.ts` `overrideStatus`, inside the transaction and before `applyStatusMove`: when the move is a reopen, lock the truck row, refuse 409 `TRUCK_INACTIVE`, then 409 `OPEN_TICKET_EXISTS`. Put the guard in `status-override.ts` beside the mechanic rule. Move create's inline 409 into one `openTicketExists(ticket, message)` builder in a small shared file (`open-ticket.ts` in `src/modules/vrms/`) that create and the guard both import, so both bodies keep one shape.
   * Add both codes to the route's `@ApiErrorMap`, then `npm run openapi`.
   * `vehicleOpenTicket` and `truckInFleet` on the detail response and the web type, as in Value sourcing.
   * `reopenBlock` in `statusOverride.ts`, the dialog's blocked line, the greyed open statuses, and the refusal under the picker through `getOpenTicketExists` and `getTruckInactive`.
   * Tests:
     * Backend unit tests for the guard: other open ticket, inactive, deleted, both (answers `TRUCK_INACTIVE`), and Closed to Cancelled skipping it.
     * Web: `reopenBlock` and `overrideTargets` in `statusOverride.test.ts`.
     * The race (create and reopen in parallel) against the real database, like `repairs.create.spec.ts`.
   
   Satisfies **AC-12**.

## Migration plan

**Strategy**: no migration needed. One new permission key, synced with `catalog:sync`.
**Phases**:
1. Deploy welinc-auth with the catalog entry, run `catalog:sync` on staging, then deploy welinc-backend-vrms and welinc-web-vrms.
2. Tell VMMS about the route 2 amendment. Reopened tickets sync once their change ships, and the Deliveries page's Retry resends the ones that failed before.
**Rollback**: revert the code. Override rows stay in the audit log (append only) and still read as "Status overridden" on the Audit log page, since the type was already in the catalog.
**Risks**: until VMMS ships the reopen, every reopened ticket leaves one failed VMMS delivery, and every later event on that ticket also waits, because versions can't skip. Retry clears them in order once VMMS accepts.

## Consequences

**Positive**:
- A ticket closed or cancelled by mistake can be fixed in the app, with a reason, instead of in the database.
- Jira WL-108 and the reserved `STATUS_OVERRIDE` contract from spec 0021 are met, and the audit trail can tell a Chief's check from an override.
- One code path for every move's effects: the override can't drift from what a normal move does to VMMS, BMS, expedites and the lock.

**Negative / tradeoffs**:
- Reopen depends on VMMS changing their receiver. Until they do, reopened tickets pile up failed deliveries and the truck stays Available in VMMS while VRMS works on it.
- Skipping the move checks means a ticket can reach For verification with no proof photos or "What fixed it" notes (issues with no `resolvedAt`). The Chief sees that and can return it, but the record is thinner.
- A ticket reopened to Open or Assigned keeps its old work start time, so anything reading "work started" (the photo strip order) treats it as started.
- The Chiefs' notice depends on the move's shape, so a Chief can't tell from settings alone which overrides reach them.
- A ticket closed by mistake can't reopen while its truck has a newer open ticket. The Admin closes or cancels that one first (or adds the work there), so fixing one mistake can take two overrides.
- `vehicleOpenTicket` adds one indexed query per detail read, but only on Closed or Cancelled tickets read by someone who can override.
- The override line adds one small audit query per detail read. History rows need no extra query (the flag comes from the ticket's own columns).

**Neutral**:
- `applyStatusMove` gains an `override` option and the `MoveTrigger` union gains `'override'`.
- `lastRejectionFrom` starts reading a second action type; `lastReturnAt` doesn't.
- One new key needs `catalog:sync` in welinc-auth on every environment.

## Follow-up

- [ ] Tell VMMS: route 2 now allows a reopen (an open status after `COMPLETED` or `CANCELLED`), and failed deliveries from before their change need a Retry.
- [ ] Feature 32 (repair history timeline): render `STATUS_OVERRIDE` with an "Override" mark and the reason.
- [ ] Feature 45 (reports): count "closed by override" apart from verified closes.
- [ ] Features 31, 37, 38 and 39 (hold, outsourcing, approval): define what an override does to their own records (an open hold, a pending approval) when it moves a ticket out of their status.
- [ ] Workflow rule switches (new scope row, next `/architect`): decide whether the override also skips future switches (this spec's answer: yes, it skips every move check).
- [ ] Spec 0014: note that the override is built, through the `'override'` trigger.
- [ ] Spec 0021: tick the feature 33 follow up (builder written; `lastRejectionFrom` reads overrides on purpose; analytics read columns, not audit rows).
