# Upcoming maintenance status

## Decision

Rename the VMMS maintenance lifecycle status `PENDING` to `UPCOMING`. “Upcoming” means a maintenance schedule exists but its due trigger has not been reached. Keep `DUE`, `OVERDUE`, `IN_PROGRESS`, `DONE`, `COMPLETED`, and `CANCELLED` as separate statuses. This change applies only to maintenance schedules and their work orders; review queues and checklist items may still be Pending.

The backend database enum and API value, web and analytics status handling, and VMMS mobile work-order status handling must use `UPCOMING`. A migration renames the existing enum value and updates existing schedule records without deleting or recreating schedules. See [rationale](rationale.md) and [verification](verify.md).

## Acceptance criteria

- New maintenance schedules default to `UPCOMING` until their time or odometer trigger is reached.
- Existing `PENDING` maintenance schedule records become `UPCOMING` during migration; their IDs, history, work-order progress, and related records remain intact.
- The API returns `UPCOMING` for this lifecycle state, and web/mobile show “Upcoming”.
- Analytics sync, status breakdowns, and work-order analytics classify the status as Upcoming.
- Counts, filters, start eligibility, due/overdue transitions, and vehicle status synchronization continue to treat Upcoming as the not-yet-due schedule state.
- VMMS mobile derives date-triggered status using the Asia/Manila calendar date and derives odometer-triggered status using the synced vehicle odometer and canonical due odometer, so cached work orders do not remain Upcoming after their trigger is reached.
- `DUE` remains a distinct status and remains labeled “Due”. Other Pending workflows are unchanged.

## Status

Implementation is complete locally in the core backend, analytics backend, web, and VMMS mobile sources, including the database migration and seeded lifecycle values. Build, migration-application, and runtime verification remain pending.
