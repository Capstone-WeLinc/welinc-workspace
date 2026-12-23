# Module 3. Maintenance planning and schedules

**Canonical module contract.** Source of truth: current VMMS repositories. The VMMS scope and earlier numbered slices are context and traceability, not proof of current behavior.

## Schedule lifecycle

Operations owns schedule creation and assignment. The API derives due state from time, odometer, interval, and buffer rules. Maintenance states include `UPCOMING`, `DUE`, `OVERDUE`, `IN_PROGRESS`, and supported completion/cancellation states. “Pending” remains a review/checklist state, not a maintenance lifecycle state.

Odometer changes refresh eligible schedules without changing started or closed work. Daily evaluation advances overdue work. Starting an eligible schedule changes it to `IN_PROGRESS`; completion and recurrence follow the existing Chief Mechanic review flow. Recurring successors use the submitted service date/odometer and original cycle rules; cancelled occurrences do not continue the chain.

## Requests and holds

Assigned Mechanics can submit eligible due-date extension requests. Operations reviews with a reason; request decisions and cancellation are retained in workflow history. The expected-return value is schedule/work-order context and does not independently set vehicle status.

VMMS can hold maintenance for a linked repair referral or independent repair. Holds follow the VMMS review and repair-status precedence rules. Predictive maintenance suggestions are advisory to Operations and do not create or change schedules or work orders.

## Current source areas

Core API: `maintenance-schedules` lifecycle, due, extension, cancellation, repair-hold, and prediction services. Web: `Maintenance Scheduling`, `WorkOrders`, and `RequestsReviews`. The `Outsourced Providers` page manages provider contacts and availability; schedule assignment stays in `Maintenance Scheduling`, and the provider registry does not display schedule counts or schedule-use filters. Mobile: VMMS schedule/work-order status, due values, and extension flows.

## Acceptance boundary

A threshold crossing updates existing schedule state; it does not generate replacement schedules. Source implementation, migration application, browser/device interaction, and partner integration are distinct evidence.

This contract consolidates feature slices 0008, 0012, 0013, 0042, 0046, 0054, 0056, and 0065. [Rationale](rationale.md) records lifecycle decisions.
