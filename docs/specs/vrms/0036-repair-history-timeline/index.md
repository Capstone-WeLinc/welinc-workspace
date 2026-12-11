# 0036. Repair history timeline

**Date**: 2026-12-01
**Status**: In Progress
**Amended**: 2026-12-12: AC-16, the Deleted account tag.

## Summary

Every ticket gets a full timeline of what happened to it, open to everyone who can open the ticket (today only Admins see it). Each entry is one short sentence that expands to show the before and after values, the note and the files. You can filter it by the seven audit categories, and a divider marks what is new since you last looked. Each truck also gets one history: all its repairs, newest first, with its availability changes, and the existing "Recurring issue" mark from the integration work. Mechanics see past repairs of a truck they are working on as short summaries only. No new tables: it reads the audit log, the tickets and the vehicle changes that already exist.

**Depends on**: integration slice 2 (`feat/integration-slice-2` in welinc-backend-vrms and welinc-web-vrms, spec 0029 child 0005) merged into `development`, for `isRepeatRepair`, the settings `repairs.repeatCount` and `repairs.repeatWindowDays`, `repeatCategories()` and the `RecurringIssueChip`. Also spec 0037 for the seen store and live updates (built first).

## Requirements

**User stories**:
- As a mechanic, I want to see everything that happened on a ticket I'm working on, so that I know what was tried, sent back or changed before me.
- As a mechanic, I want to see the past repairs of the truck in front of me, so that the last fix can guide my diagnosis.
- As a Chief Mechanic or Admin, I want one history per truck with every repair and every availability change, so that I can spot trouble and answer "what happened to this truck".
- As anyone coming back to a ticket, I want to see what is new since my last visit, so that I don't reread the whole history.

**Acceptance criteria**:

*Ticket timeline*
- **AC-1**: Anyone who can open a ticket sees its timeline: Admins and Chief Mechanics on every ticket, a mechanic on tickets assigned to them now. It replaces the Admin only Activity card on the ticket page (the `audit.view` gate goes) and keeps spec 0024 AC-15's fold behaviour: closed on every visit with the newest entry on one line, the 5 newest when opened, Show all for the rest, 50 a page by cursor.
- **AC-2**: The timeline shows every audit event of the ticket except those hidden without `ticket.costs.view` (cost and document events, `hiddenAuditEvents`). Override reasons, unlock reasons, transfers, checklist and knowledge events all show to mechanics.
- **AC-3**: Each entry is one line (who, the event sentence from the shared renderer, the time). An entry that has more (before and after values, a note or reason, a file) shows a control to expand it; expanded it shows those details, and the file added in that event as a thumbnail (photo) or name (document). The timeline route returns each attachment event's file (`{ id, kind, fileName, removed }`), so this works outside the ticket page too (the truck history's inline timeline); the thumbnail and open link come from the existing `GET /vrms/repairs/:id/attachments` signed links. A file removed since shows "This file was removed". Entries with nothing more don't expand. There is no "expand all".
- **AC-4**: When the card is open, seven toggle chips (Status, Assignment, Edits, Costs, Files, Checklist, Knowledge, from the timeline catalog) filter the entries. All start on, and the choice is not remembered. The Costs chip shows only to holders of `ticket.costs.view`. With every chip off the list shows "Turn on a category to see its events".
- **AC-5**: If the person opened this ticket before and someone else has added visible entries since, a "New since you last looked" divider sits above those entries, and the closed card's line adds "· N new". The divider stays where it is for the visit; it uses the `lastSeenAt` the first timeline load returned. Own entries never count as new (`actor.id` differs from the person's id, and system entries with no actor do count).
- **AC-6**: The close entry (the `STATUS_CHANGE` or `STATUS_OVERRIDE` event whose new status is CLOSED) of a ticket with `isRepeatRepair` shows the `RecurringIssueChip` ("Recurring issue").
- **AC-7**: The timeline updates live (spec 0037): on a `ticket` signal for this ticket it reloads its first page, adds new entries on top with the landing flash, and keeps the pages already loaded below. While the stream is down it follows spec 0037's fallback.

*Truck history*
- **AC-8**: A truck history view opens from the ticket page (the plate in the Details card), from each row's plate on the History page (for `ticket.view_all` holders), and from Settings, Vehicles (its History action, replacing today's availability only dialog). It lists the truck's tickets, open ones included, newest first by creation date, 20 a page by cursor, with the current ticket marked "This ticket" when opened from one.
- **AC-9**: Each ticket entry shows the repair number, status, opened and closed dates, garage, each issue with its category and "What fixed it", and the "Recurring issue" chip when `isRepeatRepair`. For `ticket.view_all` holders it also shows the assigned mechanics, and for `ticket.costs.view` holders the total cost.
- **AC-10**: For `ticket.view_all` holders a switch shows "Repairs only" or "Everything"; Everything adds the truck's availability changes (spec 0020 `vehicle_changes`: what changed, before and after, who, the note) in the same dated list. It starts on Everything from Settings, Vehicles and on Repairs only elsewhere.
- **AC-11**: A ticket entry the person may open has "Show timeline" (loads that ticket's timeline inline, AC-1 to AC-4 apply) and "Open ticket".
- **AC-12**: A mechanic may open the truck history only while assigned to an open ticket on that truck. They get repairs only, with no mechanic names, no costs and no availability changes; "Show timeline" and "Open ticket" appear only on tickets assigned to them. Without `ticket.view_all` the plate link shows only on the ticket page of an open ticket (where the assignment is implied), never on History page rows, and the route answers 404 to anyone else.
- **AC-13**: The view refreshes live on any `ticket` signal (spec 0037, list timing), so a ticket opened or closed on the truck appears without a reload.

*New ticket hint*
- **AC-14**: On the new ticket form, once a truck is picked, the truck summary (spec 0016 AC-11) shows "Recurring issue: <category>, <count> repairs in <window> days, last <repair number>" for each issue category of that truck that meets the same rule as the mark: at least `repairs.repeatCount` closed tickets within `repairs.repeatWindowDays`, counted with `repeatCategories()`. The hint links to the truck history.

*States*
- **AC-15**: Both views have a loading skeleton, an error state with Retry that keeps already loaded entries, and an empty state ("No events yet" for a ticket; "No repairs recorded for this truck" for a truck with none).

- **AC-16** (added 2026-12-12): A mechanic or person whose welinc-auth account was deleted by themselves or by an admin shows a **Deleted account** tag beside their name in the ticket history and the Audit log, until erasure turns the name into "Deleted user" (suite spec 0012 AC-27). The server sends `deleted: true` on mechanic and person reads. Their past work stays in the history.

## Decision

**Chosen option**: Option 1: one backend for two views, a ticket timeline open to everyone who can open the ticket and a truck history built from tickets plus vehicle changes, scoped by the existing ticket read rule.

The audit log, tickets and vehicle changes already hold everything; this spec adds two read routes, opens the timeline beyond Admins, and reuses the recurring issue rule integration already built.

**Implementation skills**: `nestjs-best-practices` (`.claude/skills/nestjs-best-practices/`) · `prisma-client-api` (`.claude/skills/prisma-client-api/`) · `vercel-composition-patterns` (`.claude/skills/vercel-composition-patterns/`)

## Feature design

**Data model sketch**: no schema change. Reads `audit_logs` (index `(repair_ticket_id, created_at)`), `repair_tickets` (index `(vehicle_id)`), `repair_issues` with `issue_categories`, `ticket_assignments`, `vehicle_changes` (index `(vehicle_id, created_at)`), `attachments`, and `ticket_views` from spec 0037.

**API surface**:

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/vrms/repairs/timeline/catalog` | GET | none | `{ categories: [{ code, label, types[] }] }`, without COSTS for people lacking `ticket.costs.view` | `ticket.view` or `ticket.view_all` | none |
| `/vrms/repairs/:id/timeline` | GET | `categories[]` (optional, the seven codes), `cursor`, `limit` (1 to 100, default 50) | `{ data: AuditEvent[], nextCursor, lastSeenAt: string \| null, isRepeatRepair }` | `ticket.view` or `ticket.view_all`, plus read access to this ticket | 400 bad category or cursor, 404 not readable |
| `/vrms/vehicles/:id/history` | GET | `view` (`repairs` or `all`, default `repairs`), `cursor`, `limit` (1 to 50, default 20) | `{ data: HistoryItem[], nextCursor }` | full shape for `ticket.view_all` or `vehicle.manage` holders (Settings, Vehicles is gated by `vehicle.manage`); otherwise `ticket.view` with the AC-12 rule | 400, 404 vehicle id unknown or not allowed |
| `/vrms/vehicles/:id/summary` (existing) | GET | unchanged | adds `recurringIssues: [{ categoryId, categoryName, count, lastRepairNumber, lastClosedAt }]` and `repeatWindowDays` | unchanged (`ticket.create`) | unchanged |
| `/vrms/repairs/history` (existing) | GET | unchanged | each row adds `vehicleId` (missing today) | unchanged | unchanged |

Both new repairs routes are declared before `:id` where the path needs it. The timeline reuses `findAuditEvents`'s filter and paging code with `ticketId` forced and no actor, date or repair number filters. `findAuditEvents` has no ticket scope of its own (its route relies on `audit.view`), so the timeline route first checks the ticket against `readableTickets(ability)` and answers 404 when it doesn't match. Attachment events gain `file`, read from `attachments` by the `attachmentId` in `changes`.

`HistoryItem`:
- `{ kind: 'ticket', at, ticket: { id, repairNumber, status, createdAt, closedAt, garageName, isRepeatRepair, issues: [{ description, categoryName, resolutionNote }], mechanicNames?, totalCost?, canOpen } }`
- `{ kind: 'change', at, change: VehicleChange }` (same shape as `GET /vrms/vehicles/:id/changes`), only with `view=all` for `ticket.view_all` holders

Items sort by `at` descending, then kind, then id; the cursor encodes those three. The route runs two keyset queries (tickets, and changes when `view=all`), each taking `limit + 1` rows after the cursor, merges them in memory and keeps the first `limit`. The history works for any vehicle id that exists, inactive or soft deleted trucks included, so old repairs stay readable. A ticket's `at` is its `createdAt`; a change's is its `createdAt`.

**Web pieces** (self contained so the redesign can move them):
- `features/repair/components/timeline/TicketTimeline.tsx`: the card body (chips, entries, divider, paging), taking `ticketId` and `variant: 'card' | 'inline'` (inline for the truck history's Show timeline). `ActivitySection` becomes a thin FoldCard around it.
- `AuditEventItem` gains `collapsible` (default off, so the Audit logs page keeps its full rendering until feature 64).
- `features/repair/components/truck-history/TruckHistoryDialog.tsx` on `ResponsiveDialog`, opened by a `TruckHistoryLink` around a plate. Settings, Vehicles' History action opens it with `view=all`; `VehicleHistoryDialog` is removed.
- `RecurringIssueHint` in the new ticket form's truck summary.

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Timeline | who may read | `readableTickets(ability)` plus the ticket id (spec 0011 rule) |
| Timeline | hidden events | `hiddenAuditEvents(canViewCosts(ability))` (spec 0021) |
| Timeline | entry sentence and detail lines | the shared renderer `features/audit-logs/lib/auditEvents.ts` |
| Timeline | files of an entry | `changes` field `attachmentId` (spec 0021 `attachmentChanges`), joined to `attachments` by the route (`removed` when the row is gone or deleted); links from `GET /vrms/repairs/:id/attachments` |
| Timeline | category chips | `GET /vrms/repairs/timeline/catalog` (`AUDIT_CATEGORIES`, cost category dropped without `ticket.costs.view`) |
| Timeline | `lastSeenAt` | `ticket_views.last_seen_at` for the caller and ticket (spec 0037), read before the page's seen call |
| Timeline | which entries are new | entries with `at` after `lastSeenAt` and `actor.id` not the caller (no actor counts as new) |
| Timeline | recurring mark | `repair_tickets.is_repeat_repair` (integration slice 2), returned as `isRepeatRepair` |
| Truck history | mechanic allowed | a ticket on the vehicle with status in `OPEN_STATUSES` (`ticket-statuses.ts`) and a `ticket_assignments` row whose mechanic has the caller's `authUserId` |
| Truck history | ticket summary fields | `repair_tickets`, its garage, `repair_issues` with category name and `resolution_note` |
| Truck history | mechanic names | `ticket_assignments` to `mechanics.name`, only for `ticket.view_all` |
| Truck history | total cost | the same computation `findHistory` uses for `totalCost`, shown only when `visibleCostFields(ability)` has `totalCost` |
| Truck history | `canOpen` | the ticket matches `readableTickets(ability)` |
| Truck history | availability changes | `vehicle_changes` for the vehicle |
| New ticket hint | categories, count, last ticket | the caller filters the truck's CLOSED tickets to `closed_at` within `repairs.repeatWindowDays` (`repeatCategories()` doesn't filter by date), then runs `repeatCategories()` with every category they hold; a category is shown when its tickets reach `repairs.repeatCount`, the same count that marks a ticket |
| New ticket hint | count and window | settings `repairs.repeatCount`, `repairs.repeatWindowDays` |

**Key invariants**:
- The timeline never shows an event the caller couldn't see on the Audit logs page with the same cost permission.
- A mechanic's truck history never contains names, costs or availability changes.
- The recurring rule exists once (`repeatCategories()`); the hint never recomputes it differently.

**Security model**: Both new reads require a VRMS session and `ticket.view` or `ticket.view_all`. The timeline checks read access to the ticket and answers 404 otherwise. The truck history is open to `ticket.view_all` holders for every truck and to a mechanic only through a current assignment on an open ticket of that truck, with a reduced shape; everyone else gets 404, so the route can't be used to list trucks. No new permission key, so welinc-auth's catalog is unchanged. Costs and documents stay behind `ticket.costs.view`.

**Configuration required**: none.

**Critical test scenarios**:
- Happy path: a mechanic opens their ticket, sees the full timeline without cost events, expands a photo upload entry and sees the thumbnail. Verifies **AC-1**, **AC-2**, **AC-3**.
- Filters: turning off Checklist hides step ticks; turning all off shows the hint text. Verifies **AC-4**.
- Coming back: the Chief opens a ticket, a mechanic adds two entries, the Chief returns and sees the divider above two entries and "· 2 new" on the closed card. Verifies **AC-5**.
- Truck history, Chief: Everything shows tickets and availability changes in date order with costs. Verifies **AC-8**, **AC-9**, **AC-10**.
- Truck history, mechanic: assigned to an open ticket on truck A they see summaries without names or costs; on truck B with no assignment the route answers 404. Verifies **AC-12**.
- Hint: a truck with three closed brake tickets in 90 days shows the brake hint on the new ticket form; a truck with two shows nothing. Verifies **AC-14**.
- Live: a ticket opened on the truck by another person appears in the open truck history within 2 s. Verifies **AC-7**, **AC-13**.

## Build plan

Tracer Bullet, after spec 0037 and integration slice 2 are merged. Backend first, then the UI on today's ticket page in today's style.

1. Backend: `GET /vrms/repairs/timeline/catalog` and `GET /vrms/repairs/:id/timeline` (reusing `findAuditEvents`'s internals), returning `lastSeenAt` and `isRepeatRepair`. Unit tests: mechanic scope 404, hidden cost events, category filter, cursor. Satisfies **AC-1**, **AC-2**, **AC-4**, **AC-5**, **AC-6**.
2. Backend: `GET /vrms/vehicles/:id/history` with both item kinds, the mechanic rule and the reduced shape; `vehicleId` on history rows. Unit tests: ordering across kinds, cursor, mechanic allowed and refused, no names or costs for mechanics. Satisfies **AC-8**, **AC-9**, **AC-10**, **AC-11**, **AC-12**.
3. Backend: `recurringIssues` on the vehicle summary through `repeatCategories()` and the two settings. Unit test at the threshold. Satisfies **AC-14**.
4. Web: `TicketTimeline` with collapsible entries, files, chips and states; `ActivitySection` wraps it and drops the `audit.view` gate. Satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-15**.
5. Web: the "New since you last looked" divider and "· N new"; the seen call moves to the timeline's first load (spec 0037 AC-14); `useLiveRefresh` and `LiveFlash` on new entries; the recurring chip on the close entry. Satisfies **AC-5**, **AC-6**, **AC-7**.
6. Web: `TruckHistoryDialog` and `TruckHistoryLink` on the ticket page plate, History page rows and Settings, Vehicles (removing `VehicleHistoryDialog`), with inline Show timeline and live refresh. Satisfies **AC-8** to **AC-13**, **AC-15**.
7. Web: `RecurringIssueHint` in the new ticket form. Satisfies **AC-14**.
8. Seed: check the seed gives one truck with a recurring category and a mechanic assigned to an open ticket on a truck with closed history (feature 72's data may already cover both). Satisfies **AC-12**, **AC-14**.

## Consequences

**Positive**:
- Chiefs and mechanics finally see ticket history; WL-205 is met and widened to the truck.
- One truck history replaces the availability only dialog, so a truck has a single story.
- No migration, so it carries no merge order risk.

**Negative / tradeoffs**:
- Mechanics now read override and unlock reasons written by Admins; Admins should write them knowing that.
- The truck history mixes two sources in one cursor, which is more code than two separate lists.
- It can't start building until integration slice 2 merges; that branch also edits the vehicle summary, so step 3 must start from the merged code.

**Neutral**:
- `GET /vrms/vehicles/:id/changes` stays for now (nothing else calls it after step 6); remove it with feature 64 or leave it.
- The Audit logs page keeps its current rendering until its redesign (feature 64).

## Follow-up

- [ ] Spec 0035 (phone app): the read only ticket screen can show the timeline later through `GET /vrms/repairs/:id/timeline`, which already enforces mechanic scope.
- [ ] Feature 64: share `TicketTimeline`'s collapsible entries with the Audit logs page redesign.
- [ ] Reports (feature 45): count recurring issues per truck and category from `is_repeat_repair`.
- [ ] Redesign: the ticket page and truck history placement follows whichever ticket page board the team picks; the components are self contained for that move.

## Rationale

See [rationale.md](rationale.md).
