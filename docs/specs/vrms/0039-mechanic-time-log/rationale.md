# 0039. Mechanic time log: rationale

Decision record for [index.md](index.md). The build reads index.md; this file holds the why.

## Context

Today a mechanic types the hours per issue when sending a ticket for verification (an optional quarter hour stepper, `repair_issues.hours_spent`). It is a guess made at the end of the job, often hours or days after the work, and nothing checks it. The ticket's status times (`workStartedAt`, `statusChangedAt`) can't stand in for labour: they count nights, waiting for parts and other jobs. Yet the typed hours feed real decisions: the known fix's usual time (`stats.typicalHours`, the median of past `hoursSpent`), which the phone shows on every linked issue and which the chief uses to judge a job.

The forces: mechanics work at the truck from the shared phone app, often in garage dead spots, so whatever records time must work offline with the app's one conflict rule (spec 0035 child 0001: the server's state wins, the person's intent replays only if it still makes sense). A ticket can have several mechanics (`ticket_assignments`), so time must be per person. Two worries were raised in the interview: mechanics won't bother, and time can be faked. The web ticket is also used by mechanics at a PC, and the chief verifies there. The suite has no attendance or payroll data, and VMMS work orders store labour cost but no labour time, so VRMS can't know a mechanic's whole working day.

Constraints: Tracer Bullet build; the merge freeze from the evening of Dec 4 to the end of the Dec 5 mock; row 76 (the phone's Repairs tab redesign) merges first and its working on bar leaves room for the control; thresholds are settings, not constants; the server clock is Asia/Manila (fixed +08:00) and already runs scheduled jobs (`@nestjs/schedule`).

## Options considered

### Option 1: Keep typed hours, add checks

Keep the stepper and flag suspicious numbers at verify (against the usual time).

**Pros**: no new table, no new phone control, nothing to learn.
**Cons**: the number is still a guess, so the usual time stays built on guesses and the check compares a guess with a median of guesses; no answer to "it can be faked".

### Option 2: Derive time from status changes

Count the time each ticket spent In progress per assignee.

**Pros**: no new action for mechanics.
**Cons**: In progress spans nights, breaks and other trucks; with several mechanics and several In progress tickets per person it can't say who worked on what. It measures waiting, not labour.

### Option 3: A time log per ticket and person (chosen)

Start and Pause per truck, one running clock per person, started and stopped by the status moves, offline safe, filling the send form.

**Pros**: measured labour; one button on the bar; matches fleet maintenance practice; the usual time, the verify check and a labour report get real inputs.
**Cons**: a new table, a phone control, status move wiring and offline replay rules; mechanics must pause for breaks; the split per issue is still an estimate.

### Option 4: A time log per issue (job line)

Like option 3, but each entry belongs to one issue, as Tekmetric and Shopmonkey clock per labour line (as of my knowledge).

**Pros**: exact hours per issue, no split.
**Cons**: the bar needs an issue switch; mechanics forget to switch, so the per issue numbers end up as made up as the typed ones, at a higher cost in taps. Most tickets have one to three issues.

## Rationale

Option 3 is the fleet way (Fleetio clocks labour per work order with one clock at a time, admin stop, and manual hours as a fallback, as checked during the interview) at the grain our users can keep up: one ticket, one person. The per issue numbers the knowledge base needs come from the tick times instead of an issue switch, and the stepper stays editable because that split is an estimate.

Tying the clock to Start work and to leaving In progress removes the most common failure of time logs, the forgotten start, and makes the status the outer bound of the clock. Only your own move starts your clock, so a chief's Return never logs time for someone who isn't at the truck. The shift end stop and the nudge catch forgotten clocks at the two moments they happen: the end of the day, and the first step ticked with no clock running. Both are settings because garages may change hours.

The worry about faking is answered with visibility, not prevention: every entry carries its source and marks (Web, Offline, Adjusted, Backdated, Auto stopped, Corrected), the server clamps impossible times, the chief sees entered against logged hours at verify, and only someone else (with `ticket.time.manage`) can fix an entry, with a reason in the history. Location checks were rejected: they need a location permission, garage maps and privacy answers the project doesn't have, for little gain in small garages. Web clocking was allowed (as Fleetio does) because mechanics also use the web ticket; its marks keep it honest.

Offline, the phone's tap time counts because dead spots are the reason offline exists. The server keeps its own time when they overlap and only ever moves a replayed end earlier, which keeps the replay idempotent and consistent with child 0001. The one clock rule lives in the database (a partial unique index) and in one service under a per person lock, rather than an exclusion constraint, because that needs the `btree_gist` extension allowlisted on the hosted Postgres (an infra change) for no gain at this volume.

Two new permission keys (`ticket.time.manage`, `reports.labour.view`) were picked over reusing `ticket.verify` and `analytics.view`, so a custom role can fix time or read the report without verify rights or the whole Analytics page. They go through welinc-auth's catalog, with no token change, and fail safe when the backend deploys first.

The report shows logged repair hours and efficiency against the usual time, and no direct labour percentage. Direct labour % (labour hours against paid hours, the fleet trade's 70% mark) was weighed and dropped: VMMS work orders store labour cost but no labour time, so a VRMS only percentage would misjudge mechanics who also do VMMS work, and the suite has no attendance data for the paid hours side. Efficiency against the usual time (actual against standard, the industry's productivity by job figure) needs neither, and is counted only where a usual time exists.

Labour cost stays typed, with the logged hours as a hint: mechanics are in house, and the labour cost the company tracks isn't hours times one rate.

### Industry check (as agreed in the interview)

| Decision | What the industry does | Ours |
|---|---|---|
| Entry per ticket and person | Fleetio, Tekmetric: per work order line | One level coarser on purpose; the tick split fills issue lines |
| Start work starts, leaving In progress stops | Fleetio: completing the work order ends open entries | Holds, and a hold also stops |
| One running clock per person | Fleetio: one clock at a time | Holds, enforced by the database |
| Phone and web clocking | Fleetio: web and Go app | Holds, plus source marks |
| Offline with the phone's time | Fleetio Go, ServiceTitan queue offline | Holds, server wins overlaps |
| Shift end stop, overtime cap | Shop software clocks out at day end (as of my knowledge) | Holds, as settings |
| Nudge on a tick | Not common | A step beyond, kept honest by the Backdated mark |
| Typed hours as a fallback | Fleetio: manual hours | Holds, prefilled and editable |
| Verify against the usual time | Fleet trade: actual against standard repair times | Holds; our standard is our own median, cleaned of gap flagged issues |
| Corrections by managers only | Fleetio admins; Tekmetric managers | Holds, with a reason and never your own |
| Mechanic sees own hours | Tekmetric and Shopmonkey show today's hours (as of my knowledge) | Holds; no percentages for mechanics |
| Labour report | Fleetio: Labor Time Entries, Technician Labor Summary | Logged hours and efficiency; no direct labour % (VMMS keeps no labour time) |

### Decisions settled in the spec (recommended, not asked)

- **Overlap guard**: per person advisory lock plus a partial unique index; runner up an exclusion constraint (needs `btree_gist` on the hosted server).
- **Shift times as a setting type**: a new `time` value type stored as minutes after midnight; runner up a plain int "minutes after midnight", which is unreadable on the Settings page.
- **Plain Start and Pause write no audit row**: the entry is the record and the history would fill with clock taps; they still send spec 0037's live signal. Runner up: an audit row each, folded on the timeline.
- **Step ticks carry the tap time**: needed so offline ticks keep their order for the split; runner up the server's receive time, which breaks the split after a dead spot.
- **The server computes `loggedHours` at send**, not the phone: the flag must compare against the server's own entries.
- **Not now quiet time (30 minutes) is a phone constant**: a UI behaviour, not a business threshold.
- **The cap is stored on the entry at start** (`cap_at`): a settings change never ends a running clock in the past; runner up working the cap out live in the job.
- **A queued status move records its tap time** (`effectiveAt` on its audit row): otherwise a move sent late would start the In progress period at the arrival and the clamp would cut real offline time.

### Cross check (2026-12-03)

A read only critique on another model raised 25 items. Fixed in index.md: the notification group ("Your work"), the `person` recipient rule, unassign deleting the assignment row (the clamp uses the current row), the `time` setting type's files, no admin bypass for clocking, `UNLOCK` and `effectiveAt` in the In progress periods, clamps for `clockAt` and tick times, a running entry counting as later in the overlap rule, entries left with no time deleted, a second start on the same ticket answering the running entry, the split in person seconds by anyone's current ticks, shares not adding up, `loggedHours` worked out again at every send, the usual time filter as a SQL condition, the flag rules with no entered hours, the report's two bases, the Manila day and `cap_at`, the new audit actions with their coverage lines, and three more test scenarios. Kept as designed: shipping the nudge and the labour report later (both were picked in the interview and are already late slices of the build plan, 6 and 10); the web `source` being a claim (by design, the marks make it visible, see Rationale).
