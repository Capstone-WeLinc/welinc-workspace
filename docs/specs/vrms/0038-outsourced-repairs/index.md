# 0038. Outsourced repairs

**Date**: 2026-12-02
**Status**: In Progress

## Summary

Some repairs go to an outside shop. This spec covers the whole path: the shop list (owned by VMMS, shown in VRMS with VRMS's own numbers per shop), sending a ticket to a shop with a reason and a printed job order, closing it with the shop's receipt and final cost, and a management approval when the cost is high or over what was authorized. One new table records each trip to a shop, so a ticket can go out more than once and every round stays on record. The expected return date becomes the ticket's due date, so BMS and the due alerts follow it with no extra work.

## Structure

| Child | What it is | Decision it supports |
|---|---|---|
| [0001-outside-shop-directory.md](0001-outside-shop-directory.md) | The Outside shops view and per shop numbers (scope row 36) | VMMS owns shop facts; VRMS shows its own performance data |
| [0002-send-to-outside-shop.md](0002-send-to-outside-shop.md) | Send to a shop, the job order PDF, Bring back in house (scope row 37) | Reason always required, mechanics released, return date drives the due date |
| [0003-close-outsourced-repair.md](0003-close-outsourced-repair.md) | Close with receipt, final cost and return date (scope row 38) | Receipt is the proof; shop cost adds to in house cost |
| [0004-outsourced-approval.md](0004-outsourced-approval.md) | Approval above thresholds, approve or return (scope row 39) | Approval only when the money calls for it; no self approval |

Acceptance criteria are numbered once across the umbrella: AC-1 to AC-8 here (shared contracts), AC-9 to AC-14 in 0001, AC-15 to AC-31 in 0002, AC-32 to AC-40 in 0003, AC-41 to AC-48 in 0004.

**Depends on**: VMMS route 8 (`GET /vmms/fleet/outsourced-providers`) deployed to staging (it is on VMMS's `development` since 2026-12-01). Optional: VMMS adding `contactPerson`, `phone` and `address` to route 8 (the job order prints blank lines until then).

## Requirements

**User stories**:
- As an Admin or Chief Mechanic, I want to send a truck to an approved outside shop with a reason and a printed job order, so that the shop knows exactly what is authorized and VRMS records why the work left the garage.
- As the person handling the shop, I want to close the job with the shop's receipt and cost, so that the ticket's cost is complete.
- As management, I want to sign off on expensive or over budget shop work, so that outside spend stays under control.
- As an Admin, I want to see how each shop performs (speed, spend, corrections), so that I send work to the right shop.

**Acceptance criteria (shared contracts)**:
- **AC-1**: The moves M9 to M13 in `ticket-transitions.ts` switch on through their owner routes (0002 to 0004), and a new move **M15** (`OUTSOURCED` to `OPEN`, trigger `outsource`, kind `back`) is added. Spec 0014's table tests cover M15 (every open status still has a move out).
- **AC-2**: Three new VRMS permission keys in welinc-auth's catalog (`prisma/catalog/vrms.ts`, group Tickets): `ticket.outsource` "Handle outside shop jobs" (send and bring back; defaults Admin on, Chief Mechanic on, Mechanic off), `ticket.outsource.costs` "See and enter shop job money" (AC-3; Admin on, Chief Mechanic on, Mechanic off) and `ticket.outsource.approve` "Approve outside shop costs" (Admin on, Chief Mechanic off, Mechanic off). The web `PermissionKey` union and the backend's key list gain all three.
- **AC-3**: Holders of `ticket.outsource.costs` see a shop job's own money (authorized amount, final cost, the receipts and job order linked to the job) even without `ticket.costs.view`, set the authorized amount when sending, and close jobs (enter the final cost). Without it, a holder of `ticket.outsource` can still send (the dialog has no authorized amount field) and bring back, and can download a job order that carries no authorized amount, but can't close. Holders of `ticket.outsource.approve` see the same money for jobs awaiting approval. None of these keys ever shows in house parts, labour, or receipts not linked to a job. On an unlocked finished ticket the same key lets its holder correct the shop cost in the costs save (0003 AC-39, amended 2026-12-12). Turning the key off for Chief Mechanics gives Admin only closing, which some fleets prefer (and the client's current practice); the default follows how most fleets work. In code: `outsourcedCost` joins `COST_FIELDS` (`ability.factory.ts`) and `formatTicket`; attachment visibility (`attachment-kinds.ts`, `attachments.service.ts`) gains the rule "a `RECEIPT` or `JOB_ORDER` with `outsourced_job_id` is visible to holders of `ticket.outsource.costs` (and approvers while it awaits approval)". Shop jobs are reached through tickets, so the shop pages and cards also need `ticket.view_all` (mechanics are released from shop tickets).
- **AC-4**: A ticket has at most one open shop job (state `AT_SHOP` or `AWAITING_APPROVAL`), enforced by a partial unique index.
- **AC-5**: Every outsourcing action writes one audit row of its own type (category STATUS, no amounts), passed to `applyStatusMove` as the move's audit when the action moves the status; those rows carry the `repairStatus` before and after change like `STATUS_CHANGE` does (`audit-events.ts`). Amounts go in a separate `COST_UPDATE` row (category COSTS, hidden by `hiddenAuditEvents` as today); `costEvent` and `CostValues` gain `outsourcedCost`. The new types join `AUDIT_ACTIONS`, `AUDIT_CATEGORY`, `audit-coverage.spec.ts`, and on the web `features/audit-logs/lib/auditEvents.ts`, `AuditEventItem.tsx` and the timeline, so spec 0036's timeline shows them.
- **AC-6**: The ticket's `totalCost` is always `partsCost + laborCost + outsourcedCost` (each null counting as 0, and `totalCost` null only when all three are null). One helper, `ticketTotal()`, computes it, and every writer uses it: `costData`, `updateCosts` and `storedCosts` in `repairs.service.ts`, the close and approve paths, and the seed (`repairs.seed.ts`).
- **AC-6b**: The cost save (`PATCH /vrms/repairs/:id/costs`) is also allowed while the ticket is `OUTSOURCED` or `PENDING_APPROVAL`, so in house parts and labour spent before the send can be recorded without an unlock. The shop cost itself can only be corrected after the job closed, while the ticket is unlocked (0003 AC-39, amended 2026-12-12).
- **AC-6c**: The knowledge stats medians (`knowledge/knowledge-stats.ts`: cost and days, which feed due dates) leave out tickets with a `CLOSED` shop job, so shop jobs don't skew in house estimates.
- **AC-7**: A cancel (M14, `repairs.service.ts` cancel path) while a job is open ends the job as `CANCELLED`. A status override (spec 0033, the override path) out of `OUTSOURCED` or `PENDING_APPROVAL` ends it as `PULLED_BACK` with the end reason "Status override: <reason>". The override can't enter `OUTSOURCED` (`OVERRIDE_TARGETS` excludes it), so a ticket only reaches it through a send. A ticket already in `OUTSOURCED` with no open job (none should exist; old data only) offers just **Bring back in house** (0002 AC-29), which then works without a job.
- **AC-8**: The seed creates realistic outsourced history: about 12% of the seeded tickets went to a shop, the big jobs a Philippine fleet with its own garages sends out (dealer warranty work on trucks under 100,000 km, engine overhaul at a machine shop, injection pump calibration, body and paint, aircon and radiator), so outside shops come to roughly a quarter to a third of repair spend; a small fleet goes higher, since every state needs a job, with jobs in every state (at a shop on time, at a shop overdue, awaiting approval, returned once then approved, closed without approval, pulled back, cancelled). Shop ids and names come from VMMS's route 8 when it answers at seed time (the way the seed links the fleet today), else from the seed's own five shops (one per kind of work), so seeded jobs match VMMS's real shops. Each job gets a real job order PDF and receipt files in blob storage, the release audit rows, AC-6 totals and matching `statusChangedAt`. The `outsource_reason` values are inserted by the migration SQL, like `transfer_reason` in `20261203000000_transfer_requests`.

## Decision

**Chosen option**: one `outsourced_jobs` table (a row per trip to a shop) driving the existing status moves, with VMMS as the only owner of shop facts.

Outsourcing becomes a recorded job with its own life (sent, at shop, awaiting approval, closed or pulled back), while the ticket keeps its status machine and VMMS keeps the shop list.

**Implementation skills**: `prisma-cli` (`.claude/skills/prisma-cli/`) · `prisma-client-api` (`.claude/skills/prisma-client-api/`) · `nestjs-best-practices` (`.claude/skills/nestjs-best-practices/`) · `react-hook-form` (`.claude/skills/react-hook-form/`)

## Feature design (shared)

**Data model** (one migration, `20261205000000_outsourced_jobs`):

| Table | Field | Type | Notes |
|---|---|---|---|
| `outsourced_jobs` (new) | `id` | uuid | primary key |
| | `repair_ticket_id` | uuid, required | foreign key to `repair_tickets`, cascade delete |
| | `sequence` | int, required | 1, 2, 3 per ticket; unique `(repair_ticket_id, sequence)`; the job order number is `<repairNumber>-S<sequence>` |
| | `vmms_provider_id` | uuid, required | VMMS's shop id |
| | `shop_name` | varchar(150), required | snapshot of the name at send |
| | `reason_id` | uuid, required | foreign key to `lookup_values` (list `outsource_reason`) |
| | `reason_name` | varchar(100), required | snapshot |
| | `reason_note` | text, nullable | 0 to 500 chars |
| | `free_mechanics_at_send` | int, required | snapshot (0002 AC-17) |
| | `work_requested` | text, required | 10 to 2000 chars |
| | `sent_at` | timestamptz(6), required | |
| | `expected_at` | timestamptz(6), required | |
| | `authorized_amount` | decimal(10,2), nullable | |
| | `state` | enum `OutsourcedJobState`: `AT_SHOP`, `AWAITING_APPROVAL`, `CLOSED`, `PULLED_BACK`, `CANCELLED` | default `AT_SHOP` |
| | `sent_by_user_id`, `sent_by_name` | uuid, varchar(100), required | welinc-auth id and name |
| | `returned_at` | timestamptz(6), nullable | set at close |
| | `final_cost` | decimal(10,2), nullable | set at close |
| | `inspection_note` | text, nullable | 0 to 500 chars |
| | `closed_by_user_id`, `closed_by_name`, `close_submitted_at` | nullable | the latest close submission |
| | `approval_rule` | varchar(20), nullable | `THRESHOLD`, `OVER_AUTHORIZED` or `BOTH` when approval was needed |
| | `approved_by_user_id`, `approved_by_name`, `approved_at` | nullable | |
| | `returned_count` | int, default 0 | how many times an approver returned it |
| | `last_return_reason` | text, nullable | |
| | `ended_at`, `end_reason` | nullable | for `CLOSED`, `PULLED_BACK`, `CANCELLED` |
| | `created_at`, `updated_at` | timestamptz(6) | |

Indexes: `outsourced_jobs_one_open` unique on `(repair_ticket_id) WHERE state IN ('AT_SHOP','AWAITING_APPROVAL')` (raw SQL; add it to spec 0034's drift guard test list), `(vmms_provider_id, sent_at)` for shop numbers, `(state, expected_at)`.

Changes to existing tables:
- `repair_tickets`: `outsourced_cost` decimal(10,2), nullable (the sum of the ticket's closed jobs' final costs).
- `attachments`: `outsourced_job_id` uuid, nullable, foreign key to `outsourced_jobs`, set null on delete. `AttachmentKind` gains `JOB_ORDER`.
- `DueAtSource` gains `OUTSOURCE`.
- Lookup list `outsource_reason` ("Outsource reasons") in `lookup-lists.ts`, seeded: Needs special equipment, Specialist work, Body and paint, No mechanic free, Faster turnaround, Warranty.

**Settings** (`src/settings/catalog.ts`, group Outsourcing): the new group gets its own section in the web Settings thresholds editor, with units (pesos, percent).
- `outsource.approvalThreshold`: int, pesos, default 20000, min 0, max 1000000, label "Approval needed from".
- `outsource.overAuthorizedPercent`: int, percent, default 10, min 0, max 100, label "Approval needed when over the authorized amount by".

**Status moves**:

| Move | From | To | Route | Needs |
|---|---|---|---|---|
| M9 | `OPEN`, `ASSIGNED`, `IN_PROGRESS`, `ON_HOLD` | `OUTSOURCED` | `POST /vrms/repairs/:id/outsource` | shop, reason, work, dates |
| M10 | `OUTSOURCED` | `PENDING_APPROVAL` | `POST .../outsource/close` | receipt, cost, returned at; approval needed |
| M11 | `OUTSOURCED` | `CLOSED` | `POST .../outsource/close` | same; no approval needed |
| M12 | `PENDING_APPROVAL` | `CLOSED` | `POST .../outsource/approve` | |
| M13 | `PENDING_APPROVAL` | `OUTSOURCED` | `POST .../outsource/return` | reason |
| M15 (new) | `OUTSOURCED` | `OPEN` | `POST .../outsource/bring-back` | reason |

**Move messages**: `OWNER_ACTION` and `invalidMoveMessage` in `ticket-transitions.ts` get plain texts for M9 to M15 ("Send it to an outside shop", "Close the shop job", "Approve the shop cost", "Return it to the closer", "Bring it back in house"), replacing the generic "rejected" wording for M13.

**Concurrency**: each action locks the ticket row, runs the move's conditional update first and inserts or updates the job after it; a unique violation on `outsourced_jobs_one_open` (Postgres 23505) answers 409 `JOB_OPEN`. The partial index joins the drift guard list in `shared/partial-indexes.spec.ts` with this migration's name.

**Job state machine**: `AT_SHOP` to `AWAITING_APPROVAL` (close, approval needed) · `AT_SHOP` to `CLOSED` (close, no approval) · `AWAITING_APPROVAL` to `CLOSED` (approve) · `AWAITING_APPROVAL` to `AT_SHOP` (return) · `AT_SHOP` to `PULLED_BACK` (bring back, or override out) · `AWAITING_APPROVAL` to `PULLED_BACK` (override out) · either open state to `CANCELLED` (cancel).

**New audit types** (all category STATUS): `OUTSOURCE_SENT`, `OUTSOURCE_CLOSE_SUBMITTED`, `OUTSOURCE_APPROVED`, `OUTSOURCE_RETURNED`, `OUTSOURCE_BROUGHT_BACK`, `JOB_ORDER_CREATED`. Their `changes` carry the shop, reason, dates and the job id, never amounts.

**New notification types** (spec 0031 catalog, category REPAIR): `outsource.approval_needed` (0004 AC-44), `outsource.approved` and `outsource.returned` (0004 AC-46). Due alerts on outsourced tickets: 0002 AC-21. Each entry carries everything the catalog needs (label, group, target `REPAIR_TICKET`, text, severity, its rank in `NOTIFICATION_TYPES`, and the `notifications.email.*` and `notifications.push.*` settings). Two new recipient kinds, `outsourceSender` and `outsourceCloser`, resolve from the ticket's open (or just decided) job in `notifications.service.ts`; "permission minus the actor" already works because `notify()` skips the actor.

**Value sourcing (shared)**:

| Value | Source |
|---|---|
| Job order number | `repair_tickets.repair_number` + `-S` + `outsourced_jobs.sequence` |
| Next sequence | `max(sequence) + 1` for the ticket, read with the ticket row locked |
| Shop list | `GET /vrms/config/outside-shops` (VMMS route 8 through `OutsideShopsService`) |
| Ticket total | AC-6 rule over `parts_cost`, `labor_cost`, `outsourced_cost` |
| Money visibility | `visibleCostFields(ability)`, widened by AC-3 for the job's own money |

**Security model**: Every new route requires a VRMS session and the key named in its child spec, plus read access to the ticket (`readableTickets`), answering 404 otherwise. Holders of `ticket.outsource` and `ticket.outsource.costs` are Admins and Chief Mechanics by default; the second key, not the first, shows the job's money and allows closing (AC-3). In house costs stay behind `ticket.costs.view`. Approval needs `ticket.outsource.approve` and never the same person who submitted the close. VMMS sees only the shop name with the status (spec 0029), never amounts or reasons beyond today's repair history total.

**Configuration required**: none (no new environment variables).

## Build plan

Tracer Bullet across the four children: one shop job end to end (send, job order, close without approval), then approval, then the edges, then the directory numbers.

1. welinc-auth: the three catalog keys (AC-2), on a branch into `development`. Satisfies **AC-2**.
2. Migration `20261205000000_outsourced_jobs`: the table, enum, partial index, the ticket, attachment, `AttachmentKind` and `DueAtSource` changes; the lookup list and settings entries; `prisma generate` and restart the backend container. Satisfies **AC-4**, **AC-6**.
3. Backend: M15 in the table; the job module (`src/modules/vrms/outsourcing/`) with send (M9), the free mechanics snapshot, mechanic release, `setDueAt` with `OUTSOURCE`, audit rows and the AC-6 total rule in the cost save. Satisfies **AC-1**, **AC-5**, **AC-6**, 0002's **AC-15** to **AC-21**.
4. Backend: the job order PDF with `pdf-lib`, stored as `JOB_ORDER`, and its retry route. Satisfies 0002 **AC-24** to **AC-27**.
5. Web: the Send to outside shop dialog, the job panel on the ticket page, the job order download. Satisfies 0002 **AC-15**, **AC-22**, **AC-28**.
6. Backend and web: close (M11 and M10), receipts on the job, `outsourced_cost`. Satisfies 0003 **AC-32** to **AC-40**, **AC-3**.
7. Backend and web: approve and return (M12, M13), the three notification types, the approval panel. Satisfies 0004 **AC-41** to **AC-48**.
8. Backend and web: Bring back in house (M15), the cancel and override endings, retiring `PUT /vrms/repairs/:id/outside-shop`; the cost save in `OUTSOURCED` and `PENDING_APPROVAL`; the knowledge stats exclusion. Satisfies **AC-6b**, **AC-6c**, **AC-7**, 0002 **AC-23**, **AC-29** to **AC-31**.
9. Backend and web: the Outside shops section with per shop numbers, the dashboard card, the Analytics section; remove `STUB_SHOPS` once route 8 answers on staging. Satisfies 0001 **AC-9** to **AC-14**.
10. Seed: AC-8.

## Consequences

**Positive**:
- Every trip to a shop is a record with its reason, dates, money and outcome, so the in house vs outsourced ratio and per shop performance come straight from data.
- BMS and the due alerts follow the shop's return date with no new integration code.
- Shop facts keep one owner (VMMS).

**Negative / tradeoffs**:
- Outside shop money has its own key (AC-3, `ticket.outsource.costs`), apart from in house costs (`ticket.costs.view`). Chief Mechanics hold both by default, so the split matters for custom roles and for a fleet that hides in house costs from Chiefs: whoever hands the shop its paperwork must still see what it says. A fleet that wants Admin only closing turns `ticket.outsource.costs` off for Chiefs.
- A second cost source (`outsourced_cost`) means every reader of `totalCost` relies on the AC-6 rule being applied on both write paths.
- A welinc-auth catalog change is needed before the routes can be used.
- The job order shows blank contact lines until VMMS adds the fields.

**Neutral**:
- `PUT /vrms/repairs/:id/outside-shop` (spec 0029 child 0002) is retired: no path reaches `OUTSOURCED` without a send any more.
- `STUB_SHOPS` goes away.

## Follow-up

- [ ] VMMS: add `contactPerson`, `phone`, `address` to shops and route 8 (message drafted for the lead).
- [ ] Reports (feature 45): per shop and per reason reports from `outsourced_jobs`.
- [ ] Phone app (spec 0035): outsourced tickets leave mechanics' lists once released; nothing to build.
- [ ] Docs: `docs/context/vrms/glossary.md` (Outsourced shop, Job order) and `roles-and-users.md` (the two keys) through `/sync`.

## Rationale

See [rationale.md](rationale.md).
