# 0047. Rationale

## Context

Spec 0002 built the dashboard in the browser: it fetches `/vrms/repairs` (up to 10,000 rows for an Admin), history, roster, released tickets, referrals, expedites, transfers and outside shops, then works out "attention" client side. Spec 0022 added a Chief view on top. With garages (spec 0046) every one of those lists needs the garage lock, the layout is picked by role guesses (`DashboardPage.tsx`), and counts drift because each list is fetched at a different moment. The three boards locked on 2026-12-09 (Admin garages, Chief F2 garage pulse, Mechanic my work) need data the client lists don't carry: free mechanics, the running clock, week hours, guide usage, Need you reasons and their ages.

## Options considered

### Option 1: Keep the client assembly (0002)
Add the new lists and do the work in the browser. **Pros**: no new endpoint. **Cons**: more fetches, the lock repeated per list, counts that disagree, role guessing stays.

### Option 2: One endpoint per section
**Pros**: each card loads and fails alone, like Grafana panels. **Cons**: more routes and guards, counts from different moments; nothing here is slow enough to need it.

### Option 3: One endpoint, sections by key (chosen)
**Pros**: one garage check, one moment for every number, layout from permissions, a failed section still fails alone. **Cons**: the backend carries presentation rules.

## Rationale

The data is small (hundreds of open tickets, tens of mechanics), so one call is cheap, and one `generatedAt` keeps the bars, the late link and Need you in step, which mattered most on the boards. Sections by key follow the project's rule (never a role code) and pair with suite spec 0024, so built in roles get exactly the locked boards and custom roles get a sensible subset. Per section failure keeps the Grafana benefit without its fetch cost.

Decisions from the 2026-12-09 and 2026-12-10 rounds: Need you one row per truck with the worst reason, oldest first, scrolling in its card; ages in hours under 48, then red days; chart finished = signed off; free = no open assignment; late stays a count on the Chief bar; Team = home roster plus borrowed; week hours include the running clock; guides up to 5 by applied count; late = open, past due, not Pending approval, plus a shop past its return date; costs row only when it would block the close; VMMS rows by source and first finding at the truck's home garage; Pending approval off the bars as a Need you row; sign offs at 24 h for `garages.all` holders with the oldest wait on hover; the phone link a setting defaulting to the latest release link; an empty dashboard as a calm card with links; a bad garage pick answers 403 and the web falls back.

## References

**Project sources**: specs 0002, 0022, 0029 (integrations), 0037 (live updates), 0038 (outside shops), 0039 (time log), 0044 (knowledge base), 0046 (garages); suite spec 0024 (role ceilings); boards `design/dashboard/Dashboard-R3-*.html` (worktrees folder).

**Industry checks this session**: Fleetio fixes its Owner and Administrator roles; Samsara's built in roles are edited only through a duplicate; neither documents what a fully restricted user sees on the home page. Other product comparisons in the rounds were marked as not checked.
