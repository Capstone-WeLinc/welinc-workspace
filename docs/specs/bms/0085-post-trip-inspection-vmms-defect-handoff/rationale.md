# 0085. Rationale: BMS post-trip inspection and VMMMS defect handoff

Decision record for [index.md](index.md). The BMS and VMMMS owners approved the four decisions below (reported 2026-12-20).

## Context

Flow F.1 (spec 0070) inspects a vehicle before departure and holds the job order when an item fails. A pre-trip check does not record defects found after the vehicle has worked. A post-trip check completes the daily routine and gives VMMMS Operations evidence for the next maintenance decision.

Three facts from the existing system shape the design:

- The F.1 hold belongs to one job order. A defect found after a trip matters for the vehicle's next job order, which is a different booking.
- A booking becomes Completed only after Customer Service finalizes the post-service record, which can happen long after the Driver finishes the trip.
- After its last trip a vehicle has no active job order, so a reinspection has no job order to attach to until the next trip is scheduled.

VMMMS already accepts `bms-posttrip-v1` reports and reuses the pre-trip severity mapping for identical item codes.

## Decisions

### Trigger: the Driver's post-service submission

The Driver inspects the vehicle when the trip ends. Waiting for Customer Service finalization would move the inspection hours later and often to a different place or person. The post-service submission is the same moment Flow D already treats as Driver-reported completion, so both flows use one definition. Requiring a recorded trip start means canceled and unstarted bookings never prompt.

### Vehicle-level hold

The risk is that the same vehicle starts its next trip with an unaddressed defect. Holding the vehicle, not the finished job order, addresses that exactly and leaves the completed trip, its booking, and its payment records untouched. Keeping it independent of the F.1 hold avoids one flow clearing or masking the other.

### Reinspection through the next pre-trip inspection

The approved policy requires a passing reinspection and authorized clearance. A passing pre-trip inspection already checks the same items for the same vehicle, so it satisfies the requirement without a new screen or workflow. Allowing inspection submission while the hold is open, and blocking only trip start, makes this possible. If the vehicle has no upcoming job order, Operations uses the existing scheduling and reassignment paths.

### Reuse the pre-trip item codes

The severity mapping is approved per item code and meaning. Reusing the codes with post-trip wording avoids a second mapping approval and keeps VMMMS validation identical. The cost is that post-trip checks cannot add new item types without a new version.

## Alternatives not chosen

- **Hold the completed job order or reverse the trip:** rejected. The inspection happens after completion; it must not rewrite trip history.
- **Trigger on Customer Service finalization:** rejected. It delays the inspection and ties a safety check to an office workflow.
- **A standalone reinspection screen:** rejected for this change. It duplicates the pre-trip checklist for little gain; it can be added later if Operations needs it.
- **Let VMMMS clear or decide readiness:** rejected, as in F.1. BMS owns dispatch readiness; VMMMS delivery and review are evidence only.
- **Send every post-trip inspection to VMMMS:** rejected. Passing inspections stay in BMS to minimize external data.
- **Have VMMMS create a work order on receipt:** rejected. VMMMS Operations chooses the maintenance action.

## Open items

- How the dispatch service learns that the post-service form was submitted (mobile-side gating or an approved service-to-service check) is an implementation decision that must avoid cross-service database access.
- Correction or supersession after VMMMS accepts an event needs an agreed rule between both owners.
- Whether post-trip inspections may be queued offline needs a separate approval.
- The shared-auth owner has not been recorded as approving F.2 use of `maintenance.inspection-defect.write`. The scope is granted for F.1; confirm that sharing it with the post-trip route is acceptable.
