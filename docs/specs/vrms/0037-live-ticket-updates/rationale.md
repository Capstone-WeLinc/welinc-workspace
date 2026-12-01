# 0037. Live ticket updates: rationale

## Context

Since spec 0019, every page that shows ticket data refreshes itself by asking the server every 3 seconds while the tab is visible (`useVisiblePoll`). Eight hooks do this: the ticket page, the repair list, the dashboard, the mechanic roster, and the referral, expedite, transfer and delivery queues. With about 20 people at three garages keeping VRMS open most of the day, that is roughly 400 requests a minute, almost all of which return what the page already shows. On staging (two backend replicas on Azure Container Apps, a credit ending Dec 18) that is wasted work, and on a weak connection it is wasted data.

Spec 0031 built a live notification stream (Server Sent Events, a one way push channel from server to browser) with one stream per browser shared across tabs, fanned out across replicas by Postgres LISTEN and NOTIFY (a built in publish and subscribe channel). Its follow up named this exact swap. The stream knows when it is healthy and already falls back to polling when it isn't.

Two further needs were added during design (team decision). People should see what just changed without hunting for it, and a manager coming back after a while should see which tickets moved since they last opened them, on any computer. The suite design file already defines a "landing flash" for rows that just moved, and the web app's effect rules require theme motion tokens and reduced motion handling.

Any solution must keep VRMS's permission rules intact: mechanics see only tickets assigned to them, and costs and documents stay hidden without `ticket.costs.view`. It must also keep the rule that a background refresh never overwrites an open edit form.

## Options considered

### Option 1: Ids only signal from a trigger on `audit_logs`, broadcast to every stream (chosen)

A statement level trigger on `audit_logs` sends the changed ticket ids on the existing channel; every stream forwards them; each page refetches through its existing endpoint.

**Pros**:
- Catches every ticket change, including integration writes from VMMS and BMS, because spec 0021 makes every ticket change write an audit row.
- No new data shapes and no permission logic in the stream: reads still go through the endpoints that already enforce scope and cost hiding.
- Sent only on commit, like the bell's events.

**Cons**:
- Every page refetches on every ticket change in VRMS, relevant or not.
- Logic in a trigger is invisible to Prisma and to someone reading only the services.

### Option 2: Publish from application code at each write

Each of the 15 service files that write audit rows calls `publish()` with the ticket id.

**Pros**:
- Everything stays in TypeScript, easy to read and unit test.

**Cons**:
- Fifteen places to keep in step, and the next feature that forgets one gets a silent stale page, the kind of bug nobody notices until a demo.

### Option 3: Send the changed data itself (deltas)

The stream carries the new ticket fields and pages patch their state.

**Pros**:
- No refetch round trip; the fastest possible update.

**Cons**:
- A second, parallel data shape for every page, and the permission and cost rules would have to be repeated per recipient inside the stream. That is the approach of a full sync engine (Linear's), far beyond what a 20 user system needs.

### Option 4: Route each signal only to the people who can see that ticket

The server works out the audience (Chiefs and Admins, plus the assigned mechanics) before sending.

**Pros**:
- Fewer wasted refetches, and ids never reach people who can't open the ticket.

**Cons**:
- The audience must include people who could see the ticket before the change as well as after (an unassigned mechanic's list must drop the ticket), which means reading assignments around every write. That cannot live in a trigger, so it brings back Option 2's fifteen call sites.

## Rationale

The forces are a small user base, a hard deadline, a permission model that already lives in the endpoints, and an audit log that spec 0021 made complete. Option 1 uses all of them: the audit log is the one place every change already passes through, so the trigger is the least code with the fewest ways to miss something, and refetching through existing endpoints means the permission rules are never duplicated. Mature tools that are not built around a sync engine (GitHub, Jira) do the same thing: they tell the page "this changed" and let it reload.

The cost of Option 1, refetches on unrelated changes, is negligible at WeLinc's volume (tens of changes an hour against hundreds of polling requests a minute today). The debounce on lists (500 ms quiet, at most once every 1.5 s) keeps a burst of changes to one request per page while still meeting the 2 second target. The 100 id cap guards against the one real failure mode of `pg_notify`, a payload over 8000 bytes, which would otherwise fail the writing transaction.

For the highlight, the suite's landing flash already exists, so the only addition is a hold time token. Own changes are suppressed for 3 seconds because the signal for a person's own save can arrive before or after their save's response, and a flash on your own edit would read as someone else's. The 10 row cap stops a bulk change from turning the list into a light show, keeping the calm management screen VRMS aims for.

For "changed since you last looked", the store is per person per ticket on the server (team decision), so it follows the person between the office laptop and home. Measuring "changed" from audit rows (not the ticket's `updated_at`) means a step tick or a new photo counts, own actions are excluded, and hidden events don't produce a dot with nothing behind it. Tickets never opened show no dot: for a Chief who sees every ticket, a dot on everything new would be noise, and the bell already announces new work to the people it concerns. `upTo` is the newest entry the page actually loaded, not the server's clock, so an event committed between the load and the save can't be marked seen without being shown. Retention keeps the table small: closed tickets rarely change after 30 days, and a person who hasn't looked in 180 days has left or changed role.

The phone app stays out: React Native has no built in EventSource, a held connection costs battery, and push plus pull to refresh (spec 0035) already covers mechanics.
