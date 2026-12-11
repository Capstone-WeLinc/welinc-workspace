# Rationale

## Context

VMMS's instruction: repair and maintenance are prioritized, and the booking moves. The route shapes are still a BMS proposal for VMMS to review.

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

**Why:** the hold flow made saving in VMMS depend on BMS being reachable. VMMS owns maintenance, so it saves on its own and BMS reads.

- **VMMS's contract, not BMS's first draft.** VMMS shipped its feed the same day, and it owns the data.
- **Block as soon as it is read, not on approval,** so no trip can be assigned between the save and the review.
- **Rejecting keeps the block.** Maintenance has priority, and VMMS may still service the truck.
- **Warn, don't stop, when the feed is out of date.** Refusing all assignments would let a VMMS outage halt dispatch.
- **Reuses the hold table and confirm path.** A missing schedule is not a cancellation, so a faulty answer cannot free a truck.
- **Feature flag, off by default,** until VMMS's feed is deployed and verified.
- **`fleet.read` instead of `maintenance.schedule.read` (2026-12-12).** VMMS told us Flow B uses its existing `fleet.read` grant, so no new grant is needed; the feed route still checks that the caller is client `bms`. BMS now uses one token client for the whole VMMS read path.
