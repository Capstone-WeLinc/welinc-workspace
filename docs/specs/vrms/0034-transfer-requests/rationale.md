# 0034. Transfer requests: rationale

## Context

Today only a Chief Mechanic or an Admin can change who works a ticket, through the mechanics edit on the ticket page (`ticket.assign`, spec 0019). A mechanic who can't finish a job (leave, missing skills or tools, too much work, health) has no way to say so inside VRMS; they tell a chief in person and nothing is recorded. Jira WL-204 asks for a request with a reason that is approved with a new mechanic or rejected with a reason, one waiting request per ticket, and everyone involved told.

Forces: tickets can have several mechanics (`ticket_assignments`), chiefs are assignable too, VRMS has no link between a mechanic and a garage yet (feature 59), every status move goes through `applyStatusMove`, every change writes audit rows (spec 0021, which already reserved four `TRANSFER_*` types) and notifications inside its own transaction (spec 0031). Spec 0010 designed a `TransferRequest` table with one waiting request per mechanic per ticket, which disagrees with Jira's one per ticket. The mock defense is Dec 5, so a change in a shared repo (welinc-auth) is costly now.

## Options considered

### Option 1: No request, mechanics reassign themselves

Let a mechanic remove themselves and pick a replacement through the mechanics edit. This is what most fleet tools allow their service writers (Fleetio, Shopmonkey, as of my knowledge).

**Pros**: no new table, no new screens.
**Cons**: chiefs lose control of assignment; no approval, so it doesn't meet WL-204; a mechanic would need `ticket.assign`, which also lets them edit everyone's tickets.

### Option 2: A request table beside the assignment, decided by `ticket.assign` holders (chosen)

A `transfer_requests` row with its own small state machine; approval swaps the mechanics with the same rules as the mechanics edit. Ask with `ticket.work`, decide with `ticket.assign`.

**Pros**: meets WL-204; reuses existing keys, so no welinc-auth change; reuses the assignment rules and the audit and notification plumbing; reasons are reportable.
**Cons**: one more table and raw SQL index; every chief sees every garage's requests until feature 59.

### Option 3: Option 2 with new permission keys (`ticket.transfer.request`, `ticket.transfer.decide`)

**Pros**: a suite admin could grant deciding without assigning.
**Cons**: a cross repo change to welinc-auth's catalog right before the mock, for a split nobody asked for; deciding a transfer is assigning.

## Rationale

Option 2 meets WL-204 with the fewest new moving parts: the decision is an assignment change, so it belongs to the people who already assign, and reusing `ticket.assign` and `ticket.work` keeps welinc-auth untouched. Option 1 fails the approval requirement, and Option 3 adds a shared repo change with no user asking for the split.

One waiting request per ticket (Jira) wins over spec 0010's per mechanic rule: it gives the approver one clear item and multi mechanic tickets where two people both want off are rare. The ticket keeps its status and work while a request waits, because freezing it would stall the truck, the opposite of what dispatch wants. Requests close by themselves when the ticket or the requester moves on, so none stay stuck. The approval writes one `TRANSFER_APPROVED` row carrying the mechanics before and after instead of two extra assignment rows, so the history reads as one event.

Samuel accepted all eleven recommendations on 2026-12-01 (via the team lead): approvers, askers, one per ticket, allowed statuses, status kept, withdraw plus automatic close, what approval does, the reason list, the three notification types, the audit types, and the dashboard section.

Industry check: fleet maintenance tools (Fleetio, Samsara, Shopmonkey) have no formal handoff request as of my knowledge; a service writer simply reassigns. Service desk tools (ServiceNow, Jira Service Management) use a reassignment with a reason and an approver. VRMS sits between: mechanics don't assign themselves, so the request with an approver fits.
