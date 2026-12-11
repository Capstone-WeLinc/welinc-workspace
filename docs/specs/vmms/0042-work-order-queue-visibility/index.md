# 0042. Work-order queue visibility

**Status**: Implementation in progress
**Scope**: [Maintenance scheduling and alerts](../../../scope/vmms/index.md#maintenance-workflow)

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## Summary

Make the one-active-work-order rule understandable across VMMS web and mobile.
Show queued orders on vehicle details, the Work Orders list, and the mechanic's
work-order screen with any known active blocker. Clarify Dashboard counts by
separating active execution from due and overdue work.

## Decisions

- Keep the three existing trigger types: `ODOMETER`, `TIME`, and `MANUAL`.
  This change does not add a combined trigger or duplicate schedule rows.
- Treat `IN_PROGRESS`, `DONE` (awaiting review), and `OVERDUE` whose progress
  says it was `IN_PROGRESS` as active work. Treat `PENDING`, `DUE`, and queued
  `OVERDUE` as queued work.
- An odometer-triggered work order cannot start until the vehicle's current
  odometer reaches its due odometer (not merely the warning-buffer activation
  point). Block when either reading is missing.
  Check the latest vehicle reading on the server while holding the vehicle
  start lock; web and mobile show the same reason before requesting a start.
  Time-based and manual work orders keep their existing start rules.
- Do not silently rewrite work orders already marked In Progress when this
  guard is introduced. Their actual execution state must be reviewed through
  the existing work-order workflow.
- A queued order retains its status and own time or odometer due information.
  The UI derives a waiting message when another active order exists for the
  same truck. It does not change the due date, start the order, or add a new
  lifecycle status.
- Cancelled work orders are excluded from Mechanic and Chief Mechanic lists
  and counts, including the mobile assigned and supervised views. Admin and
  Operations retain their cancellation history and review access.
- The mobile detail screen shows the blocker and disables Start when an active
  same-truck order is present in the local cache. The server remains
  authoritative; if the blocker is absent from the cache, the existing start
  guard returns its work-order number and keeps this order queued.
- Show the active-work-order count and distinct truck count together on the
  Dashboard. Continue to show Due and Overdue maintenance using their existing
  status totals.
- Reuse the existing `/maintenance-schedules` response. No backend response or
  database contract change is required for this UI slice.
- Do not add work-order bundling, concurrent-start exceptions, or automatic
  start behavior in this slice.

## Acceptance criteria

1. A queued work order on a truck with active work identifies the blocking
   work-order number and status, with a way to open that order.
2. Vehicle details show active and queued orders together, including each
   queued order's status and time or odometer due information.
3. Dashboard active-work-order count includes execution and awaiting-review
   work only; its supporting text gives the number of distinct trucks.
4. Due and overdue orders remain visible with their actual status while
   queued. A due date or odometer threshold is never silently advanced.
5. The active and queued counts do not double-count one work order or one
   truck, and `DONE` is presented as Awaiting Review.
6. Existing work-order permissions, vehicle details, navigation, and responsive
   layout continue to work.
7. A mechanic sees a known same-truck blocker before starting from mobile, and
   can refresh after it closes before explicitly starting the queued order.
8. An odometer-based work order below its due odometer (or without a known
   current/due reading) stays queued and cannot start from web, mobile, or a
   direct API request. The user sees the current and due readings when known.
   At or above the due odometer, the existing date, checklist, and active-order
   guards still apply.
9. Cancelled work orders do not appear in Mechanic or Chief Mechanic lists,
   filters, or counts, including when the mobile list is showing cached data.
   Admin and Operations can still review cancellation history.

## Verification status

Implementation and focused checks will be recorded in [verify.md](verify.md).
Browser rendering and interactive acceptance remain separate from unit/build
checks.
