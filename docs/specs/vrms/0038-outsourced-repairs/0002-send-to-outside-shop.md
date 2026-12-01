# 0038-0002. Send to an outside shop

## Summary

An Admin or Chief Mechanic sends a ticket to an outside shop from VMMS's list. Every send needs a reason from a list the Admin manages, the work requested, and an expected return date, and it can carry an "authorized up to" amount. The assigned mechanics are released, the return date becomes the ticket's due date, and the server prints a job order PDF that stays on the ticket exactly as sent. A ticket can be brought back in house if the shop can't do the job. Scope row 37.

## Requirements

*Sending*
- **AC-15**: Holders of `ticket.outsource` see **Send to outside shop** on a ticket in `OPEN`, `ASSIGNED`, `IN_PROGRESS` or `ON_HOLD`. The dialog asks for: the **shop** (picker over the shops the context route returns, which reads `OutsideShopsService` itself, so the dialog doesn't need `config.read`); the **reason** (active values of the `outsource_reason` list, required); a **note** (optional, up to 500 chars); the **work requested** (required, 10 to 2000 chars, prefilled with one line per issue, "Issue 1: <description>"); **sent** (date and time, default now, not in the future, at most 7 days back); **expected return** (date and time, required, after sent, at most 90 days after it); **authorized up to** (optional, PHP, more than 0 and at most 10,000,000; shown only to holders of `ticket.outsource.costs`, and the server answers 403 when someone without it sends an amount). It shows "N in house mechanics are free right now" from the context route.
- **AC-16**: `POST /vrms/repairs/:id/outsource` runs in one transaction with the ticket row locked: it checks `lastUpdatedAt` (409 when stale), that the shop is in VMMS's live list (409 `SHOP_NOT_LISTED`; when only a kept list is available the send answers 503, because VMMS would refuse the repair event for a shop it no longer lists), that the reason is active (400), and that no job is open (409 `JOB_OPEN`). It creates the job with the next `sequence`, then moves the ticket with M9 through `applyStatusMove` (audit `OUTSOURCE_SENT`), setting `vmmsProviderId` and `outsideShopName` on the ticket, so VMMS's repair event carries the shop as today.
- **AC-17**: `free_mechanics_at_send` is the count of active, assignable mechanics with no assignment on an `IN_PROGRESS` ticket at the moment of sending, from one new query (the same meaning as `isOccupied` in `mechanic-workload.ts`, which works per mechanic).
- **AC-18**: The send removes every mechanic assignment through `releaseMechanics(tx, ticket, actor)`, extracted from the inline unassign code in `ticket-edits.service.ts` (it never triggers the M2 move back to `OPEN`): one `MECHANIC_UNASSIGNED` audit row and one `ticket.unassigned` notification per mechanic, written before the `OUTSOURCE_SENT` row, and any waiting transfer request closes as the edit path closes it today. Their workload frees, and mechanics no longer see the ticket.
- **AC-19**: The send calls `setDueAt(tx, ticket, { dueAt: expectedAt, source: OUTSOURCE, reason: "Sent to <shop>" })`, so BMS hears the expected return (spec 0029 child 0003) and the due alerts use it.
- **AC-20**: The ticket page's due date shows "Shop's return date" as its source while the source is `OUTSOURCE`. `recomputeDueAt` skips an `OUTSOURCE` date as it skips `MANUAL`, so priority or issue edits, expedites and resets don't overwrite it. A hand edit of the due date while a job is `AT_SHOP` (the shop gave a new date) also writes the job's `expected_at` and keeps the source `OUTSOURCE`.
- **AC-21**: `ticket.due_soon` and `ticket.overdue` on a ticket in `OUTSOURCED` go to the open job's sender (new recipient kind `outsourceSender` in the notification catalog; overdue's locked bell covers the sender the way it covers assigned mechanics). A ticket in `PENDING_APPROVAL`, or whose job has `returned_at`, gets no due alerts (the truck is back): `due-alerts.job.ts` leaves them out in both its select and its claim. On the web, `lib/mechanicProblem.ts` doesn't flag "No mechanic" on `OUTSOURCED` or `PENDING_APPROVAL` tickets, and `lib/utils/due.ts` doesn't count `PENDING_APPROVAL` as overdue.

*The ticket while at the shop*
- **AC-22**: While a job is open the ticket page shows a shop job panel: the shop and its contact (when VMMS gives it), the job order number with Download, the reason and note, the work requested, sent, expected return (with "N days late" once past), the authorized amount (per 0038 AC-3), and who sent it. Earlier rounds show in the timeline (spec 0036).
- **AC-23**: "Pick the outside shop" and `PUT /vrms/repairs/:id/outside-shop` (with its web call) are removed: a ticket reaches `OUTSOURCED` only through a send, which always records the shop. At M10 and M13 the ticket's `outsideShopName` is refreshed from VMMS's live list by `vmms_provider_id` (VMMS matches shops by name), so a shop renamed in VMMS doesn't stall the repair events; a shop VMMS deactivated meanwhile makes the event fail into the existing Deliveries list, with its Retry.

*The job order*
- **AC-24**: After the send commits, the server builds the job order PDF with `pdf-lib` (A4 portrait, built in Helvetica, long text wrapped, a new page when it runs over) and stores it as a `JOB_ORDER` attachment linked to the job, named `<number>.pdf`, through a new `storeGeneratedFile()` path in the attachments service (no multipart upload, no PDF pipeline, the ticket row locked), writing `JOB_ORDER_CREATED` instead of `ATTACHMENT_ADDED`. `JOB_ORDER` gets a `KIND_RULES` entry, stays out of `UPLOAD_KINDS` (nobody uploads one), and doesn't count toward `uploads.max_documents`. Repair numbers run to about 20 characters (`REP-20261203-K7Q2-S1`), which the layout allows for. Contents: "WeLinc Logistics", the title "Job order", the number (`REP-0142-S1`), the date sent, from (the ticket's garage), to (the shop name, then contact person, phone and address or blank lines for each), the truck (plate, model, type, the last odometer reading), the repair ticket number, the work requested, the expected return, "Authorized up to PHP 20,000.00. Call WeLinc before any work beyond this amount." when set, else "No amount authorized yet. Call WeLinc with a quote before starting work.", signature lines "Sent by <name>" and "Received by (shop): name, signature, date", and the footer "Bring this job order back with your receipt." The reason is internal and not printed.
- **AC-25**: Money prints as "PHP 20,000.00" (the built in font has no peso sign). Every string goes through a WinAnsi filter first: characters the built in font can't encode (emoji, most non Latin scripts) become "?", because `pdf-lib` throws on them.
- **AC-26**: If building or storing the PDF fails, the send still stands; the panel shows "Job order not ready" with **Retry**, which calls `POST /vrms/repairs/:id/outsource/job-order` (idempotent: it answers the stored file when one exists).
- **AC-27**: A stored job order is never rebuilt or removed (the archive is what was handed over): `canRemove` returns false for `JOB_ORDER` even with `ticket.files.remove_any`. A reprint downloads the same file through the usual signed link.
- **AC-28**: `JOB_ORDER` files are visible to holders of `ticket.outsource.costs` (0038 AC-3) and `ticket.costs.view`, and to holders of `ticket.outsource` when the job has no authorized amount (nothing on it is money); hidden from everyone else like other cost only files.

*Bringing it back*
- **AC-29**: Holders of `ticket.outsource` see **Bring back in house** on a ticket in `OUTSOURCED` whose job is `AT_SHOP` (or that has no open job). It needs a reason (5 to 500 chars). `POST /vrms/repairs/:id/outsource/bring-back` ends the job as `PULLED_BACK` (with `ended_at` and `end_reason`; when no job is open it just moves the ticket), moves the ticket with M15 to `OPEN` (audit `OUTSOURCE_BROUGHT_BACK`), clears `vmmsProviderId` and `outsideShopName` through the move's `data` (VMMS hears `OPEN`, which it accepts after `OUTSOURCED`), and recomputes the due date by the priority and issue rule (source `PRIORITY` or `ISSUE_TYPE`, whichever the rule picks, ignoring the old `OUTSOURCE` date) with the reason "Brought back in house".
- **AC-30**: After a bring back the ticket can be assigned in house or sent again; a new send gets the next sequence (`REP-0142-S2`).
- **AC-31**: Errors read plainly: VMMS down with no kept list, "VMMS can't be reached, so the shop list isn't available. Try again in a minute."; a shop gone from the list between pick and send, "This shop is no longer listed in VMMS. Pick another."; a stale ticket, the usual "This ticket changed. Reload and try again."

## Feature design

**API surface**:

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/vrms/repairs/:id/outsource/context` | GET | none | `{ shops, stale, freeMechanics, workRequestedDraft, nextJobOrderNumber }` | `ticket.outsource` | 404 |
| `/vrms/repairs/:id/outsource` | POST | `vmmsProviderId` uuid, `reasonId` uuid, `reasonNote?`, `workRequested`, `sentAt`, `expectedAt`, `authorizedAmount?`, `lastUpdatedAt` | 201 `{ job, ticket }` | `ticket.outsource` | 400, 404, 409 `SHOP_NOT_LISTED`, `JOB_OPEN`, stale, 422 wrong status, 503 `VMMS_UNAVAILABLE` |
| `/vrms/repairs/:id/outsource/job-order` | POST | none | `{ attachment }` | `ticket.outsource` | 404 no open job, 503 storage |
| `/vrms/repairs/:id/outsource/bring-back` | POST | `reason`, `lastUpdatedAt` | `{ ticket }` | `ticket.outsource` | 400, 404, 409 stale, 422 wrong status |
| `/vrms/repairs/:id` (existing) | GET | unchanged | adds `outsourceJob` (the open job, money fields per 0038 AC-3) and `outsourceJobCount` | unchanged | unchanged |

**Value sourcing**:

| Value | Source |
|---|---|
| Shop name, contact | the chosen entry of `OutsideShopsService.list()` |
| Reason options | `lookup_values` where list is `outsource_reason` and active |
| Work requested draft | the ticket's `repair_issues.description`, in order |
| Free mechanics | AC-17 query |
| Next number | 0038 shared value sourcing (sequence) |
| Garage, plate, model, type, odometer on the PDF | `repair_tickets.garage`, `vehicles` and its type, `vehicleOdometerFloor()` |
| Sent by | `req.user` name and id |
| Due alert recipient | `outsourced_jobs.sent_by_user_id` of the open job |

**Web pieces**: `features/repair/components/outsource/SendToShopDialog.tsx` (react hook form), `OutsourceJobPanel.tsx`, `BringBackDialog.tsx`. The send action joins the ticket page's actions where the status moves live today.

**Critical test scenarios**:
- Send from `IN_PROGRESS` with two mechanics: both released with notifications, status `OUTSOURCED`, due date equals the expected return with source `OUTSOURCE`, BMS update queued, job order stored. Verifies **AC-16** to **AC-19**, **AC-24**.
- Two Admins send the same ticket at once: one wins, the other gets 409. Verifies **AC-16**, 0038 **AC-4**.
- Storage down during the PDF: the send stands, Retry stores it later. Verifies **AC-26**.
- Bring back: `OPEN`, job `PULLED_BACK`, shop cleared, due date recomputed; a new send is `-S2`. Verifies **AC-29**, **AC-30**.
- A mechanic calls the send route: 403. Verifies 0038 **AC-2**.

## Rationale (short)

Always asking for a reason (instead of Jira's "only when someone is free") gives one consistent record that reports can trust; the free mechanics snapshot lets anyone check the in house first rule after the fact. Releasing the mechanics matches reality (they can't work a truck that isn't there) and frees their workload; the sender owns the deadline instead. Using the return date as the due date reuses `setDueAt`, which already reaches BMS and the alerts. A stored server PDF, numbered per ticket (not "JO", which BMS uses for its own job orders), means the archive matches the paper the shop holds; `pdf-lib` is already a dependency. Bring back in house closes a dead end the status table had.
