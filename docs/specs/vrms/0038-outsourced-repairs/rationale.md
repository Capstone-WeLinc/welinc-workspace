# 0038. Outsourced repairs: rationale

## Context

WeLinc's three garages fix most trucks in house, but some work (special equipment, body and paint, warranty, or no free mechanic) goes to outside shops. Jira epic WL-E4 asks for a shop directory, a transfer with a printable job order, a close with the shop's receipt, and a management approval. VRMS's status table (spec 0014) already defines the moves for this (M9 to M13) but leaves them switched off, and spec 0029 made VMMS the owner of the outside shop list, read by VRMS through route 8 (`id` and `name`, active only).

Outsourcing touches many parts already built: the mechanic workload (spec 0010 and 0022), the due date writer that feeds BMS and the due alerts (spec 0029 child 0003, spec 0030, spec 0031), the file store with its receipt kind (spec 0017), costs and their visibility (spec 0011, 0015), the audit timeline (spec 0021, 0036), the status override (spec 0033) and the recurring issue check (spec 0029 child 0005). VMMS also hears every status move with the shop name.

Forces: shops never get accounts; Admins and Chief Mechanics handle the paperwork (spec 0015's defaults), but Chiefs don't see costs; management wants control of outside spend without slowing small jobs; reports must be able to show the in house vs outsourced ratio; the deadline (mock defense Dec 5, final by Dec 20) rewards reusing what exists.

## Options considered

### Option 1: A shop job table driving the existing moves (chosen)

One `outsourced_jobs` row per trip to a shop, holding reason, dates, money, approval and outcome; the ticket keeps its status machine and the current shop for VMMS.

**Pros**:
- A ticket can go out more than once (returned, brought back, sent elsewhere) without losing earlier rounds.
- Per shop performance and the in house vs outsourced ratio are simple queries.
- Approval, receipts and the job order attach to one clear record.

**Cons**:
- A new table and state machine alongside the ticket's own, which must stay consistent (cancel and override endings).

### Option 2: Fields on the ticket

Add the shop job's fields straight to `repair_tickets`.

**Pros**:
- No join, no second state.

**Cons**:
- Only one round per ticket: a return or a second shop overwrites history, and per shop numbers become unreliable.

### Option 3: A VRMS shop directory of its own

VRMS keeps its own shop table with contacts and specialties, as spec 0010 first planned.

**Pros**:
- Full control over shop details for the job order.

**Cons**:
- Two owners of shop facts (VMMS already has the list and refuses events for shops it doesn't know), against the 2026-11-20 decision.

### Option 4: Approve the quote before sending

Management approves the authorized amount before the truck leaves, instead of the final cost after.

**Pros**:
- Spend is controlled before it happens.

**Cons**:
- Needs a new status before `OUTSOURCED` and slows every send; WL-403 asks for sign off on the receipt, and the "authorized up to" amount on the job order already limits the shop.

## Rationale

Option 1 is what fleet and shop software does (a sublet or purchase order per vendor job) and it fits the facts here: trucks really do go back to shops, and the reports the capstone needs (ratio, per shop speed and spend) need one row per job. VMMS stays the single owner of shop facts; VRMS adds only what it uniquely knows.

The approval rule (a cost threshold or a percentage over the authorized amount, both settings) puts management attention where money is at risk, and the authorized amount printed on the job order gives the shop a clear limit, which is the industry's not to exceed pattern. No self approval mirrors no self verification (spec 0014).

Releasing mechanics and making the shop's return date the due date reuse `setDueAt`, so BMS and the due alerts work unchanged, with the sender taking the alerts. A separate key for the job's own money (`ticket.outsource.costs`, never in house costs) resolves a real conflict: spec 0015 gives Chiefs the paperwork but not costs, and the paperwork is about money. Keeping it separate from sending lets a fleet choose Admin only closing (the client's current preference) by turning one key off, while the default (Admin and Chief on) matches how most fleets work. A server built PDF stored on the ticket keeps the archive identical to what the shop holds, and `pdf-lib` is already a dependency, so no headless browser runs on Azure.
