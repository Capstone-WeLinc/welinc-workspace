# 0033. Admin status override

**Date**: 2026-12-01
**Status**: In Progress

## Summary

An Admin can put a ticket into a different status when the normal workflow can't fix a mistake, for example a ticket closed by accident. The override goes around the transition table (the list of allowed moves, spec 0014), but it still runs the same side effects as a normal move, needs a written reason, and is logged as `STATUS_OVERRIDE`, so nothing is hidden. The mechanics on the ticket always get one message, and the Chiefs get one when verification is affected. A closed ticket can be reopened as the same ticket, which needs a small, additive change in VMMS (accept a repair that opens again after it finished). There is no database change: one new permission key, two notification types, one route and a dialog in the ticket's ⋮ menu.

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
| `/vrms/repairs/:id/status-override` | POST | `status` (one of the six, req), `reason` (string 5..500 trimmed, req), `expectedStatus` (RepairStatus, req) | 200, the ticket detail (same shape as `GET /vrms/repairs/:id`) | user token, `ticket.status.override` | 400 validation · 403 · 404 · 409 `STATUS_CHANGED`, `SAME_STATUS`, `HAS_MECHANICS`, `NO_MECHANICS`, stale ticket |
| `/vrms/repairs/:id` | GET | | adds `override: { byName, at, reason, from } \| null` and `closedByOverride: boolean` | unchanged | unchanged |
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

**Key invariants**:
- Every status change is either a move from `TICKET_MOVES` or an override. Nothing else writes `repairStatus`.
- An override always writes exactly one `STATUS_OVERRIDE` row and never a `STATUS_CHANGE` row.
- Open means no mechanic is assigned, and Assigned means at least one is. An override never breaks this, and mechanics change only through the assignment control. A reopened ticket may be Open or Assigned with a work start time from before (the work start time is never cleared).
- A ticket closed by override has no verifier. Reports and screens never show an override as a Chief's check.
- Every override sets `sentBackAt` to null. `lastReturnAt` keeps reading only `STATUS_CHANGE` (a return mark comes only from a real Return to mechanic).
- A Chief cleared as verifier by a reopen may then be assigned to the ticket (the rule that bars the verifier from joining reads the cleared fields).
- `workStartedAt` is never cleared, by override or otherwise (spec 0018).
- The system actor never overrides. The route takes user tokens only.

**Security model**: only holders of `ticket.status.override` (Admin by default; an Admin may grant it to a custom role in the portal) may call the route, checked on the server with `@RequirePermission`. It's view scoped like other ticket writes: the ticket must exist and be visible to the caller. Every override is in the append only audit log (spec 0021) with the actor and reason. No PII beyond what the audit row already holds.

**Configuration required**: none. Run `catalog:sync` in welinc-auth once per environment for the new key.

**Critical test scenarios**:
- Happy path: Admin reopens a ticket closed by mistake to In progress with a reason. The status changes, `closedAt` and the verifier clear, one `STATUS_OVERRIDE` row is written, the mechanic gets the notice, the Chiefs get the verification notice, and VMMS gets `STATUS_UPDATED IN_PROGRESS`. Verifies **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-7**.
- Close by override: a For verification ticket with no photos, the costs switch on and no costs closes anyway. The verifier stays empty, "Closed by override" shows on the detail and History pages, and no "verified" notice goes out. Verifies **AC-3**, **AC-5**, **AC-7**.
- Send back trap: Chief returns a ticket (it's in the Sent back list), Admin overrides it to Open with no mechanics left, then to In progress. No banner shows, it's no longer in the Sent back list, and `sentBackAt` is null. A unit test puts an override row between the return and the read. Verifies **AC-8**.
- One item per person: an Admin overrides a ticket out of For verification whose assigned mechanic also holds `ticket.verify`. That person gets one item. Verifies **AC-7**.
- Mechanic race: an assignment saved during an override to Open rolls the override back with a 409. Verifies **AC-11**.
- Stale and invalid: a dialog opened before a mechanic's Start work gets 409 `STATUS_CHANGED`; Open with a mechanic gets 409 `HAS_MECHANICS`; Assigned with none gets 409 `NO_MECHANICS`; a 4 character reason gets 400. Verifies **AC-2**, **AC-11**.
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
