# Rationale · spec 0066

## Context

Spec 0057 tells the office when a repair starts to affect a trip, but is silent when it stops. Found while testing the closed-as-repaired case on 2026-12-07.

## Decisions

**Use the ticket's previous state to pick the trips.** The earlier "affected" notices are in the booking service's bell, and dispatch deletes its own copies after 7 days, so it cannot reliably look them up. The stored ticket row, read just before the update replaces it, has the expected date that decided which trips were flagged.

**Only trips that were flagged.** Telling the office about trips the repair never touched is noise.

**Cancelled gets its own notice.** To the office both mean "the flags are gone", but "truck is back" would be wrong for a cancelled ticket: the truck may still be broken for another reason. The wording differs, the rule does not.

**Skip trips another open ticket still flags.** VRMS can have two open tickets for one truck. Saying "back" while the second one still flags the trip would be wrong.

**Bell only, no new screen.** The existing notifications already link to Scheduling and Bookings. A screen is out of proportion for one message.

**To confirm with the team.** Whether Customer Support wants this notice or only Operations does; both are sent until told otherwise, matching the "affected" notice.
