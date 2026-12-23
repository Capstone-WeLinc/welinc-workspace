> Historical decision record. The current contract is [Module 3](../0008-maintenance-status-lifecycle/index.md), based on VMMS repository behavior.

# Rationale

## Context

The maintenance lifecycle currently calls schedules `PENDING` before their trigger is reached. “Pending” is also used for unrelated review requests and incomplete checklist items, so the lifecycle name is ambiguous in tables, cards, filters, and mechanic work-order lists.

## Decision

Use `UPCOMING` as the lifecycle value and “Upcoming” as the user-facing label. Preserve the existing storage and API lifecycle shape by renaming only the `MaintenanceStatus` enum member and migrating its existing value. This makes schedule counts and clients agree on the meaning instead of changing labels independently.

Keep `DUE` and `OVERDUE` distinct. Upcoming indicates the trigger is still in the future; Due indicates the planned trigger has been reached; Overdue indicates the due schedule was not started within its allowed threshold. Approval states, checklist states, BMS handoff states, and other queues keep their existing Pending status.

Mobile work orders are loaded from an offline cache, so a cached `UPCOMING` value can outlive its date or odometer threshold. Derive the displayed status from the same canonical due date and vehicle odometer used by VMMS when the cache is read, using the Asia/Manila calendar date for date-based triggers. This keeps the mechanic's status accurate while retaining the offline-first list.

## Consequences

- Core and analytics backends, web, and VMMS mobile must deploy against the enum migration as one coordinated VMMS release.
- The migration must preserve all schedule rows and update serialized overdue-origin metadata where it contains the old value.
- Any API consumer that compares the old maintenance status value must be updated with this release.
