# 0045. Moving demo window: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

On 2026-12-02 the user asked for C6 and C5 in one spec, and that nothing from spec 0040 be removed or changed.

## Decision 1: replace only what changes

Two other ways were considered:
- **Replace the whole demo each day.** Simpler, but at the full fleet (about 6,000 bookings) it rewrites everything, uses that many job order numbers per reseed, and breaks any link to a demo booking.
- **Update rows in place.** The seeds would then write over rows they inserted, against the rule that a seeded row is never written again.

Keeping unchanged ids and giving changed bookings new ones uses the clean-up every service already has, and touches a few dozen bookings.

## Decision 2: the new id comes from the second

A demo booking's id comes from its number and the time it was made, which is how every service recognises one. Moving that time by a second gives a new id that is still recognised, with no new column and no change to the dispatch and completion seeds. The planned times are whole minutes, so a stored booking is matched by its number and minute.

## Decision 3: booking asks dispatch and completion

Booking's seed runs first and removes bookings, but edits can be in the other two services. Removing bookings in the other order would need a plan passed between services, which spec 0030 removed so each runs alone as a Container Apps job. Two small read-only routes were chosen over guessing from existing ones, which don't show pending payments, decisions or every job order. If a route can't answer, the seed stops: removing a booking by mistake is worse than not seeding.

## Decision 4: a kept booking takes its place in the plan

Testing showed an edited booking could get a twin: kept under its old number while the plan added the same job under another. So kept bookings are placed in the new plan first, in their own slot, with their numbers reserved.

## Decision 5: spec 0040 stays as it is

The dataset key stays `bms-demo-v3`, since changing it would redraw every random choice 0040 made. Its functions, shares and lines in the seeders are not edited. Only the emails of same-named customers change, which 0040 doesn't define beyond `example.com`.

## Decision 6: rewrite once instead of updating rows

On 2026-12-02 the user asked for no missing fields. Rows already seeded are never written again, so filling new fields only in new rows would have left almost the whole demo without them. A `PLAN_FORMAT` number makes the next plan replace the untouched rows through the same clean-up as any other change.
