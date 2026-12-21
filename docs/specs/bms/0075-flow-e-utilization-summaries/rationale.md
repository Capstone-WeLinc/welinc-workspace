# 0075. Rationale: BMS utilization summaries and VMMMS maintenance suggestions

Decision record for [index.md](index.md).

## Context

Flow E provides a VMMMS vehicle's bounded utilization evidence to VMMMS for possible maintenance recommendations. BMS owns the completed-trip records and vehicle assignments. VMMMS owns maintenance policy and vehicle/schedule data.

The integration document currently marks BMS summary production and VMMMS suggestion policy/surface as pending. VMMMS may already contain local summary intake and revision storage, but that is not enough to enable BMS delivery or claim joint acceptance.

## Decisions

### Keep the producer in BMS

BMS owns completed-trip state and is the only system in scope with the trip records needed to calculate utilization. It will produce aggregate evidence rather than copy individual trips or operational details.

This also prevents VMMMS from becoming a second authority for BMS trip completion or using customer/booking/route data in maintenance review.

### Send aggregates, not trip detail

The summary sends a vehicle ID, period, completed-trip count, total distance, stable summary identity, revision, event ID, and generation time. It does not send individual trips, customer names, booking IDs, route geometry, addresses, or driver IDs.

This is the minimum evidence described by the integration proposal while keeping the handoff bounded.

### Separate delivery from suggestion approval

A successful HTTP response proves only that VMMMS durably accepted a summary revision. It does not prove that VMMMS generated a suggestion, that Operations approved maintenance, or that any schedule changed.

BMS should therefore expose only delivery status. VMMMS suggestion decisions remain in VMMMS and are not mirrored back through an unapproved callback.

### Keep all automatic maintenance changes out of Flow E

VMMMS receiving utilization must not update the master odometer, create or change a schedule, create a work order, or change vehicle status automatically. Any maintenance change remains an explicit Operations action through the existing VMMMS workflow.

This matches the integration policy and prevents aggregate utilization from being mistaken for odometer evidence or an approved maintenance action.

### Add revisions instead of mutating accepted evidence

The stable `summaryId` identifies a vehicle plus reporting period. `revision` identifies a corrected view of that period. A correction increments revision and is delivered as a new event, preserving accepted revisions.

This avoids using a single mutable outbox row or silently replacing accepted intake. Reusing the same event ID with changed content remains a conflict.

### Use route-estimated distance and Driver-submitted completion time as the BMS proposal

The BMS proposal uses the existing route service to estimate route distance, captures the first successful result per completed booking/VMMMS vehicle, and reuses that snapshot for later summary revisions. This is explicitly planned-route proxy data, not measured distance driven. It avoids silently mixing route estimates with Flow D odometer evidence.

Periods are complete Asia/Manila calendar months. The trip is assigned to the month of the Driver-submitted `submittedAt`, consistent with the distinction already used by Flow D between driver-reported time and server receipt. The booking's scheduled `serviceDate` is not used as a substitute for completion time. These semantics remain a BMS proposal until VMMMS accepts them.

The route estimate is first captured when a summary is generated, using the then-current booking locations. It may not represent the route frozen at dispatch; capturing a route at assignment/trip start would be a separate enhancement if VMMMS requires it.

### Mirror D/F operational patterns

Flow E should use the established durable-outbox, separate feature flag, authenticated sender, retry, idempotency, and Operations handling with Admin read-only monitoring. It should not share mutable D/F event data or bypass those controls with a direct request.

## Alternatives not chosen

### Send individual completed trips

Rejected because it exceeds the proposed bounded aggregate and unnecessarily transfers route, booking, customer, and driver context.

### Derive distance from the master odometer

Rejected. VMMMS master odometer data is Flow D's review/evidence concern and is not the same as a BMS utilization-distance definition.

### Auto-create or adjust maintenance schedules

Rejected because Flow E is a suggestion input, not an authorization or direct VMMMS write. Operations must explicitly decide through its existing workflow.

### Use a mutable “latest summary” record without revisions

Rejected because delayed trips or corrected source data require an explicit higher revision and preserve accepted evidence.

### Enable delivery when VMMMS receiver code exists locally

Rejected. Local code does not establish a deployed route, shared-auth grant, gateway routing, payload approval, or joint runtime acceptance.

## Open decisions

- VMMMS acceptance of BMS's completed-trip, `submittedAt`, monthly Manila period, and route-estimate proposal.
- VMMMS acceptance of the 1,000-trip generation cap and empty-period behavior.
- Summary retention and revision limits.
- VMMMS revision conflict/out-of-order behavior.
- VMMMS utilization thresholds and suggestion lifecycle.
- Accepted 202 response shape and review identifier.
- Exact payload bounds and unexpected-field handling.
- Route, scope, grant, response, and retry activation approval.
