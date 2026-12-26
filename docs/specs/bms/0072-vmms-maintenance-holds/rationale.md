# Rationale

## Context

VMMMS's instruction: repair and maintenance are prioritized, and the booking moves. The route shapes are still a BMS proposal for VMMMS to review.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Refuse a hold when trips are booked (earlier proposal) | No booked trip is disturbed | Bookings would take priority over maintenance |
| **Hold anyway and list the trips (chosen)** | Matches the priority rule | Staff must reschedule those trips |
| Lock only inside the hold route | Smaller change | An assignment could slip in during a hold |
| **Per-truck lock in the hold and the assignment (chosen)** | Only one of the two can win a date | Touches the assignment code |

## Rationale

The block is checked before a reassignment releases the current team, and again under the lock when the trip is written.

Clashing trips use the same flag list as unavailable trucks, so Operations has one list and the 30-second catch-up also catches a trip confirmed after the block.

## Schedule feed (2026-12-11)

**Why:** the hold flow made saving in VMMMS depend on BMS being reachable. VMMMS owns maintenance, so it saves on its own and BMS reads.

- **VMMMS's contract, not BMS's first draft.** VMMMS shipped its feed the same day, and it owns the data.
- **Block as soon as it is read,** so no trip can be assigned between the save and the acknowledgment.
- **Warn, don't stop, when the feed is out of date.** Refusing all assignments would let a VMMMS outage halt dispatch.
- **Reuses the hold table and the trip flagging path.** A missing schedule is not a cancellation, so a faulty answer cannot free a truck.
- **Feature flag, off by default,** until VMMMS's feed is deployed and verified.
- **Dedicated schedule scope.** Flow B uses `maintenance.schedule.read`, while Flow A keeps `fleet.read`; the feed route also checks that the caller is client `bms`. VMMMS moved the feed to `fleet.read` on 2026-12-11 and BMS followed on 2026-12-12; VMMMS moved it back on 2026-12-14, and BMS followed on 2026-12-16.

## Acknowledge instead of Approve and Reject (2026-12-16)

**Why:** VMMMS owns the schedule, so BMS has nothing to approve or reject. Rejecting already changed nothing but a note, and approving decided when booked trips were flagged, which left a clash unhandled until someone clicked.

- **Flag on ingest (chosen),** not on acknowledgment: acknowledging must change nothing, and a clash should show at once. The cost is that a schedule VMMMS entered by mistake flags trips before anyone has looked.
- **Acknowledgment apart from resolution:** having read a notice doesn't mean the trips have moved. One combined state would hide open clashes.
- **A new acknowledgment when the truck or date changes,** because what was understood is no longer true.
- **Replacement truck first, then a new date:** it keeps the customer's date whenever possible.

## Confirmation before Acknowledge (2026-12-25)

**Why:** one click recorded the acknowledgment, with no chance to check which bookings the maintenance affects.

- **Web only:** the list already carries each schedule's trips, so there is no API or integration change.
- **Resolved trips are left out,** because they are no longer on that truck or date.
- **The list is read again when the dialog opens,** so it doesn't show trips that are up to 30 seconds old.

## Collapsible review banner (2026-12-26)

**Why:** with many schedules the banner filled the page. It now starts collapsed, and acknowledged schedules leave it.

- **Web only:** the API still returns acknowledged, unresolved schedules; the page filters them out.
- **Cost:** nobody, Admin included, sees an acknowledged schedule's open trips in this banner any more.
- **The out-of-date feed warning stays visible,** collapsed or with nothing left to review.
