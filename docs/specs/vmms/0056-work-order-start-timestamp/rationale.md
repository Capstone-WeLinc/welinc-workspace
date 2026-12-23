> Historical decision record. The current contract is [Module 3](../0008-maintenance-status-lifecycle/index.md), based on VMMS repository behavior.

# Rationale: work-order start timestamp

## Context

VMMS already changes a work order to `IN_PROGRESS` when the assigned Mechanic starts it, but the schedule stores no timestamp for that transition. Maintenance users therefore cannot tell when execution began. Work orders may return to active work after inspection, so the timestamp should describe the first start rather than the latest restart.

## Decision

Add a nullable `startedAt` timestamp to the VMMS maintenance schedule. Set it atomically with the first successful `START` action, using server time, and keep it through later status changes. Return it with schedule data and display it in web work-order details, Maintenance Logs, and VMMS mobile details. Historical schedules remain null because status and update time do not prove when work began.

## Alternatives considered

- **Infer start from status or `updatedAt`:** rejected because those values can change for unrelated edits and cannot establish the actual start time.
- **Store only an event in progress JSON:** rejected because the start time is a first-class schedule fact needed by API consumers and views.
- **Overwrite the timestamp on every restart:** rejected because it loses the original start and makes elapsed-work reporting unstable.

## Consequences

- A database migration is required; existing records remain null.
- The API field is read-only and does not change workflow authorization or status calculation.
- The timestamp records the first successful start only; it does not measure pauses or total labor duration.

