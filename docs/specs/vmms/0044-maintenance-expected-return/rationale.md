> Historical decision record. The current contract is [Module 3](../0008-maintenance-status-lifecycle/index.md), based on VMMS repository behavior.

# Rationale

## Problem

VMMS vehicle details need a consistent return date for maintenance work and BMS holds. VRMS uses the outside shop's expected return as the repair ticket's due date, so the return date remains the source of its due alerts. VMMS already has a due date for time-based schedules and an estimated due date for odometer schedules; asking Operations to enter a second date creates duplicate values that can drift apart.

## Decision

Use one date source for the VMMS return estimate: `targetDueDate` for time-based and manual maintenance, or the existing history-based `estimatedDueDate` for odometer-based maintenance. A manual schedule uses the planned service date but does not repeat. Persist the resolved date on the work order so the vehicle detail and BMS hold use the same value. Keep it as work-order history after completion, but remove it from the vehicle's current availability summary after the work ends.

An odometer prediction can disappear after the threshold is reached or when the recent reading history is insufficient. Prefer a current history-based prediction in the scheduling table and calendar because it reflects the latest available readings. If there is no current prediction, keep the saved estimate when the vehicle and due odometer are unchanged so status transitions do not erase the last date used by the work order and BMS hold. Label that fallback as the last estimate; do not let a changed vehicle or threshold inherit an unrelated estimate.

The calendar uses the same date precedence as the scheduling table: current prediction first, saved last estimate second. Odometer-based dates are forecasts, not due-date triggers, so show an explicit estimate label and do not infer or create a date when neither source has one.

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
