# 0048. Rationale: Automatic job order distribution

Decision record for [index.md](index.md). The index is the build contract.

## Context

Operations currently changes a job order from Pending to Distributed with a button after confirming a team assignment. Assignment confirmation already sends a notice and makes the job visible to its assigned driver/helpers. In web, Distributed means the team received the job order. In mobile, however, Pending/Ongoing describes whether the service date has arrived, and post-service must not open for a future job. Treating the web's Distributed state as the mobile Ongoing state makes future assigned jobs appear Ongoing too early.

## Decision 1: what triggers distribution

### Option 1: keep the manual Operations button

**Pros:** Operations controls exactly when a job is marked sent.

**Cons:** A missed click leaves a scheduled-today job Pending and blocks the driver's post-service flow. It is the extra step the user wants removed.

**Rejected.**

### Option 2: distribute as soon as a complete assignment is confirmed (chosen)

**Pros:** The web status accurately records that the assigned team received the job. It aligns with the existing assignment notice and team visibility, and removes the missed manual click for both today's and future jobs.

**Cons:** Mobile cannot continue deriving Ongoing from the web Distributed state; it needs its own service-date rule, and the completion service must enforce the same date gate.

**Chosen**, with independent mobile status and backend post-service date eligibility.

### Option 3: wait until the Manila service date to mark Distributed

**Pros:** It would keep a single status value for web and mobile.

**Cons:** It gives the web status the wrong meaning: a confirmed team has already received the job and notice, but web would still say Pending until the service date.

**Rejected.**

## Decision 2: keep web delivery status separate from mobile trip status

### Option 1: use Distributed as Ongoing everywhere

**Pros:** One status value across services and clients.

**Cons:** Future jobs become Ongoing as soon as assigned, before their service date, and can become available for post-service too early.

**Rejected.**

### Option 2: derive mobile status from service date (chosen)

**Pros:** Distributed keeps its web meaning (team has received the job); mobile Pending/Ongoing follows the service date; the completion service independently enforces the same date gate.

**Cons:** The same job has different status labels in web and mobile because the labels answer different questions.

## Decision 3: assignment notices remain the team notification

There are two distinct consequences of confirming an assignment. The existing `crew.assigned` notice immediately tells the driver/helpers they are assigned; the web status becomes Distributed to record that the team received its job. Neither event means the trip has started. The mobile app therefore shows Pending until the Manila service date and Ongoing on or after it. Automatic web status changes must not create a second notice.

Customer tracking must not infer Pick-up in Progress or In Transit from Distributed, because that status records team receipt rather than trip movement. Until the system records an actual movement update, tracking stays at Team Assigned; completion still advances it to Delivered.

## Decision 4: future jobs remain Pending until their date

The team can see upcoming assigned jobs before their service date. Pending in mobile means the service date is in the future; an unfinished job on or after its service date is Ongoing; a completed booking is Done. A job that remains incomplete after its date stays Ongoing so the driver can still submit post-service. The completion service applies the same Manila-date check and rejects early submissions, even though the web job is already Distributed.

## Reschedule and recovery

A reschedule keeps the web status Distributed if the assignment remains confirmed with the same team; the existing schedule-change notice communicates the new date. If dispatch releases the assignment pending a new team, the job is not Distributed until the new complete assignment is confirmed. Mobile status follows the new service date. Completed work is never reopened by a reschedule.

Dispatch may miss an assignment event while unavailable. Assignment confirmation persists the assignment and Distributed status together. Dispatch also reconciles eligible existing Pending rows before Operations list/count reads and post-service readiness checks, making catch-up safe without a separate manual retry action. No midnight status scheduler is needed; mobile receives its date-based label when it loads or refreshes the job.
