# Rationale

## Problem

VMMS vehicle details need a consistent return date for maintenance work and BMS holds. VRMS uses the outside shop's expected return as the repair ticket's due date, so the return date remains the source of its due alerts. VMMS already has a due date for time-based schedules and an estimated due date for odometer schedules; asking Operations to enter a second date creates duplicate values that can drift apart.

## Decision

Use one date source for the VMMS return estimate: `targetDueDate` for time-based maintenance, or the existing history-based `estimatedDueDate` for odometer-based maintenance. Persist the resolved date on the work order so the vehicle detail and BMS hold use the same value. Keep it as work-order history after completion, but remove it from the vehicle's current availability summary after the work ends.

An odometer prediction can disappear after the threshold is reached. Keep the last saved estimate when an edit with the same vehicle and due odometer cannot refresh it, so moving through Due, Overdue, or In Progress does not erase the date already used by the work order and BMS hold. A changed vehicle or threshold must not inherit an unrelated estimate.

For multiple active work orders, a truck is not expected back until all blocking work is expected to finish. Therefore use the latest date only if every active order has an estimate; if any lacks one, report **Not estimated** rather than a misleading earlier date.

An active VRMS repair remains the governing vehicle availability status. When one overlaps maintenance, label the date as a maintenance estimate and state that it does not determine fleet availability.

## Rejected alternatives

- Ask Operations to manually enter a separate return date: it duplicates an existing due date or estimate and can become stale when that source changes.
- Store the estimate only on Vehicle: it loses the work-order source and risks stale values after completion or overlapping work.
- Infer a longer outage when no odometer estimate is available: VMMS has no reliable maintenance-duration model, so show the return as unknown and hold only the start date.

## Partner follow-up

- BMS owns the maintenance hold receiver. Its current B6 event only removes cancelled work; the contract needs a completion/early-release event before an early-finished job can free the rest of a held date range.
- VMMS currently receives VRMS repair lifecycle status without the repair expected-return value. VRMS owns that sender and shared auth owns service-token scopes. Partner review and a suite contract update are required before propagating repair return estimates into VMMS.
- The BMS Flow B endpoints have not been exercised with a VMMS token; current verification says the service scopes are not granted.
