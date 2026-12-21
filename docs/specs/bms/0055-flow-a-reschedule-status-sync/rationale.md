# 0055. Rationale: Flow A reschedule status synchronization

Decision record for [index.md](index.md).

## Decision 1: persist the Booking status in the booking service

The booking service owns the Booking row and its `status`. Dispatch must request the Flow A status change through an authenticated BMS internal endpoint; it must not connect to or write the booking database directly. The endpoint updates only the status and version and does not create an approval event, assignment command, customer email, or unrelated workflow.

`Needs Reschedule` is a distinct operational status. The existing Operations “Needs reschedule” presentation is derived from an overdue, unassigned schedule; it is not a persisted status for this Flow A case. Flow A must not reuse `Rescheduled`, which means a schedule change has already been made.

## Decision 2: persist Job Order `Pending` in dispatch

Dispatch owns `dispatch_job_orders`. The Flow A impact reconciliation sets the linked Job Order's status to `Pending` in the same dispatch-database transaction that updates the impact. It does not change `needsUpdate`, assignment state, or unrelated Job Orders.

## Decision 3: keep impact state separate from workflow status

`vmms_work_impacts` continues to represent the current VMMMS cause, vehicle, service date, and explanation. The Booking and Job Order statuses represent the staff action needed after Flow A identifies affected work. Clearing an impact when the truck recovers does not erase the staff-facing reschedule task; the statuses remain until Operations or Customer Support resolves it through the established BMS workflows.

## Decision 4: preserve detection and notification behavior

The assigned-work query, `expectedBackAt` window, seven-day fallback, lifecycle rules, and notification outbox remain the source of which records are affected. Status changes are applied only to those records and use idempotent internal service calls so repeated A1/A2/A3 reconciliation cannot fan out duplicate workflow effects.

No maintenance dates are added to Flow A. No VMMMS source, API, configuration, database, migration, documentation, or running container is changed.
