# 0034. Transfer requests

**Date**: 2026-12-01
**Status**: In Progress

## Summary

A mechanic who can't finish a ticket asks to be taken off it, with a reason. A Chief Mechanic or an Admin (anyone holding `ticket.assign`) approves it and picks who takes over, or rejects it with a reason. The requester can withdraw it while it waits. A ticket has at most one waiting request, and the ticket keeps its status and its work while it waits. Everyone involved gets a notification, and every step is in the ticket's audit trail. This adds one table (`transfer_requests`), one lookup list of reasons, three notification types, a banner and two dialogs on the ticket page, and a list on the Chief and Admin dashboards. It needs no change in welinc-auth.

## Requirements

**User stories**:
- As a mechanic, I want to ask to hand off a ticket I can't finish (leave, missing skills or tools, too much work, health), so that the truck isn't stuck waiting on me.
- As a Chief Mechanic or Admin, I want to see waiting requests and approve them with a replacement or reject them with a reason, so that I stay in control of who works what.
- As the requester, I want to know the answer and to withdraw a request I no longer need.
- As anyone reading a ticket's history, I want every request and its outcome recorded, so that handoffs are traceable.

**Acceptance criteria**:
- **AC-1**: A person assigned to a ticket who holds `ticket.work` sees "Request transfer" on the ticket page while the ticket is Assigned or In progress (a sent back ticket is In progress) and no request is waiting on it. Everyone else, and every other status, gets no button, and `POST /vrms/repairs/:id/transfer-requests` answers 403 (not assigned, or no `ticket.work`) or 409 `TRANSFER_NOT_ALLOWED` (wrong status).
- **AC-2**: The request dialog asks for a reason picked from the active values of the `transfer_reason` lookup list, a note (required when the reason is Other, otherwise optional, at most 500 characters after trimming) and an optional suggested mechanic (an active, assignable mechanic who isn't the requester and isn't already on the ticket). The migration creates the list with five values: Leave or off shift, Needs other skills or tools, Too much work, Health or safety, Other. The list shows in Settings, Lookup lists, beside Vehicle types and Corporations, where `lookups.manage` can rename, add or deactivate values.
- **AC-3**: A ticket has at most one waiting (PENDING) request. A second request answers 409 `TRANSFER_PENDING`, enforced by a partial unique index (an index that only covers waiting rows) on `transfer_requests(repair_ticket_id) WHERE status = 'PENDING'`, and checked first in code for a clear message.
- **AC-4**: While a request waits, the ticket keeps its status and nothing else changes: anyone may keep working it. The ticket page shows a banner "Transfer requested by <name>: <reason>" with the note and the suggested mechanic. The repair list and the dashboard ticket rows show a "Transfer requested" marker on that ticket.
- **AC-5**: Anyone holding `ticket.assign` (Chief Mechanic and Admin by default), except the requester, sees Approve and Reject on the banner. Approve opens a mechanic picker (the assignable roster, the suggested mechanic chosen first if still valid). Approving removes the requester from the ticket and adds the picked mechanic in one transaction. The ticket's status does not move. The replacement is required unless at least one other mechanic stays on the ticket. The replacement must be active, assignable, not the requester, not already on the ticket and not the person who verified the ticket. A decider can pick themselves when they are assignable.
- **AC-6**: Reject needs a reason of 5 to 500 characters after trimming. The ticket and its mechanics stay as they are.
- **AC-7**: The requester sees Withdraw on the banner while the request waits. Withdrawing closes it as CANCELLED with the cause `WITHDRAWN`.
- **AC-8**: A waiting request closes by itself as CANCELLED, by System, when the ticket leaves Assigned and In progress (any status move, an Admin override included; cause `STATUS_CHANGED`), or when the requester leaves the ticket some other way (the mechanics edit, a release on deactivation or loss of role; cause `REQUESTER_REMOVED`). It closes in the same transaction as the change that caused it.
- **AC-9**: Deciding is first come, first served: approving, rejecting or withdrawing a request that is no longer waiting answers 409 `TRANSFER_DECIDED`, and two deciders at once can't both win. Approving while the ticket's mechanics changed under the approver still checks the AC-5 rules against the ticket's mechanics at commit.
- **AC-10**: Nobody decides their own request: the requester's approve or reject answers 403 `OWN_TRANSFER`, and the banner shows them only Withdraw.
- **AC-11**: Notifications (spec 0031), in a new settings group "Requests":
  - `transfer.requested` goes to everyone holding `ticket.assign` except the requester: "<requester> asks to hand off REP-…" with the reason. INFO, email on by default.
  - `transfer.approved` goes to the requester: "<decider> approved your handoff of REP-…; <replacement> takes over." INFO, email off. The replacement gets the existing `ticket.assigned` item instead.
  - `transfer.rejected` goes to the requester with the reason. WARNING, email off.
  - A withdraw or an automatic close sends nothing. The other mechanics on the ticket get nothing.
- **AC-12**: The audit trail gets one row per step, all in category Assignment (spec 0021 reserved the types): `TRANSFER_REQUESTED` (reason, suggested mechanic, the note as its note), `TRANSFER_APPROVED` (the ticket's mechanics before and after as one `mechanics` change; no separate `MECHANIC_UNASSIGNED` or `MECHANIC_ASSIGNED` rows), `TRANSFER_DECLINED` (shown as "Transfer rejected", the reason as its note) and `TRANSFER_CANCELLED` (the cause; the person for a withdraw, System for an automatic close). The Activity card and the Audit log page show each with readable text.
- **AC-13**: The Chief and Admin dashboards show a "Transfer requests" section (like the Expedite requests list) for people holding `ticket.assign`: the waiting requests on tickets they can read, oldest first, each with the ticket number, plate, requester, reason and how long it has waited, opening the ticket. It shows the total waiting count, and nothing when none wait.
- **AC-14**: An erasure (suite spec 0012) rewrites the requester and decider name copies in `transfer_requests` to "Deleted user" like every other name copy. Notes and reasons people typed stay.

## Decision

**Chosen option**: Option 2: a request table beside the existing assignment, decided by `ticket.assign` holders.

A transfer request is its own record with a small state machine (waiting, approved, rejected, cancelled). Approval reuses the assignment rules of the mechanics edit (spec 0019) and writes in one transaction with a row lock on the ticket. Permissions reuse `ticket.work` (ask) and `ticket.assign` (decide), so welinc-auth's catalog doesn't change.

**Implementation skills**: `prisma-cli` (`.claude/skills/prisma-cli/`, for the migration and the raw SQL partial index) · `prisma-client-api` (`.claude/skills/prisma-client-api/`) · `nestjs-best-practices` (`.claude/skills/nestjs-best-practices/`)

## Feature design

**Data model sketch**:

New enum `TransferStatus`: `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED` (spec 0010 had the first three; `CANCELLED` is added for withdraw and the automatic close).

New table `transfer_requests` (model `TransferRequest`), adapted from spec 0010:

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | uuid | no | primary key |
| `repair_ticket_id` | uuid | no | FK `repair_tickets.id`, cascade on delete |
| `mechanic_id` | uuid | no | FK `mechanics.id`: the requester's spot on the ticket |
| `requested_by_user_id` | uuid | no | welinc-auth id from the token, no FK |
| `requested_by_name` | varchar(100) | no | name copy (erasure list) |
| `reason_id` | uuid | no | FK `lookup_values.id`, list `transfer_reason` |
| `note` | text | yes | 1..500 after trimming, required when the reason's `name_key` is `other` |
| `suggested_mechanic_id` | uuid | yes | FK `mechanics.id` |
| `status` | `TransferStatus` | no | default `PENDING` |
| `decided_by_user_id` | uuid | yes | the approver, rejecter or withdrawer; null for System |
| `decided_by_name` | varchar(100) | yes | name copy (erasure list); null for System |
| `decision_reason` | text | yes | the rejection reason (5..500) |
| `cancel_cause` | varchar(20) | yes | `WITHDRAWN`, `STATUS_CHANGED` or `REQUESTER_REMOVED` |
| `replacement_mechanic_id` | uuid | yes | FK `mechanics.id`, set on approve when one was picked |
| `created_at` | timestamptz | no | default now |
| `decided_at` | timestamptz | yes | set when it leaves PENDING |

Indexes: `transfer_requests_one_pending` unique on `(repair_ticket_id) WHERE status = 'PENDING'` (raw SQL in the migration; Prisma can't describe it), `(status, created_at)` for the dashboard list, `(repair_ticket_id, created_at)` for the ticket's history. Relations: ticket 1:N requests, mechanic 1:N as requester, suggested and replacement (three named relations), lookup value 1:N.

The migration also inserts the five `transfer_reason` lookup values (AC-2) so every environment has them without a reseed, and `LOOKUP_LISTS` gains `transfer_reason` ("Transfer reasons").

**Drift guard**: a later `prisma migrate dev` would try to drop an index the schema doesn't describe. A unit test lists every raw SQL partial index (this one plus the existing `attachments_live_sha256_key`, `attachments_purge_due_idx` and `notifications_unread_idx`) and fails when a later migration drops one, and the model carries a comment saying so.

**State transitions**:

```
PENDING ──approve (ticket.assign, not requester)──> APPROVED
PENDING ──reject with reason (ticket.assign, not requester)──> REJECTED
PENDING ──withdraw (requester)──> CANCELLED (WITHDRAWN)
PENDING ──ticket leaves Assigned/In progress (System)──> CANCELLED (STATUS_CHANGED)
PENDING ──requester leaves the ticket another way (System)──> CANCELLED (REQUESTER_REMOVED)
```

Every move out of PENDING is a guarded `updateMany where { id, status: 'PENDING' }`; a count of 0 answers 409 `TRANSFER_DECIDED` (AC-9). The three final states never move again.

**API surface**:

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/vrms/repairs/:id/transfer-requests` | POST | `reasonId` uuid (req), `note` string (opt), `suggestedMechanicId` uuid (opt) | the request (201) | `ticket.work` + assigned to the ticket | 403, 404, 409 `TRANSFER_PENDING`, 409 `TRANSFER_NOT_ALLOWED`, 400 (reason inactive, note missing for Other, bad suggestion) |
| `/vrms/transfer-requests/:id/approve` | POST | `replacementMechanicId` uuid (opt, required when the requester is the only mechanic) | the ticket detail | `ticket.assign` + read on the ticket | 403 `OWN_TRANSFER`, 404, 409 `TRANSFER_DECIDED`, 400 (replacement missing or not allowed) |
| `/vrms/transfer-requests/:id/reject` | POST | `reason` string 5..500 (req) | the ticket detail | `ticket.assign` + read on the ticket | 403 `OWN_TRANSFER`, 404, 409 `TRANSFER_DECIDED` |
| `/vrms/transfer-requests/:id/withdraw` | POST | none | the ticket detail | `ticket.work` + the requester | 403, 404, 409 `TRANSFER_DECIDED` |
| `/vrms/transfer-requests` | GET | `limit` (default 10, max 50), `cursor` (opt) | `items[]`, `waitingCount`, `nextCursor` | `ticket.assign` | none |
| `GET /vrms/repairs/:id` (existing) | GET | | adds `transferRequest` (the waiting one or null, with `canWithdraw`, `canDecide`) and `canRequestTransfer` with a `blockedBy` reason | unchanged | |
| `GET /vrms/repairs` (existing list), dashboard ticket rows | GET | | adds `transferPending: boolean` per row | unchanged | |
| `GET /vrms/lookups/transfer_reason` (existing route) | GET | | the active reasons | `config.read` | |

Decision routes answer the ticket detail so the page redraws at once. All new routes document their replies and errors in `docs/openapi.json` (`npm run openapi`).

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| Request | requester's `mechanic_id` | the `mechanics` row whose `auth_user_id` is `req.user.sub` and which is assigned to the ticket |
| Request | `requested_by_user_id`, `requested_by_name` | the token (`sub`, `whoName(user)`) |
| Request | the reason's name and whether it is Other | `lookup_values` (`name`, `name_key = 'other'`) |
| Request | allowed statuses | a `TRANSFERABLE_STATUSES` constant beside `ticket-statuses.ts` (`ASSIGNED`, `IN_PROGRESS`) |
| Approve | the ticket's mechanics at commit | `ticket_assignments` read after the ticket row lock |
| Approve | the replacement's eligibility | `mechanics.is_active`, `mechanics.assignable`, `repair_tickets.verified_by_user_id` |
| Approve, reject, withdraw | `decided_by_*`, `decided_at` | the token and the transaction's `now` |
| Automatic close | cause and actor | the calling path: `applyStatusMove` (`STATUS_CHANGED`), `saveMechanics` and `releaseInTx` (`REQUESTER_REMOVED`); actor `SYSTEM_ACTOR` |
| Banner | requester, reason, note, suggested name, waited since | the request row with its relations |
| Banner | `canDecide`, `canWithdraw` | the caller's ability (`ticket.assign`) and `requested_by_user_id = sub` |
| Dashboard list | plate, ticket number, status | the ticket and its vehicle |
| Dashboard list | how long it waited | `created_at`, against the fetch time on the client |
| Notification text | requester, decider, replacement, reason, rejection reason | the event's `data`, frozen at create (spec 0031) |
| Audit rows | mechanics before and after | the assignment rows read under the lock, names in assignment order |

**Key invariants**:
- At most one PENDING request per ticket (the partial unique index).
- A PENDING request's requester is assigned to its ticket, and the ticket is Assigned or In progress: every path that breaks either closes the request in the same transaction (AC-8).
- Approval never leaves a ticket with no mechanic, so it never triggers the assignment moves M1 or M2, and never changes the ticket's status.
- Every change writes its audit row and notification in the same transaction (spec 0021, spec 0031). Approval bumps the ticket's `updatedAt` and `lastActivityAt` (so an open edit dialog goes stale), not `editedAt`.
- An automatic close's System row doesn't move `lastActivityAt` (only a person's action does) and is stamped 1 ms after the action's own last row.

**Security model**:
- Ask: `ticket.work` on the ticket (the existing CASL rule, assigned only). Decide: `ticket.assign` plus read on the ticket. Withdraw: the requester only. Nobody decides their own request. No new permission key, so welinc-auth's catalog and the portal matrix don't change.
- Every garage's chiefs see every request until feature 59 (mechanic home garage) gives mechanics a garage.
- The ticket detail's banner shows the request to anyone who can read the ticket. The dashboard list shows only tickets the caller can read.
- Name copies are on the erasure list (AC-14). No costs or personal data beyond names.

**Configuration required**: none. No new environment variables; the reasons are a lookup list, the email default is a setting (`notifications.email.transfer.requested`).

**Web surface** (plain, on the current components; every page is being redesigned, so no polish):
- Ticket page: "Request transfer" in the ticket's next action area or ⋮ menu for an eligible mechanic; the request dialog; the banner (like `SendBackBanner`) with Withdraw, or Approve and Reject; the approve dialog with the mechanic picker; the reject dialog.
- Repair list and dashboard rows: the "Transfer requested" marker.
- Dashboards: `TransferRequestsList` on the Chief and Admin dashboards.
- Settings: the `transfer_reason` panel in Lookup lists. Notifications settings: the "Requests" group.
- Audit text for the four types in `auditEvents.ts`.

**Critical test scenarios**:
- Happy path: a mechanic requests with a reason; a Chief approves with a replacement; the requester is off, the replacement is on, the status hasn't moved, three audit rows exist, and the requester and replacement each got one item. Verifies AC-1, AC-5, AC-11, AC-12.
- Failure case: two Chiefs approve the same request at once; one wins, the other gets 409 `TRANSFER_DECIDED`. A second request on a ticket with one waiting answers 409 `TRANSFER_PENDING`. Verifies AC-3, AC-9.
- Automatic close: sending the ticket for verification, an override, the mechanics edit removing the requester and a release each close the request as CANCELLED with the right cause. Verifies AC-8.
- Auth/permission: a mechanic not on the ticket gets 403 on request; the requester gets 403 `OWN_TRANSFER` on approve; a mechanic without `ticket.assign` gets 403 on approve and on the list. Verifies AC-1, AC-5, AC-10.

## Build plan

Tracer Bullet: the thinnest working thread end to end first, then thicken. Backend unit tests cover the state rules, guards and permissions; no `/check verify` or `/test` until the page redesign locks the feature.

1. **Migration `transfer_requests`**: the enum, the table, its indexes, the raw SQL partial unique index, the five reason values; `transfer_reason` in `LOOKUP_LISTS`; the name copies on the erasure list; the partial index drift guard test. Satisfies AC-2, AC-3, AC-14.
2. **Thin thread, request and approve**: `TransferRequestsService` with request (status, assignment, reason and note rules, one pending) and approve (lock, guarded update, assignment swap, AC-5 rules), the `TRANSFER_REQUESTED` and `TRANSFER_APPROVED` audit builders, the routes, `transferRequest` and `canRequestTransfer` on the ticket detail. Web: the request dialog, the banner with Approve and the approve dialog. Satisfies AC-1, AC-2, AC-3, AC-4, AC-5, AC-12.
3. **Reject and withdraw**: both routes, `TRANSFER_DECLINED` and `TRANSFER_CANCELLED`, the own request rule, the decided race. Web: Reject dialog, Withdraw. Satisfies AC-6, AC-7, AC-9, AC-10, AC-12.
4. **Automatic close**: one helper `closeWaitingTransfer(tx, ticketId, cause, at)` called from `applyStatusMove` (when `move.to` leaves the transferable statuses), `saveMechanics` and `releaseInTx` (when the requester leaves). Satisfies AC-8.
5. **Notifications**: the three catalog types and the "Requests" group (backend catalog, web settings group, notification display). Satisfies AC-11.
6. **Queues and markers**: `GET /vrms/transfer-requests`, `transferPending` on list and dashboard rows; web `TransferRequestsList` on the Chief and Admin dashboards, the list marker, the Settings lookup panel, the audit text. Satisfies AC-4, AC-13, AC-2, AC-12.
7. **Docs and checks**: `npm run openapi`, seed waiting, approved and rejected requests in `prisma/seed.ts` on seeded tickets (several of each since the demo showcase, spec 0032 AC-8c), lint and build in both repos, typecheck in web-vrms. Satisfies all.

## Consequences

**Positive**:
- A mechanic has a proper way to hand off work, and chiefs keep control of assignment.
- No change in welinc-auth or any other group's repo.
- Reasons are a lookup list, so the reports module (feature 45) can count handoffs by reason.

**Negative / tradeoffs**:
- Every chief sees every garage's requests until feature 59.
- A request never expires on its own; one left waiting needs feature 43 (stuck alerts) to remind anyone.
- The approval row replaces the two usual assignment rows, so a reader counting assignments from audit rows must also read `TRANSFER_APPROVED` (no reader does today).
- One more raw SQL partial index Prisma doesn't know about (guarded by the test).

**Neutral**:
- The migration name must be told to the lead, who orders it against the integration branch's migrations.
- On hold (feature 31) joins the transferable statuses when it is built.

## Follow-up

- [ ] Feature 59: narrow `transfer.requested` and the dashboard list to the garage's chiefs.
- [ ] Feature 31: add On hold to `TRANSFERABLE_STATUSES` and the "Requests" group's hold types.
- [ ] Feature 43: a reminder for requests waiting longer than a setting.
- [ ] Feature 45: handoffs by reason in the reports.
- [ ] Verify and test wait for lock in (the ticket page redesign).

## Rationale

See [rationale.md](rationale.md).
