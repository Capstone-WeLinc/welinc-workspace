# 0033. Admin status override: rationale

## Context

VRMS moves tickets only through the transition table (spec 0014): each move has its own trigger, right and checks. That keeps everyday work honest, but it has no way back from a mistake. Spec 0014 AC-4 says no move leaves Closed or Cancelled, and leaves reopening to feature 33. Today a ticket closed by accident, cancelled by accident, or stuck in the wrong status can only be fixed in the database. A panel trying the app at the defense could walk straight into that.

Jira WL-108 (VRMS-45, team decided) sets the rules: an Admin sets any valid status, including an earlier one, with a required reason. The override is marked as one in the audit log and history, the assigned mechanic is told, backward moves follow the WL-200 checklist rule, and only roles given the right in the permission matrix (WL-109) may do it. Spec 0021 reserved `STATUS_OVERRIDE` in the audit catalog and asked this feature to decide on purpose whether the status history readers (send back detection, `statusChangedAt`, analytics) count it.

Three forces shape the design:
- **Moves have side effects outside VRMS.** Every move tells VMMS and BMS, declines waiting expedites when a ticket finishes, and keeps the work start time. VMMS refuses any event after it has heard a repair finished ("The VRMS repair is already closed", and event versions can't skip), so a reopen jams that ticket's deliveries unless VMMS changes.
- **Some statuses carry meaning in other fields.** Open and Assigned are defined by whether mechanics are assigned. Outsourced needs a shop, and On hold needs a hold record (feature 31). A status with nothing behind it breaks the dashboards, the Team section and VMMS's shop field.
- **Verification is a selling point.** A Chief's check is recorded and shown on the ticket and in reports (WL-212). A skipped check that looks like a real one would undo that.

## Options considered

### Option 1: An editor for the transition table

Let Admins edit statuses and moves themselves, like Jira's workflow editor, so a "reopen" move is just one more line in the table.

**Pros**:
- Covers every future "we need a new move" without code.
- Shows off flexibility.

**Cons**:
- Every status means something to code: VMMS's truck status, the Chief's queue, due dates, analytics. An invented status or move breaks them.
- Weeks of work against a deadline of days, with a real risk of breaking the demo.
- Real repair shop systems (Shopmonkey, Tekmetric, Fleetio) keep fixed statuses for this reason.

### Option 2: One override route on top of `applyStatusMove`, reopening the same ticket

A single route builds a one off move and runs it through the existing move function, with an option that writes `STATUS_OVERRIDE`, skips the move checks, records no verifier and sends override notices. The same ticket reopens, and VMMS adds an additive "reopen" reading of route 2.

**Pros**:
- One code path for every move effect, so the override can't drift from normal moves.
- Same ticket, same history, as ServiceNow and Jira reopen records.
- No migration.

**Cons**:
- Depends on VMMS changing their receiver for reopen to sync. Until then, deliveries fail visibly.
- `applyStatusMove` grows an option that changes several of its steps.

### Option 3: Reopen as a new linked ticket

Closed and Cancelled stay final. "Reopen" opens a new ticket "Reopened from REP-…" with the same truck and issues, as some field service tools do and as VRMS already does when VMMS declines a retirement.

**Pros**:
- Works with VMMS's contract today (an `OPENED` for the new ticket).
- Closed records stay final, like an invoice.

**Cons**:
- Splits one repair's history, files and checklist across two numbers.
- Doesn't match WL-108 ("set a ticket to any valid status, including an earlier one").
- More to build: copying issues and files, plus a link between tickets.

### Option 4: Override only between open statuses

No reopen at all. The override fixes a stuck ticket but never leaves Closed or Cancelled.

**Pros**:
- No VMMS change, nothing to sync.
- Smallest build.

**Cons**:
- Leaves the main case ("closed by mistake") unfixable, which is the hole that motivated the feature.

## Rationale

Option 2 fixes the actual gap (a finished ticket that should not be) on the record people already use. It follows WL-108 to the letter, and it reuses the one function that already knows every effect a move has, so VMMS, BMS, expedites and the lock stay correct without a second copy of that logic. The VMMS dependency is real, but small and additive: one rule on their receiver, the same shape of event they already take. Until then, the failure is visible and recoverable through the Deliveries page's Retry, rather than silent. Option 3 avoids the dependency but breaks the ticket's history into two and costs more to build. Option 4 avoids it by not solving the problem. Option 1 solves a problem nobody has, at a cost the deadline can't take, and the planned workflow rule switches give the flexibility that matters more cheaply.

The smaller calls, made with you in the design round:

- **Targets and checks.** Six core statuses; the photo, resolution and costs checks are skipped. A fix that still has to pass the checks that blocked it isn't a fix. On hold, Outsourced and Pending approval stay with their own features, because each needs data (a hold record, a shop) that an override can't invent.
- **Open and Assigned follow the mechanic list.** Fleetio and Jira both treat "unassigned" as a fact about the assignee field, not a status anyone can set. The dashboards and the Team section count on that.
- **No verifier on an override close.** Audit minded tools never record a sign off that didn't happen. The flag comes from a null verifier on a closed ticket, which a normal close never leaves, so no new column is needed.
- **Notices.** The mechanics always get one, as WL-108 asks. The Chiefs get one when their queue or their check is affected (into or out of For verification, or a close), the way ServiceNow notifies whoever's work is touched. No normal move notice, so nobody gets a "verified" message that isn't true. Each notification type has a fixed audience, so this takes two types.
- **A separate key.** `ticket.status.override` instead of reusing `ticket.administer`, so a custom role can cancel without overriding, as Jira and ServiceNow keep "transition anything" apart (WL-109: every action in the matrix).
- **Never a send back.** The override reason is an Admin's correction, not a Chief's feedback. Counting it as a send back would put the wrong words in front of the mechanic. Ending a send back on override closes a real trap: without it, a stale banner could come back after an override returned the ticket to In progress.
- **The ⋮ menu.** It's where the other rare Admin action (Cancel ticket) lives, and a rare correction shouldn't be one click away on the status pill (GitHub, Linear and Fleetio keep these in an overflow menu).
- **Reason 5 to 500.** The same limits as referral reject. ServiceNow and Jira require a comment on forced transitions, and a minimum keeps "x" out of the audit log.
- **The due date stays, and the dialog warns.** No date changes behind the Admin's back. The date is editable on the same page.
- **The note lasts until the next move.** It explains the status it sits next to and nothing more. The audit log keeps it for good.
- **Cancel fields clear on reopen.** As spec 0014 already said for leaving Cancelled. The audit log keeps the original cancel.

Decided at write time:
- **Stale dialog check.** `expectedStatus` on the request, refused with 409 `STATUS_CHANGED`. A dialog that opened before a mechanic pressed Start work must not silently undo it. The runner up was the ticket's `updatedAt`, which also trips on unrelated edits such as a cost change.
- **Response.** The full ticket detail, so the web needs no second request. The runner up was 204 plus a refetch.
- **`resolvedAt` cleared on any move back before For verification**, not only to In progress, because a ticket back at Open or Assigned is no more "resolved" than one In progress. The ticks, notes and hours stay, as the WL-200 rule asks.

Added 2026-12-01 (AC-12, the reopen guard), decided with you:
- **Why a guard at all.** Spec 0016's one open ticket per truck rule was only enforced on create. A reopen is the other way a ticket becomes open, so without the guard an override could leave a truck with two open repairs, which breaks the "Add the new issues there" flow, VMMS's single Under Repair record and every per truck count. The override skips move checks, not data invariants.
- **Under the truck's row lock, truck first.** Create already serializes on the `vehicles` row. Taking the same lock in the same order (truck, then ticket through `applyStatusMove`'s update) makes a create and a reopen wait for each other instead of both passing, and keeps the lock order the same everywhere, so no deadlock. The runner up, a partial unique index on open tickets per truck, would be the strongest guard but needs a migration and turns the refusal into a Prisma `P2002` the route must translate; the lock already exists and the spec promised no migration.
- **Reuse `OPEN_TICKET_EXISTS`.** An error code names the condition, not the route (Stripe, GitHub and Google's API guides all do this). It is the same condition as create, with the same `ticket` body, so the web's existing helper renders it and the API docs list it once. Only the message differs, because the fix differs ("close or cancel it first", not "add the issues there"). The runner up was a new `TRUCK_HAS_OPEN_TICKET`: two codes for one rule.
- **Refuse a truck that left the fleet** with 409 `TRUCK_INACTIVE`. An open repair on a truck hidden from every picker would be stuck, and VMMS would be told a retired truck is Under Repair. 409, not create's 400, because the request is valid and only the truck's current state blocks it. The runner up was allowing it, since the override exists to fix mistakes; but the fix there is to restore the truck first.
- **Warn in the dialog, not only on Confirm.** The Admin learns before typing a reason. The cost is one indexed lookup (`vehicleId` index, a few dozen tickets per truck at most), run only for Closed or Cancelled tickets read by someone holding the key, so mechanics, Chiefs and open tickets never pay it. The server check stays the real guard, because the other ticket can open between page load and Confirm. The runner up was showing only the server's refusal: no new field, but a wasted reason.
