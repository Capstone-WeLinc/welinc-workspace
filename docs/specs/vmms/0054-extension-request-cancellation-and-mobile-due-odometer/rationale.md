> Historical decision record. The current contract is [Module 3](../0008-maintenance-status-lifecycle/index.md), based on VMMS repository behavior.

# Rationale

## Context

Mechanics can request extra time from a mobile work order, but the current flow has no way to withdraw a pending request. Extension decisions and requests are retained for review, so cancellation should be an explicit state and audit event rather than deleting the request. The mobile Details view also exposes the fields used to calculate the odometer target separately, while the canonical due odometer is the actionable value.

## Decision record (2026-12-09)

Add cancellation for the assigned Mechanic who created a still-pending request. Preserve the request as `CANCELLED`, append an audit event, leave the schedule unchanged, and free the pending slot. Keep the existing lifetime limit of two requests, including cancelled requests.

Replace the mobile schedule-detail odometer reference, interval, and buffer rows with the canonical due-odometer value. Keep schedule calculation rules in the backend and align the mobile display with them.

The extension date should be selected from a calendar so users do not need to type a date. Open the calendar to the current Manila month and disable only dates before today. Keep the existing submit rule that an extension date must follow the schedule's current due date.

Show the canonical due date for time-triggered schedules so their Details view has the due target that corresponds to the odometer-triggered schedule's Due odometer.

- Approved by the user's request on 2026-12-09.

