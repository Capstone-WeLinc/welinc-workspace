# 0035 child 0001. Offline save and sync in the shared phone app

**Date**: 2026-12-01
**Scope row**: [49. Offline save & sync](../../../scope/vrms/platform.md#49-offline-save--sync--in-progress--from-spec-0035) (Jira WL-804). Status follows the umbrella [index.md](index.md).

## Summary

A mechanic in a corner of the garage with no signal keeps working: tickets assigned to them open from the phone's copy, and starting work, ticking steps and taking photos are saved on the phone first, with a count of what is waiting. When the signal comes back the phone sends them in order by itself. If someone changed the ticket in the meantime, the server's state wins and the phone tells the mechanic what it couldn't apply. Closing the app or the phone dying loses nothing that was already saved.

## The one rule (for the whole app, VMMS included)

**The server's state wins; the person's intent replays only if it still makes sense.** Each queued change records what the person saw when they made it. When it is sent, the phone checks that it still applies: a change that adds something (a photo) always applies; a change that sets a value to the same target (a step ticked) applies as last write wins; a change that moves a status applies only from the status the person saw, otherwise it becomes **Not applied** with the reason. VMMS's current offline save (a pending flag in each schedule's progress, last write wins on one field) already follows this rule for a single field, so it keeps working untouched; the `sync_outbox` table below is generic (a `system` column) so VMMS can move onto it when they choose.

## Requirements

**User stories**:
- As a Mechanic with no signal, I want my assigned tickets to open and my changes to save, so a dead spot doesn't stop the job.
- As a Mechanic, I want to see how many changes are waiting and which ones couldn't be applied, so I'm never unsure whether the office sees my work.

**Acceptance criteria**:
- **AC-1**: Every ticket on My tickets has its detail cached: each list refresh also fetches the detail of every ticket in the list whose cached `updatedAt` is older than the list's (at most 50, 4 at a time). Offline, every one of them opens with its issues, steps and the photos taken on this phone. Server photos show a placeholder offline (signed links expire).
- **AC-2**: Offline, **Start work**, **Send for verification**, step ticks and **Add photo** are enabled. Each is written to `sync_outbox` (and a photo's resized file to the app's documents folder) in one SQLite transaction before the screen shows it, and the cached ticket shows the change at once with a **Waiting to send** marker. Closing or killing the app after that loses nothing. A move's photo rule (`blockedBy`, spec 0018) counts photos of the right group already waiting in the queue for that ticket, which the in order send (AC-5) delivers before the move.
- **AC-3**: The Repairs tab and each ticket show the count of waiting changes ("3 waiting to send"), and a ticket with a waiting change shows it on its card.
- **AC-4**: The phone sends the queue on its own: when the network comes back (NetInfo), when the app comes to the foreground, right after a change is queued while online, on pull to refresh, and every 60 seconds while the app is open and something waits. Only one send runs at a time. It sends only after a token refresh succeeds (contract 0001 section 6).
- **AC-5**: Changes of one ticket are sent in the order they were made; tickets are independent, so one ticket's failure never holds back another's.
- **AC-6**: A queued status move carries the status the mechanic saw (`base_status`). On send, the phone reads the ticket: still at `base_status`, it sends the move with the fresh `updatedAt`; already at the move's target (someone else did it), it counts as done; anything else marks it **Not applied** ("Not applied: the ticket is now <status>"), and any later queued move of that ticket is marked the same way. A 403 (no longer assigned) is **Not applied** too ("You're no longer on this ticket").
- **AC-7**: A queued step tick sends `{ checked }` as last write wins. A refusal because the ticket isn't In progress any more is **Not applied**.
- **AC-8**: A queued photo keeps the group and `takenAt` fixed when it was taken (`takenAt` read from the original file before it is queued, spec 0018), and every try sends the same resized file. An answer with `duplicate: true` counts as done; a cap refusal (409) or a refused type is **Not applied** with the server's message, the file kept until the mechanic removes it.
- **AC-9**: A network error, a timeout or a 5xx leaves the change waiting and tries again after 5 s, 30 s, 2 min, then every 10 min (reset when the network comes back). A 401 `TOKEN_EXPIRED` refreshes and retries once.
- **AC-10**: **Not applied** changes show in a list under the ticket (and a count on the Repairs tab) with the reason and **Dismiss**; a photo also has **Retry** and **Remove**. Dismissing a move restores the cached ticket from the server.
- **AC-11**: Sign out with waiting changes warns "<n> changes haven't been sent. Signing out deletes them." and needs a second tap. A sign out forced by the session ending keeps the queue for the same person: when they sign in again it continues; a different person signing in on the phone gets an empty queue (the old rows and files are deleted first).
- **AC-12**: The conflict rule above is written in the mobile repo's `OFFLINE_DATABASE.md` beside VMMS's notes, as the app's one rule.

## Decision

A generic outbox in the app's existing database, drained per ticket in order, with the replay checks above; VRMS creates and versions its tables itself so VMMS's schema version is never touched. Short why: one queue the whole app can share, no change to VMMS's working offline code, and a conflict rule that a person can follow (rationale, *Offline*).

## Feature design

**Data model** (`vmms_mobile.db`, from `ensureVrmsTables()`, `vrms_schema_version` 2):

| Table | Fields | Rules |
|---|---|---|
| `sync_outbox` | `id` TEXT primary key (a random UUID made on the phone), `system` TEXT (`vrms`; `vmms` reserved), `owner_user_id` TEXT, `kind` TEXT (`ticket.status`, `ticket.step`, `ticket.photo`), `target_id` TEXT (the ticket id), `payload` TEXT (JSON: the request body, without `lastUpdatedAt`), `base_status` TEXT nullable (moves only), `file_path` TEXT nullable (photos), `state` TEXT (`waiting`, `sending`, `not_applied`), `attempts` INTEGER, `next_try_at` TEXT, `last_error` TEXT nullable, `created_at` TEXT, `updated_at` TEXT | index `(owner_user_id, state, target_id, created_at)`; a `sending` row found at app start goes back to `waiting` (the app died mid send; every kind is safe to send twice, see invariants) |
| `vrms_tickets` | adds `pending_count` INTEGER | recomputed from `sync_outbox` in the same transaction as each queue change |

Photos live in `documentDirectory/vrms-outbox/<id>.jpg`, deleted when sent, removed or the queue is cleared.

**Replay** (one pass, `vrms/sync/outbox.ts`): pick tickets with `waiting` rows whose `next_try_at` has passed; per ticket, rows in `created_at` order; per row by kind as AC-6 to AC-8; a success deletes the row (and file) and updates the cached ticket from the answer; a retryable failure sets `next_try_at` and stops that ticket for this pass.

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Queue a move | `base_status` | the cached ticket's `status` when tapped |
| Send a move | `lastUpdatedAt` | `updatedAt` of the ticket read just before the send |
| Queue a photo | group, `takenAt`, file | as index AC-12, decided before the row is written |
| Waiting count | number | `vrms_tickets.pending_count` and a `COUNT` of `waiting` rows |
| Retry time | `next_try_at` | `now` plus the AC-9 step for `attempts` |

**Key invariants**:
- A row is written before the screen shows the change, and deleted only after the server accepted it (or the person dismissed or removed it).
- Every kind is safe to send twice: a move answers "already there" (counted done), a tick sets a value, a photo is a byte identical duplicate.
- Queue rows belong to one `owner_user_id`; another person never sends or sees them.

**Security model**: the queue holds request bodies and photo files only, never tokens. It sits in the app's private storage; a lost phone is handled by ending its session in the portal (the queue then can't send).

**Critical test scenarios** (unit tests on the queue and the rules; no UI tests until the screens are locked):
- Offline: start work, tick two steps, take an After photo, kill the app, come back online: all four arrive in order. Verifies **AC-2**, **AC-4**, **AC-5**.
- Conflict: queue Start work offline while the chief reassigns the ticket: the move is Not applied with the reason. Verifies **AC-6**, **AC-10**.
- Done elsewhere: queue Send for verification while another mechanic on the ticket already sent it: counted done. Verifies **AC-6**.
- Retry: the server answers 503 twice then 200: the photo is sent once, with the same bytes. Verifies **AC-8**, **AC-9**.
- Another person signs in on the phone: the old queue and files are gone before the first screen. Verifies **AC-11**.

## Build plan

1. `ensureVrmsTables()` version 2, the outbox repository and the replay module, with unit tests for every rule (AC-5 to AC-9, AC-11). Satisfies **AC-2**, **AC-5** to **AC-9**, **AC-11**.
2. Detail prefetch on list refresh. Satisfies **AC-1**.
3. Route the four writes through the outbox (online writes too, so there is one path), the markers, counts and the Not applied list. Satisfies **AC-2**, **AC-3**, **AC-10**.
4. The triggers and the backoff. Satisfies **AC-4**, **AC-9**.
5. `OFFLINE_DATABASE.md`: the rule and the VRMS tables. Satisfies **AC-12**.

## Short rationale

A VRMS only queue would be quicker but would leave the app with two offline models to explain and keep; one generic table costs nothing extra and VMMS can adopt it without a rewrite. Replaying intent with a status check (instead of blind last write wins) is what field service apps do for state changes, because a blind replay can undo a chief's reassignment. Sending online writes through the same queue means one code path and one set of tests. Industry: Fleetio Go and ServiceTitan's technician app queue work offline and flag what the server refused (as of my knowledge).
