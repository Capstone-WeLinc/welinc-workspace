# 0038-0003. Close an outsourced repair

## Summary

When the truck comes back, an Admin or Chief Mechanic closes the shop job with the shop's receipt, the final cost in PHP and the date it returned. The receipt is the proof of work; an inspection note and an After photo are welcome but not required. The shop's cost is added to whatever was spent in house, so the ticket total is complete. If the cost calls for approval, the ticket waits in Pending approval (0004); otherwise it closes. Scope row 38.

## Requirements

- **AC-32**: Holders of `ticket.outsource.costs` (0038 AC-3) see **Close shop job** on a ticket in `OUTSOURCED` whose job is `AT_SHOP`. The dialog asks for: **receipts** (at least one, images or PDF, kind `RECEIPT`, uploaded through the existing attachments route); the **final cost** (PHP, more than 0, at most 10,000,000, two decimals); **returned** (date and time, not before the job's `sent_at`, not in the future); an **inspection note** (optional, up to 500 chars); and an optional **After photo** through the ticket's existing photo upload.
- **AC-33**: The close dialog uploads receipts through the existing attachments route with `kind: RECEIPT` and the open job's id (`outsourcedJobId`), and the server sets `outsourced_job_id` at upload. Holders of `ticket.outsource.costs` may upload such receipts while the job is `AT_SHOP`, and remove them until the job is `CLOSED`. Receipts without a job keep today's cost only rules, so a Chief never sees in house receipts (0038 AC-3).
- **AC-34**: Before submitting, the dialog shows the authorized amount and whether approval will be needed, with the rule that triggers it ("Needs approval: PHP 20,000.00 or more" or "Needs approval: 15% over the authorized PHP 10,000.00"), using the same rule as the server (0004 AC-41).
- **AC-35**: `POST /vrms/repairs/:id/outsource/close` runs in one transaction with the ticket row locked. It checks `lastUpdatedAt`, that the job is `AT_SHOP`, and that every receipt id is a live `RECEIPT` already linked to this job (at least one). It sets `returned_at`, `final_cost`, `inspection_note`, `closed_by_*` and `close_submitted_at`, and writes `OUTSOURCE_CLOSE_SUBMITTED` plus a `COST_UPDATE` row with the final cost. Then:
  - **no approval needed**: the job becomes `CLOSED` (`ended_at`), `outsourced_cost` becomes the sum of the ticket's closed jobs' `final_cost`, `totalCost` follows 0038 AC-6, and the ticket moves with M11 to `CLOSED`;
  - **approval needed**: the job becomes `AWAITING_APPROVAL` with `approval_rule`, and the ticket moves with M10 to `PENDING_APPROVAL`; `outsourced_cost` waits for the approval.
- **AC-36**: The receipt counts as proof of completion: no proof or photo rule applies to M10 or M11 (spec 0018 AC-8 already skips them). This settles spec 0018's open question: a returned truck needs no After photo. The close asks no closing odometer reading, and the `tickets.require_costs_to_close` setting doesn't apply (the final cost is always required here).
- **AC-37**: On a close to `CLOSED` (M11 here, M12 in 0004) `applyStatusMove` already sets the verified fields to the acting person (the closer for M11, the approver for M12); the route passes the `repeatRule` option as the status endpoint does, so integration's recurring issue check (`checkRepeatRepair`) runs as on any close. `ticket.verified` goes to assigned mechanics only, so with none left it notifies nobody, which is fine: 0004 AC-46 covers the people who care.
- **AC-38**: VMMS hears the close as today's mapping says: `PENDING_APPROVAL` reads as `OUTSOURCED` with the same shop, and `CLOSED` as `COMPLETED`; its repair history total includes the outsourced cost through 0038 AC-6.
- **AC-39**: (Amended 2026-12-12; it was "never changed by the cost save".) The cost save (`PATCH /vrms/repairs/:id/costs`) leaves `outsourced_cost` as it is, unless it carries `outsourcedCost` (PHP, above 0, 2 decimals): then the ticket must be finished, unlocked and hold a closed shop job (`can.editShopCost`, else 400 "The outside shop cost can only be corrected after the shop job closed, while the ticket is unlocked." otherwise), and the caller needs `ticket.costs.edit` and `ticket.outsource.costs`. The amount is the total over all the ticket's closed shop jobs: it becomes the final cost of the newest closed job (earlier jobs keep theirs; an amount that leaves the newest job at 0 or less answers 400 naming the earlier jobs' sum), and the total is recomputed with 0038 AC-6. The same save relocks the ticket and writes its one `COST_UPDATE` audit row. A raise that a close would have needed approval for follows 0004 AC-41 and AC-43.
- **AC-40**: Errors read plainly: no receipt, "Add the shop's receipt."; no cost, "Enter the final cost from the receipt."; returned before sent, "The truck can't return before it was sent."; a receipt from another ticket, 400.

## Feature design

**API surface**:

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/vrms/repairs/:id/attachments` (existing) | POST | `kind: RECEIPT`, new optional `outsourcedJobId` | unchanged | adds AC-33's rule for `ticket.outsource.costs` | 409 when the job isn't open |
| `/vrms/repairs/:id/outsource/close` | POST | `receiptIds` uuid[] (1 to 10), `finalCost` decimal string, `returnedAt`, `inspectionNote?`, `lastUpdatedAt` | `{ ticket, job, approvalNeeded: boolean }` | `ticket.outsource.costs` | 400, 404, 409 stale, 422 wrong status or job state |

**Value sourcing**:

| Value | Source |
|---|---|
| Approval needed and its rule | 0004 AC-41 over `final_cost`, `authorized_amount` and the two settings |
| `outsourced_cost` | sum of `final_cost` of the ticket's `CLOSED` jobs |
| Ticket total | 0038 AC-6 |
| Verified by on close | `req.user` (M11) |

**Web pieces**: `features/repair/components/outsource/CloseShopJobDialog.tsx` (receipt upload with the existing upload queue, cost, returned date, note, the approval preview). The job panel (0002 AC-22) shows the submitted cost and receipts once submitted.

**Critical test scenarios**:
- Close at PHP 8,000 with no authorized amount: `CLOSED`, `outsourced_cost` 8,000, total equals parts + labour + 8,000. Verifies **AC-35**, 0038 **AC-6**.
- Close at PHP 25,000: `PENDING_APPROVAL`, no cost added yet. Verifies **AC-35**.
- A role with `ticket.outsource.costs` but no `ticket.costs.view` (a custom role, or a Chief with `ticket.costs.view` turned off) uploads the receipt and closes, and sees the job's cost but not the parts list; with `ticket.outsource.costs` turned off a Chief sees no Close shop job and the route answers 403. Verifies **AC-32**, **AC-33**, 0038 **AC-3**.
- The recurring issue check runs on the close. Verifies **AC-37**.

## Rationale (short)

The receipt is the shop's own evidence of the work and the money, which is why WL-211 counts it as proof; demanding an After photo would force office staff out to the yard for every close. Adding the shop cost to the in house cost (rather than overwriting labour) keeps money already spent before the send, and gives reports a clean in house vs outsourced split.
