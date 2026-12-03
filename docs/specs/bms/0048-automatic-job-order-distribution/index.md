# 0048. Automatic job order distribution

**Date**: 2026-12-03  
**Status**: Approved for implementation  
**Scope**: `welinc-web-bms` Operations Job Orders, `welinc-backend-bms` dispatch and completion services, and `welinc-mobile-bms` job-order status/post-service gating.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

## Summary

Operations currently distributes each job order manually from the Job Orders page. Confirming an assignment already notifies the assigned driver and helpers. The separate **Distribute Job Order** action changes the web job-order status from Pending to Distributed, meaning the assigned team has received the job.

Remove the manual action. When Operations confirms a complete team assignment, Dispatch automatically marks the web job order Distributed and the existing assignment notification is sent. The mobile status is a separate, date-based state: a future job is Pending even though it has been distributed to the team; on or after its Manila service date, an unfinished job is Ongoing. This keeps future trips visible to the team without opening post-service early.

## User stories

- As Operations, I do not have to remember a separate distribution action after a job order has a complete, confirmed assignment.
- As a driver or helper, I see my assigned job order before its service date and it becomes Ongoing automatically on the service date.
- As a driver, I can open post-service for an eligible job on its service date without waiting for Operations to distribute it manually.

## Acceptance criteria

- **AC-1 — Remove manual action:** The Operations Job Orders page has no **Distribute Job Order** button, dialog, or per-row action that changes a job order to Distributed. The page continues to show Pending and Distributed statuses and their counts.
- **AC-2 — Automatic distribution:** When Operations confirms a complete team assignment, Dispatch automatically marks the active job order Distributed, regardless of whether the service date is today or in the future. Reuse the existing completeness rules for driver, helper, vehicle/garage, delivery type and dispatch time. Incomplete or unconfirmed assignments remain Pending; cancelled or inactive bookings are not distributed.
- **AC-3 — Web status meaning:** In Operations, Distributed means the complete assignment has been confirmed and the job order has been sent to/received by the assigned team. The status changes immediately with successful assignment confirmation; it does not wait for the service date.
- **AC-4 — Persistent, repeat-safe transition:** The Distributed state is persisted in Dispatch and assignment retries do not duplicate notifications or create duplicate state changes. Dispatch catches up eligible assigned job orders after restart or missed assignment processing. Superseded, inactive or cancelled work is not distributed.
- **AC-5 — Separate mobile status:** Mobile does not use the web Distributed status as its Pending/Ongoing label. A future service date is Pending; an unfinished job whose service date is today or earlier is Ongoing; a completed booking is Done. Assignment confirmation can make the web status Distributed but never makes a future mobile job Ongoing.
- **AC-6 — Assignment notification:** When Operations confirms an assignment, the assigned driver and helpers receive the existing assignment notice immediately and can see the job order, whether its service date is today or later. Automatic distribution sends no additional or duplicate notice.
- **AC-7 — Post-service timing:** A future Pending mobile job cannot be opened or submitted for post-service. On or after its service date, the driver can open and submit the existing post-service form until the booking is completed. The completion service enforces the same date rule. Completed jobs remain Done and finalized records remain locked as today.
- **AC-8 — Reschedule and reassignment:** If a reschedule keeps the existing confirmed team, the web status remains Distributed and the existing schedule-change notice is sent. If dispatch releases that assignment, the job is not Distributed again until a complete replacement assignment is confirmed; the existing assignment notices are sent then. Mobile remains Pending for a future new date and becomes Ongoing on or after it. Cancelled and superseded assignments are not distributed.
- **AC-9 — Preserve assignment workflow:** Confirming a team assignment and generating the job order remain unchanged. Assignment notices, reschedule notices, audit history, and job-order details continue to work.
- **AC-10 — No date-only distribution:** A job without a complete confirmed assignment does not become Distributed merely because its service date arrives. A completed assignment distributes immediately, regardless of service date.

## Decision

Remove the manual Operations action and make persisted Dispatch status reflect assignment delivery: successful confirmation of a complete team marks the web job order Distributed immediately. Keep the mobile status independent and based on the Manila service date: future is Pending; unfinished work on or after its date is Ongoing; completed is Done. Assignment confirmation sends the existing notice immediately. See [rationale.md](rationale.md).

## Feature design

### Automatic transition

- Dispatch owns the `DispatchJobOrder.status` transition to `Distributed`.
- Assignment confirmation remains the event that notifies the driver and helpers and makes the job visible through the team job-order API. It is independent of the job's Pending/Distributed status.
- Reuse the readiness criteria used by post-service today, including active job order, confirmed assignment, assigned driver and helper, and required dispatch details.
- On successful confirmation of a complete assignment, persist the job order status as Distributed in the same reliable workflow and send the existing assignment notice.
- On startup and before relevant Operations/team reads, catch up active job orders whose complete assignment was confirmed but whose status update was missed. This is repeat-safe and does not send duplicate notices.
- Do not delay web distribution for a future service date. The assigned team sees the job and receives its notice immediately.
- Derive mobile Pending/Ongoing from the service date and completion state, using `Asia/Manila`, independently of the web Distributed state. The completion service enforces that future-dated work cannot be submitted early.

### Operations page

- Remove the Distribute Job Order action, its confirmation dialog, and associated request/state from `OperationsJobOrder.tsx`.
- Keep Pending and Distributed filters, counts and status display. Pending means no complete confirmed assignment has been sent to the team; Distributed means that assignment has been sent/received, including for future jobs.

### Team notifications and mobile

- The assigned driver and helpers receive the existing assignment notice immediately when their assignment is confirmed, independent of the job's service date or Pending/Distributed status.
- The mobile app shows future jobs as Pending and unfinished jobs on or after their service date as Ongoing, regardless of the web Distributed status. Completed jobs remain Done.
- The existing assignment notice and team job-order API deliver the assigned job immediately. Mobile refresh continues to update assignment details; local date change updates Pending/Ongoing at Manila midnight.

## API and data impact

Expected Dispatch service changes: automatically persist Distributed when a complete assignment is confirmed, with idempotent catch-up for missed updates. The existing manual distribution endpoint must no longer be required by Operations. Existing read API shapes remain unchanged.

Expected completion-service changes: reject post-service access/submission before the booking's Manila service date, even though the future job is already Distributed to its team.

Expected mobile change: derive Pending/Ongoing from Manila service date and completion, rather than from the web Distributed field. Expected web change: remove the manual distribution control and its submit path; preserve status lists and counts.

No database fields or mobile API shape changes are expected. If implementation requires a schema or route change, document it in the implementation review before building.

## Edge cases

- **Complete assignment for a future service date:** web status becomes Distributed and the team is notified immediately; mobile status remains Pending until the service date.
- **Complete assignment for today or earlier:** web status becomes Distributed immediately; unfinished work appears Ongoing on mobile and is eligible for post-service.
- **Incomplete assignment:** web status remains Pending until the complete team assignment is confirmed. Any assignment notice follows the existing assignment workflow and is independent of the Distributed status.
- **Service date changes:** the web status remains Distributed if the same team still has the booking; send the existing schedule-change notice. Mobile status recalculates from the new Manila date. Completed work is never reopened by a reschedule.
- **Dispatch is unavailable during assignment processing:** catch up eligible assigned jobs when Dispatch restarts and before serving relevant status/readiness reads. Do not duplicate notices.
- **Future job submitted early:** the completion service refuses it by checking service date, regardless of web Distributed state.
- **Cancelled, released, superseded or inactive assignment:** do not distribute or allow post-service.

## Not in this change

- Changing the booking's Assigned/Completed lifecycle or inferring that a trip is underway solely from its clock time.
- Sending push notifications or adding a new distribution notice. Assignment notices already alert the team.
- Changing job-order content, assignment rules, driver/helper eligibility or post-service form fields.
- Changing the meaning of Completed or post-service finalization.

## Affected repositories

| Repository | Area | Expected change |
|---|---|---|
| `welinc-web-bms` | Operations Job Orders | Remove Distribute Job Order button/dialog/action; retain counts and status filters |
| `welinc-backend-bms` | Dispatch service | Persist Distributed on complete assignment confirmation; catch up missed assignment updates |
| `welinc-backend-bms` | Completion service | Enforce service-date gate for post-service while future jobs are already Distributed to the team |
| `welinc-mobile-bms` | Job Orders/Post Service | Derive Pending/Ongoing from service date and completion, independent of web Distributed state |
| `welinc-backend-bms` and `welinc-mobile-bms` | Tests | Cover assignment delivery, date-derived mobile status, post-service date gate, reschedule, retries and cancellation |

## Deploy notes

Deploy backend changes before the web change so assignment confirmation automatically marks eligible job orders Distributed before the manual action is removed. The Dispatch API supplies the mobile Pending/Ongoing status from the service date; no separate mobile code or API shape change is expected. Verify all date comparisons use `Asia/Manila`; no database migration is expected. Catch up eligible existing assignments without changing incomplete or cancelled jobs or duplicating notices.
