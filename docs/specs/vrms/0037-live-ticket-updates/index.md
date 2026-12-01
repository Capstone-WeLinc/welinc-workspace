# 0037. Live ticket updates on the notification stream

**Date**: 2026-12-01
**Status**: In Progress

## Summary

Pages that show tickets stop asking the server every 3 seconds. Instead, the notification stream from spec 0031 sends a tiny "these tickets changed" signal (ids only), and each open page reloads its data through the calls it already makes, so every permission check stays where it is. Whatever changed gets a soft highlight that fades after a few seconds. When you come back later, the ticket list shows a small dot on tickets that changed since you last opened them, remembered on the server per person, so it works on any computer. When the stream is down, pages go back to the 3 second check.

## Requirements

**User stories**:
- As anyone with a ticket page or list open, I want changes made by other people to show within 2 seconds without reloading, so that I never act on stale information.
- As that same person, I want to see at a glance what just changed, so that I don't have to compare the page with my memory.
- As a Chief Mechanic or Admin coming back to the list, I want to see which tickets I've opened before have changed since, so that I know where to look first.
- As the team running staging, we want far fewer requests than today's 3 second polls, so that the backend has room for real work.

**Acceptance criteria**:

*The signal*
- **AC-1**: Every insert into `audit_logs` that names a ticket sends one `pg_notify` on the existing channel `vrms_notifications` with `{ "k": "ticket", "t": [<ticket ids>] }`, each id once per statement. It is sent by a statement level Postgres trigger, so it goes out only when the transaction commits, and a rolled back change sends nothing. Rows with no ticket (a referral rejection) send nothing.
- **AC-2**: A statement that touches more than 100 tickets sends `{ "k": "ticket", "all": true }` instead, so no payload ever reaches Postgres's 8000 byte limit and no transaction can fail because of the signal.
- **AC-3**: Every place that creates or changes a row of the three queues publishes `{ "k": "queue", "q": "referrals" | "expedite" | "deliveries" }` with the existing `publish()` helper, inside its transaction when it has one and right after the write when it doesn't. The call sites today: `integrations/referrals/referral-intake.service.ts` and `vrms/referral-decisions.service.ts` (referrals); `integrations/bms/expedite-intake.service.ts`, `integrations/bms/expedite-answers.ts` and `vrms/expedite-decisions.service.ts` (expedite); `integrations/deliveries/enqueue-delivery.ts`, `deliveries.service.ts` and `delivery-store.ts` (deliveries; the worker's status changes run outside a ticket transaction, so they publish after their own write). A unit test lists these files so a new writer can't skip the signal unnoticed.
- **AC-4**: The backend's bus hands `ticket` and `queue` messages to every open stream on every replica. The stream sends them as SSE events `ticket` with data `{ "ids": [...] }` or `{ "all": true }`, and `queue` with data `{ "q": "..." }`. They carry ids only, never ticket data, and create no bell item.

*Pages going live*
- **AC-5**: One hook, `useLiveRefresh`, replaces `useVisiblePoll` in all eight hooks that use it today (ticket detail, repair list, dashboard data, mechanic roster, referrals, expedite requests, transfer requests, deliveries). Each hook says what it listens to: the ticket page listens to its own ticket id, every other ticket backed hook to any ticket signal, and the three queue hooks to their `queue` name as well.
- **AC-6**: While the stream is live (the relay's `live` flag from spec 0031 is true), a page makes no 3 second requests. On a matching signal the ticket page refetches within 250 ms (signals inside that window merge into one request). Lists, the dashboard and the queues refetch at once on the first signal, then at most once every 1.5 s, with one trailing refetch for any signals that came in between. A change made in one browser shows in another within 2 s. Each live page also keeps a quiet 60 second safety refresh while visible, for changes that write no audit row (a ticket turning overdue as time passes, roster changes from the directory sync).
- **AC-7**: A signal that reaches a hidden tab only marks its pages stale; they refetch once when the tab becomes visible again.
- **AC-8**: When the relay reports the stream down (spec 0031's 3 failures in a row), every live page goes back to today's 3 second poll with today's backoff. When the stream is live again, or the server sends `resync`, every live page refetches once and its timer stops.
- **AC-9**: The sidebar counts (spec 0027 AC-7) also refresh on any `ticket` or `queue` signal (at once on the first, then at most once every 2 s with one trailing refresh), and keep their 60 second timer.
- **AC-10**: A background refetch never touches an open edit dialog's form, which keeps the `lastUpdatedAt` it opened with (the spec 0019 rule holds).

*Change highlight*
- **AC-11**: When a background refetch (from a signal or the fallback poll) changes something already on screen, that thing gets the landing flash from the suite `design.md` (a `highlight` background at 20%): held for `--duration-land-hold` (a new 2000 ms token), then fading to none over `--duration-land` with `ease-exit`. What flashes: a list or queue row whose shown values differ from the previous load, or a row that is new in it; a ticket page value that changed (status, priority, due date, assignees, a details field, an issue, a checklist step, a cost line, a file); a dashboard tile whose number changed; a new timeline entry (spec 0036). Rows that leave a list simply go. There is no banner and nothing to click.
- **AC-12**: Nothing flashes on a first load, after paging, sorting or a filter change, or for 3 s after the person's own successful write to that ticket (their own change must not look like someone else's). Own writes are noted by one axios response interceptor on every successful non GET request: the ticket id comes from a `/vrms/repairs/:id/...` path (attachments included), else from the response body's `repairTicketId` (transfer approve, reject and withdraw); a write with neither suppresses all flashes for those 3 s. When more than 10 rows of one list change in one refetch, none of them flash (that is a reload, not an update).
- **AC-13**: With reduced motion on, the tint shows with no fade and disappears at once when the hold ends. The flash is decoration only: it adds no text for screen readers, and nothing depends on seeing it.

*Coming back: the "changed since you last looked" store*
- **AC-14**: A new table `ticket_views` keeps one row per person per ticket with `last_seen_at`. `PUT /vrms/repairs/:id/seen` with `{ upTo }` sets it to the later of the stored value and `upTo`, where `upTo` is the time of the newest timeline entry the page has loaded. An `upTo` more than 5 s ahead of the server's clock answers 400; anything later than now within that margin is stored as now. The ticket page calls it after its first timeline load and again, at most every 2 s, after a live refetch brings new entries while the tab is visible.
- **AC-15**: `GET /vrms/repairs` with `withChanged=true` (sent only by the repair list page, so the dashboard's large calls pay nothing) adds `changedSinceSeen` to each row, computed for the page's ids in one grouped query. It is true when the person has a `ticket_views` row for that ticket and the ticket has an audit row newer than `last_seen_at` whose `actor_user_id IS DISTINCT FROM` the person (system events with no actor count) and that the person is allowed to see (cost and document events don't count without `ticket.costs.view`). A ticket the person has never opened shows no dot: the bell already announces new assignments.
- **AC-16**: The repair list shows a small dot on rows with `changedSinceSeen`, with the text "Changed since you last opened it" for screen readers and as the hover title. Opening the ticket clears it (through AC-14), and the list shows it cleared on its next load.
- **AC-17**: A nightly job deletes `ticket_views` rows whose ticket is CLOSED or CANCELLED with `closed_at` more than 30 days ago (a cancelled ticket also sets `closed_at`), and rows whose `last_seen_at` is more than 180 days old, in one statement (two replicas never clash). Deleting a ticket deletes its rows.

*Boundaries*
- **AC-18**: The seen route answers 404 for a ticket the caller may not read. Signals reveal only ticket ids; every refetch goes through the existing permission checks, so a mechanic still sees only their tickets and nobody sees costs without `ticket.costs.view`.
- **AC-19**: The phone app (spec 0035) is unchanged: it keeps pull to refresh and push.

## Decision

**Chosen option**: Option 1: an ids only signal from a trigger on `audit_logs`, broadcast to every stream, with pages refetching through their existing calls.

Every ticket change already writes an audit row (spec 0021), so one database trigger catches all of them, and the pages keep reading through the endpoints and permission checks they use today.

**Implementation skills**: `prisma-cli` (`.claude/skills/prisma-cli/`) · `nestjs-best-practices` (`.claude/skills/nestjs-best-practices/`) · `vercel-react-best-practices` (`.claude/skills/vercel-react-best-practices/`)

## Feature design

**Data model sketch**:

| Table | Field | Type | Notes |
|---|---|---|---|
| `ticket_views` (new) | `user_id` | uuid, required | welinc-auth user id (`req.user.sub`); no foreign key, people live in welinc-auth |
| | `repair_ticket_id` | uuid, required | foreign key to `repair_tickets`, cascade delete |
| | `last_seen_at` | timestamptz(3), required | same precision as `audit_logs.created_at`, so comparisons are exact |
| | `updated_at` | timestamptz(3), required | `@updatedAt` |

Primary key `(user_id, repair_ticket_id)`. Index `(repair_ticket_id)` for the cascade and the retention join. Prisma model `TicketView`.

Trigger (raw SQL in the same migration; Prisma does not describe triggers and never drops them):

```sql
CREATE FUNCTION audit_logs_ticket_signal() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ids text[];
BEGIN
  SELECT array_agg(DISTINCT repair_ticket_id::text) INTO ids
    FROM new_rows WHERE repair_ticket_id IS NOT NULL;
  IF ids IS NULL THEN RETURN NULL; END IF;
  IF array_length(ids, 1) > 100 THEN
    PERFORM pg_notify('vrms_notifications', '{"k":"ticket","all":true}');
  ELSE
    PERFORM pg_notify('vrms_notifications', json_build_object('k', 'ticket', 't', ids)::text);
  END IF;
  RETURN NULL;
END $$;

CREATE TRIGGER audit_logs_ticket_signal
  AFTER INSERT ON audit_logs
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION audit_logs_ticket_signal();
```

Postgres already merges identical notifications sent inside one transaction, so a ticket changed by three statements in one action still sends one signal. The migration is `20261204000000_live_ticket_updates`.

**Channel message kinds** (`notify-channel.ts`, `ChannelMessage` gains two):

| Kind | Payload | Who receives | SSE event |
|---|---|---|---|
| `ticket` | `{ k: 'ticket', t: string[] }` or `{ k: 'ticket', all: true }` | every open stream | `ticket`, data `{ ids }` or `{ all: true }` |
| `queue` | `{ k: 'queue', q: 'referrals' \| 'expedite' \| 'deliveries' }` | every open stream | `queue`, data `{ q }` |

**API surface**:

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/vrms/notifications/stream` (existing) | GET (SSE) | none new | new events `ticket`, `queue` | existing | existing |
| `/vrms/repairs/:id/seen` | PUT | `upTo`: ISO date time (required; more than 5 s ahead answers 400, a smaller lead is stored as now) | 204 | `ticket.view` or `ticket.view_all`, plus ticket read access | 400 bad date, 404 ticket not readable |
| `/vrms/repairs` (existing) | GET | adds optional `withChanged=true` | with it, each row adds `changedSinceSeen: boolean` | unchanged | unchanged |

**Web pieces** (self contained so the redesign can move them):
- `src/lib/notifications/notificationStore.ts`: its event handler ignores unknown SSE events today, so it gains `ticket` and `queue` cases and exposes them (plus the `live` flag) to subscribers; the tab relay already forwards any `event`.
- `src/hooks/useLiveRefresh.ts`: `useLiveRefresh(refresh, { enabled, ticketId?: string, anyTicket?: boolean, queue?: QueueName, mode: 'detail' | 'list' })`. Reads the live flag and the `ticket` and `queue` events from the notification store, applies the AC-6 timing, AC-7 stale marking and AC-8 fallback (it calls the existing poll logic in `lib/visiblePoll.ts` when not live). The AGENTS.md line "Live data refreshes through `useVisiblePoll`" changes to name `useLiveRefresh` (for `/sync`).
- `src/components/shared/LiveFlash.tsx`: `<LiveFlash watch={value} enabled>` wraps one value or row and runs AC-11 to AC-13 when `watch` changes on a background refetch. A list helper `flashRows(prev, next, rowKey)` returns the ids to flash, with the AC-12 cap.
- `src/lib/live/ownWrites.ts`: `noteOwnWrite(ticketId | null)` called by one axios response interceptor on every successful non GET request (AC-12 says how the id is found); `isOwnRecent(ticketId)` answers for 3 s.
- `src/index.css`: `--duration-land-hold: 2000ms`, documented in `docs/context/vrms/design.md` under motion.
- The list dot: a small `primary` dot beside the repair number, built as its own component (`ChangedDot`).

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Signal | ticket ids | `new_rows.repair_ticket_id` in the trigger |
| Signal | `all` | the count of distinct ids above 100 |
| Queue signal | `q` | the service that changed the row (referrals, expedite, deliveries) |
| Page refetch | when to refetch | the event's ids against the hook's `ticketId`, or `anyTicket`, or `queue` |
| Page refetch | live or polling | the relay's `live` flag (spec 0031 `tabRelay.ts`) |
| Flash | what changed | the previous loaded value against the new one, per `LiveFlash` or `flashRows` |
| Flash | own change | `ownWrites.ts`, set by the axios interceptor from the request path or the response `repairTicketId` |
| Flash | hold and fade times | `--duration-land-hold`, `--duration-land` in `index.css` |
| Seen | `upTo` | the newest loaded timeline entry's `at` (spec 0036 timeline route) |
| Seen | stored value | `GREATEST(last_seen_at, LEAST(upTo, now()))` in one upsert, so two tabs racing can only move it forward |
| List dot | `changedSinceSeen` | `ticket_views.last_seen_at` against the ticket's newest `audit_logs.created_at` where `actor_user_id IS DISTINCT FROM` the caller and the action is not in `hiddenAuditEvents` for the caller |
| Retention | ticket closed or cancelled date | `repair_tickets.closed_at` (set for both) |

**Key invariants**:
- A signal is sent only after commit and never carries ticket data.
- A page never runs a timer while the stream is live.
- `last_seen_at` only moves forward.
- The dot never counts the person's own changes or events hidden from them.

**Security model**: The stream already requires a VRMS session. Ticket ids are random uuids and reveal nothing on their own; every reload uses the existing endpoints with their permission rules (spec 0011 ticket scope, `hiddenAuditEvents` for costs and documents). The seen route checks ticket read access with `readableTickets` and answers 404 otherwise, so it can't be used to probe which tickets exist. `ticket_views` holds only ids and times.

**Configuration required**: none (no new environment variables).

**Critical test scenarios**:
- Happy path: browser A changes a ticket's priority; browser B on the list and on the ticket page shows it within 2 s with the row and the priority flashing, and no 3 s requests appear in B's network log. Verifies **AC-1**, **AC-4**, **AC-5**, **AC-6**, **AC-11**.
- Rollback: an action that fails after writing its audit row sends no signal. Verifies **AC-1**.
- Bulk: a statement inserting audit rows for 150 tickets sends `{ all: true }` and the transaction commits. Verifies **AC-2**.
- Failure: stop the stream (gateway down); after 3 failures the pages poll every 3 s; bring it back and the polling stops after one refetch. Verifies **AC-8**.
- Own change: saving a ticket in this browser causes no flash here. Verifies **AC-12**.
- Coming back: Chief opens REP-A, a mechanic ticks a step, the Chief's list shows the dot on REP-A; the Chief's own edit on REP-B shows no dot. Verifies **AC-14**, **AC-15**, **AC-16**.
- Auth: a mechanic calls `PUT /vrms/repairs/<someone else's ticket>/seen` and gets 404. Verifies **AC-18**.

## Build plan

Tracer Bullet: one ticket signal end to end first, then widen to every page, then the highlight, then the store.

1. Migration: the `audit_logs_ticket_signal` trigger and function, plus the `ticket_views` table (one migration, `20261204000000_live_ticket_updates`). `prisma generate` and restart the backend container. Satisfies **AC-1**, **AC-2**, **AC-14**.
2. Backend: `ChannelMessage` gains `ticket` and `queue`; the bus broadcasts both; the stream sends the `ticket` and `queue` SSE events. Unit tests for dispatch and the trigger (an integration test against the test database: commit sends, rollback doesn't, 150 ids send `all`). Satisfies **AC-1**, **AC-2**, **AC-4**.
3. Web thin thread: the notification store and relay pass `ticket` and `queue` events through; `useLiveRefresh` with the ticket page as its first user. Satisfies **AC-5**, **AC-6**, **AC-7**, **AC-8**, **AC-10**.
4. Backend: `queue` publishes from the referral, expedite and delivery services. Satisfies **AC-3**.
5. Web: move the other seven hooks to `useLiveRefresh` (list, dashboard, roster, transfers, referrals, expedite, deliveries) and add the signal refresh to the sidebar counts. Satisfies **AC-5**, **AC-6**, **AC-9**.
6. Web: `LiveFlash`, `flashRows`, `ownWrites.ts` and the `--duration-land-hold` token; apply them to the ticket page values, list and queue rows and dashboard tiles. Satisfies **AC-11**, **AC-12**, **AC-13**.
7. Backend: `PUT /vrms/repairs/:id/seen`, `changedSinceSeen` on the list (one extra query for the page's ids), and the retention job (`ticket-views-retention.job.ts`, 3:50 AM Manila, after the notification retention). Unit tests for the forward only rule, own and hidden events, and retention. Satisfies **AC-14**, **AC-15**, **AC-17**, **AC-18**.
8. Web: the ticket page calls seen (after spec 0036's timeline loads; until 0036 lands, after the Activity card's first load, which uses the same audit events); the list's `ChangedDot`. Satisfies **AC-14**, **AC-16**.
9. Seed: `ticket_views` rows for the seed Chief and Admin on a few tickets, some older than later audit rows, so the dot shows in the demo. Satisfies **AC-15**, **AC-16**.
10. Docs: `docs/context/vrms/design.md` motion line for the hold token; `welinc-web-vrms/AGENTS.md` live data line (through `/sync`). Satisfies **AC-11**, **AC-5**.

AC-19 needs no task: the phone app is not touched.

## Consequences

**Positive**:
- About 400 requests a minute (20 open tabs polling every 3 s) drop to a handful per actual change.
- Changes appear faster (well under 2 s instead of up to 3 s) and are easy to spot.
- New ticket features get live updates for free, as long as they write audit rows (which spec 0021 already requires).
- The dot gives returning managers a quick "what moved" view without a new page.

**Negative / tradeoffs**:
- Every open page refetches on every ticket change in VRMS, even changes it doesn't show. That's fine at WeLinc's size (about 20 users, tens of changes an hour), but it would need routing per page at a much larger scale.
- A change that writes no audit row produces no signal. Today that's only the AI diagnosis panel, which doesn't poll anyway.
- A trigger is logic Prisma can't see; it lives only in the migration SQL, so the next developer has to know it's there (the model comment and AGENTS.md line cover that).
- The list query gets one more lookup per page of rows.
- Every signed in VRMS session hears every ticket id and when it changed, even a mechanic for tickets not theirs. Ids are random and every read stays permission checked, so this was accepted with the broadcast design (37C); routing per person would be the fix if that ever matters.
- The 60 second safety refresh stays while live, so pages are never more than a minute behind for changes with no audit row.

**Neutral**:
- `useVisiblePoll` stays as the fallback engine inside `useLiveRefresh`.
- The seed runs `ALTER TABLE audit_logs DISABLE TRIGGER USER`, which also silences this trigger while seeding; that is fine, since no page is open during a seed.

## Follow-up

- [ ] Spec 0035 (phone app): consider live updates on the phone later, if push plus pull to refresh proves too slow in use.
- [ ] Spec 0036: the timeline's "New since you last looked" divider reads `ticket_views` from this spec, and its new entries use `LiveFlash`.
- [ ] `/sync`: update the `useVisiblePoll` line in `welinc-web-vrms/AGENTS.md`; add a line on the audit trigger to `welinc-backend-vrms/AGENTS.md`.
- [ ] Feature 64 (Audit Logs page redesign): its Timeline tab can use `useLiveRefresh` with `anyTicket`.

## Rationale

See [rationale.md](rationale.md).
