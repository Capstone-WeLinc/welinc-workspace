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
