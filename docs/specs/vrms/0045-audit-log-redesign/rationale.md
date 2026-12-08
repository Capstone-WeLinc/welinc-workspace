# 0045. Audit log: decision record

Back to the build spec: [index.md](index.md).

## Context

The trail from specs 0010 and 0021 is complete, but the page hides it. It shows one long list with a few type chips, one person at a time, and no plate. One repair can write dozens of step ticks and photos, which bury the status and cost changes people look for. A reason can't be searched, and nothing can be exported.

The layout was settled on a clickable board (round 2 of 2). This spec decides how to build it.

The limits: audit rows are append only and guarded by database triggers, so nothing can be filled in on old rows. Cost rows must stay hidden from people without the cost right, in counts and searches too. The log grows by thousands of rows a month, not millions.

## Options considered

### Option 1: Keep the routes, group in the browser

**Pros**: the smallest backend change.
**Cons**: a run can be cut by a page end, the count would be wrong, and the export would need its own wording.

### Option 2: New read routes, grouping and wording on the server (chosen)

**Pros**: correct counts and pages, one wording for screen and file, and the old page works until the switch.
**Cons**: more SQL, and one extra pull request to remove the old routes.

### Option 3: Store a group id on each audit row

**Pros**: the simplest reads.
**Cons**: old rows would need an update, which means switching the append only triggers off. A run also isn't known to be over when its rows are written.

## Rationale

Grouping has to happen before paging and counting, which rules out the browser. Option 3 gives up the one promise the table makes. The neighbour check in Option 2 stays cheap because it reads one ticket's rows through an existing index.

Choices made along the way:

- **What splits a run.** Only a row that isn't a tick, a checklist edit or a photo. Splitting on every other row would break a run each time a mechanic takes a photo, or two mechanics share a ticket.
- **The file isn't grouped.** An exported audit record should be complete, so every stored event gets its line. The board's "41 changes exported" became "Audit log exported", since the two numbers can differ.
- **Export needs `reports.export` too.** It is the existing right for files leaving the system. Today every default role with `audit.view` also has it.
- **A new `AUDIT_EXPORTED` action.** `REPORT_EXPORTED` rows feed Recent exports on the Reports page, which would offer to run a report that doesn't exist.
- **Unknown filter values match nothing.** Ignoring them would turn an outdated link into "show everything".
- **Time log changes** were not on the board. They sit under Checklist, as in the code, and "Time removed" joins Worth checking with the other removals.
- **No text search index.** The dates narrow the rows first. Add a trigram index if the log ever reaches millions of rows.

## Evidence from the code (2026-12-08, `origin/development`)

- The erasure trigger compares `repair_ticket_id` with `=`. Rows about no ticket (report exports, home garage changes, referral rejections) came later, so an erasure that touches one raises "audit_logs is append only" and its transaction fails. The directory sync stops at a change that fails and tries it again, so one such erasure would hold up every later account change too. Found by reading the code, not by a live run.
- `GET /vrms/deliveries/:id` returns the whole payload. A retirement request can carry `estimatedRepairCost`, which a viewer without the cost right can read today.
- Only welinc-web-vrms calls the old audit routes. The shared phone app doesn't.
