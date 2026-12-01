# 0036. Repair history timeline: rationale

## Context

WL-205 asks for a clickable timeline per ticket, built from the audit trail, with expandable entries, files and filters, and with mechanics seeing their own tickets' history. Spec 0021 made the audit log complete and categorised, and spec 0024 put an Activity card on the ticket page. That card is gated by `audit.view`, which only Admins hold, so Chief Mechanics and mechanics, the people who do the work, see no history at all.

There is also no view of a truck's repairs over time. Settings, Vehicles has a dialog of availability changes only (spec 0020), and the AI diagnosis quietly reads the truck's last five tickets (spec 0013), but no person can see them together. In fleet maintenance the vehicle's history is the first thing a technician or manager checks: a repeat failure points at a bad fix or a deeper fault.

Integration slice 2 (spec 0029 child 0005, not merged yet) already marks a closed ticket as a recurring issue when a truck reaches a count of closed tickets in one issue category within a window, both counts being settings, and alerts VMMS. Any history view should show that mark, not invent a second rule.

Constraints: mechanics must never see costs or documents without `ticket.costs.view`; a mechanic reads only tickets assigned to them (spec 0011); the ticket page is due for a redesign, so the UI must be easy to move; the mock defense is Dec 5.

## Options considered

### Option 1: Ticket timeline for everyone who can open the ticket, plus a truck history (chosen)

Two views on one backend: the ticket's audit timeline, scoped by ticket read access, and a truck history of tickets plus availability changes, with a reduced shape for mechanics.

**Pros**:
- Covers WL-205 and the per vehicle history that fleet tools (Fleetio's Service History, Samsara's maintenance history) and shop tools (Shopmonkey, Tekmetric vehicle profiles) all have.
- Reuses the existing renderer, read rule, cost hiding and recurring rule.

**Cons**:
- Two views to build and test, and a merged cursor across two tables.

### Option 2: Ticket timeline only, as WL-205 words it

Open the Activity card to all who can read the ticket, add filters and expansion, nothing per truck.

**Pros**:
- Smallest change; no new route beyond the timeline.

**Cons**:
- The most useful history for diagnosis, the truck's past repairs, stays invisible to people, even though the AI already uses it.

### Option 3: A new permission key for the timeline

Add `ticket.timeline.view` to the VRMS catalog in welinc-auth so Admins choose who sees history.

**Pros**:
- Finer control per role.

**Cons**:
- A shared repo change (catalog, migration, matrix) for a control nobody has asked for; anyone who can open a ticket can already see its current state, and history is that same ticket over time.

### Option 4: Full truck history for mechanics

Let mechanics see the whole truck history like Chiefs do (mechanic names and availability changes included; costs still follow `ticket.costs.view`).

**Pros**:
- Simplest rule.

**Cons**:
- Goes beyond the "own tickets" principle in WL-205 and shows who worked on what to people who don't manage the team.

## Rationale

The design follows what the people at WeLinc need on the floor. A mechanic diagnosing a brake fault benefits most from "brakes were done 3 weeks ago and the fix was X", which is why the mechanic gets summaries of the truck's past repairs (issues, categories, what fixed it, outcome) while assigned to it, but no names, costs or other people's full timelines. That keeps the spirit of WL-205's "own tickets" rule while giving the clue that matters. The team chose this over the Jira wording, so WL-205 changes on the PM list.

No new permission key: reading a ticket's history is part of reading the ticket, and the existing read rule plus `hiddenAuditEvents` already express exactly who may see what. Avoiding a welinc-auth change also keeps the shared repos still before the defense.

The recurring issue mark is reused, not redefined. Integration's rule (a count of closed tickets in one category within a window, both settings) is the one VMMS already hears about; a second rule with different numbers would show two different answers to the same question. The new ticket hint runs the same `repeatCategories()` function over the truck's closed tickets so the form, the ticket and VMMS always agree.

Collapsed entries with expansion on demand keep a long timeline scannable, the calm management screen VRMS aims for. Category chips are the filter that fits a single ticket's tens of events; person and date filters belong to the Audit logs page with its thousands. The "New since you last looked" divider reads spec 0037's per person store, so the two specs share one notion of "seen".

The UI pieces are separate components (timeline body, truck history dialog, plate link, hint) because the ticket page will be redesigned once this works; they can be moved into whichever layout the team picks without changing their behaviour.
