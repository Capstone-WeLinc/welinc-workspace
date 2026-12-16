# 0038-0004. Approval for outsourced repairs

## Summary

Outside shop work that is expensive, or noticeably over what was authorized, waits for a management sign off before the ticket closes. Small jobs close straight away. The person who recorded the close can never approve it. An approver approves (the ticket closes, with their name and date) or returns it with a reason (the closer fixes the receipt or the cost and submits again). Scope row 39.

## Requirements

- **AC-41**: A close needs approval when the final cost is at least `outsource.approvalThreshold` (rule `THRESHOLD`), or when the job has an authorized amount and the final cost exceeds it by more than `outsource.overAuthorizedPercent` percent (rule `OVER_AUTHORIZED`); both give `BOTH`. The settings are read at submit time and the rule is stored on the job. A threshold of 0 makes every close need approval. The web preview (0003 AC-34) and the server share one function, `approvalRuleFor(finalCost, authorizedAmount, settings)`. A correction of a closed job's final cost (0003 AC-39, amended 2026-12-12) uses the same function: a raise that would have needed approval needs a caller who holds `ticket.outsource.approve` (else 422 `APPROVAL_NEEDED`) who did not record the close (else 422 `SELF_APPROVAL`).
- **AC-42**: On a ticket in `PENDING_APPROVAL`, holders of `ticket.outsource.approve` see an approval panel: the shop, the job order, the work requested, sent and returned (days at the shop against days promised), the authorized amount, the final cost and the difference, the receipts (viewable), the inspection note, who closed it, and the rule that triggered approval. It offers **Approve** and **Return**. Everyone else who can read the ticket sees "Waiting for approval".
- **AC-43**: `POST /vrms/repairs/:id/outsource/approve` (ticket row locked, `lastUpdatedAt` checked) requires the job in `AWAITING_APPROVAL` and a caller who is not the job's `closed_by_user_id` (403 "You recorded this close, so someone else must approve it."). It sets `approved_by_*` and `approved_at`, makes the job `CLOSED` (`ended_at`), updates `outsourced_cost` and the total (0038 AC-6), and moves the ticket with M12 to `CLOSED` (audit `OUTSOURCE_APPROVED`, verified fields set to the approver, the repeat rule passed as in 0003 AC-37).
- **AC-44**: The move to `PENDING_APPROVAL` sends `outsource.approval_needed` (severity WARNING, Bell on, Email on by default) to every holder of `ticket.outsource.approve` except the closer. When nobody else holds the key, the closer's panel says "No one else can approve this yet. Ask an Admin to give the approval permission to someone, or use a status override."
- **AC-45**: `POST /vrms/repairs/:id/outsource/return` needs a reason (5 to 500 chars) and the same lock and checks as AC-43 (self return is allowed). The job goes back to `AT_SHOP` with `returned_count` plus 1 and `last_return_reason`; its receipts stay linked and its close fields stay as the prefill for the next submission. The ticket moves with M13 to `OUTSOURCED` (audit `OUTSOURCE_RETURNED` with the reason). A job with `returned_at` set gets no due alerts (the truck is back).
- **AC-46**: An approval sends `outsource.approved` (INFO, Bell only by default) to the closer and, when different, the sender. A return sends `outsource.returned` (WARNING, Bell and Email by default) to the closer, with the reason.
- **AC-47**: The dashboard shows approvers a **Waiting for your approval** list: tickets in `PENDING_APPROVAL` they didn't close, oldest first. Repair list rows gain `outsourceClosedByUserId` (only for `PENDING_APPROVAL` rows) so the list can leave out the approver's own.
- **AC-48**: Two approvers acting at once: one wins, the other gets 409 "Someone already decided this." The approver's name and date show in the job panel and the timeline.

## Feature design

**API surface**:

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/vrms/repairs/:id/outsource/approve` | POST | `lastUpdatedAt` | `{ ticket, job }` | `ticket.outsource.approve` | 403 self, 404, 409 stale or decided, 422 wrong state |
| `/vrms/repairs/:id/outsource/return` | POST | `reason`, `lastUpdatedAt` | `{ ticket, job }` | `ticket.outsource.approve` | 400, 404, 409, 422 |

**Notification catalog entries** (spec 0031 shape):

| Type | Category | Severity | Recipients | Bell locked | Email default | Push default |
|---|---|---|---|---|---|---|
| `outsource.approval_needed` | REPAIR | WARNING | permission `ticket.outsource.approve`, minus the actor | none | on | off |
| `outsource.approved` | REPAIR | INFO | recipient kinds `outsourceCloser` and `outsourceSender` | none | off | off |
| `outsource.returned` | REPAIR | WARNING | recipient kind `outsourceCloser` | none | on | off |

Each gets the full catalog entry (0038 shared: label, group, target, text, rank, `notifications.email.<type>` and `notifications.push.<type>` settings), and a plain sentence for the bell, the toast and the email.

**Value sourcing**:

| Value | Source |
|---|---|
| Approval rule | `approvalRuleFor()` over `final_cost`, `authorized_amount`, the two settings |
| Approver name and date | `req.user`, `now()` |
| Days at shop, days promised | `returned_at - sent_at`, `expected_at - sent_at` |
| Approval recipients | holders of `ticket.outsource.approve` from the permission matrix and roster, minus `closed_by_user_id` |
| Own close (dashboard) | `outsourceClosedByUserId` on list rows |

**Web pieces**: `features/repair/components/outsource/ApprovalPanel.tsx`, `ReturnDialog.tsx`, `features/dashboard/components/WaitingApprovalList.tsx`.

**Critical test scenarios**:
- Authorized PHP 10,000, final PHP 11,500 (15% over, setting 10%): `PENDING_APPROVAL` with `OVER_AUTHORIZED`; final PHP 10,900 (9%) closes directly. Verifies **AC-41**.
- The closer, also an Admin, tries to approve: 403. Another Admin approves: `CLOSED`, cost added, approver recorded. Verifies **AC-43**, **AC-48**.
- Return with a reason: back to `OUTSOURCED`, the dialog prefilled, `returned_count` 1, the closer notified; resubmit and approve. Verifies **AC-45**, **AC-46**.
- Approval needed notifications reach every approver except the closer. Verifies **AC-44**.

## Rationale (short)

Purchase approval limits are how fleets and procurement tools control outside spend: small, routine jobs flow, and large or surprising ones get a second pair of eyes. Approving every close (Jira's literal rule) would stall PHP 800 jobs behind a manager; approving the quote before sending would need a new status and a slower send. No self approval follows the same principle as spec 0014's "no self verification". Both thresholds are settings so management can tune them without a release.
