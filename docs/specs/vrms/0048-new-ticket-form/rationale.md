# 0048 rationale: New ticket form

## Context

The New ticket page (spec 0005) is a single long form. It shows no due date before saving, nothing about the truck's trips or open ticket until the server refuses, and mechanics only as a busy flag. Eight board rounds (2026-12-08 to 2026-12-10) settled a three step form whose side panels answer the questions a garage lead asks before creating a ticket: is this truck already in repair, when does it leave for BMS, how long is the work, and who has room.

Most data exists already: the due rule (0030), the manual due date (`dueAtSource MANUAL`), assignments, running clocks, category fix hours, guide typical hours, the BMS schedule read per truck, and the recurring issue rule (0036). What is missing is a read shape for the form, two permission gaps in create, and a way to show the due date live without a round trip on every keystroke.

Constraints: the final defense is close, the Azure credit ends Dec 18, the fleet is small (three garages, tens of trucks), BMS answers one truck per call, and per mechanic schedules do not exist (decided: use the garage shift end only).

## Options considered

### Option 1: Enrich the existing routes

Add fields to `config/vehicles`, `mechanics/available`, `mechanics/workload` and the summary.

**Pros**: no new routes.
**Cons**: those routes serve Settings and User management under other permissions (`config.read`, `team.manage`); widening them leaks workload to readers who should not see it and couples three pages to one form.

### Option 2: A thin form context API, one call per step (chosen)

New read routes under `/repairs/new/*` shaped for the form, the summary extended, create extended.

**Pros**: each route carries the form's permission (`ticket.create`, `ticket.assign`); trips load apart from the list so BMS never blocks it; one place to scope by garage (0046).
**Cons**: four more routes to keep; some query overlap with the workload route.

### Option 3: Server side due preview

Ask the server for the due date on every change.

**Pros**: one implementation of the rule.
**Cons**: a request per keystroke or debounce lag on the most watched number on the page; the rule is small and pure, so a mirrored function with shared vectors is cheaper and instant.

## Rationale

Option 2 keeps permissions honest (the workload of other mechanics is visible only with `ticket.assign`) and matches the backend for frontend pattern the dashboard already uses (0047, one call shaped for the screen). The due math is mirrored rather than fetched because 0030's rule is a pure function of now, settings and issue hours; shared test vectors make drift a failing test instead of a silent bug.

The custom due date reuses `MANUAL` rather than adding a column: it already drives the SLA, alerts and the ticket's due date edit. The 90 day cap is removed because the decision was "any future date", and create and a later edit must allow the same range.

Straight hours (not split across mechanics) were chosen because issues do not split cleanly and an overestimate is the safe side for a trip deadline. Drafts stay in the browser because tickets are written at one desk in one sitting. Trip destination is not shown because BMS's schedule items carry no destination.

Industry: Shopmonkey and Tekmetric show technician workload and estimated labor hours when assigning; Fleetio lets a work order carry a manual due date (as of my knowledge). Ours follows them, scaled to one garage's roster.
