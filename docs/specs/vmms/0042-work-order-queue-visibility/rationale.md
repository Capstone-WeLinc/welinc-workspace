> Historical decision record. The current contract is [Module 3](../0008-maintenance-status-lifecycle/index.md), based on VMMS repository behavior.

# 0042. Work-order queue visibility: rationale

Decision record for [index.md](index.md).

## Context

One truck can have several planned schedules, but VMMS now permits only one
work order on a truck to be in execution or awaiting review at a time. The
backend start guard leaves a blocked order in its current `PENDING`, `DUE`, or
`OVERDUE` status. Without a visible blocker, that order looks idle and users
cannot tell why it has not started.

VMMS returns non-deleted schedules, their vehicle plates, status, start date,
time due date, odometer threshold, and progress metadata. The web derives queue
context from its schedule response; mobile uses work orders already saved on the
phone. Mobile cache visibility may not include an order assigned to another
mechanic, so the existing server start guard remains authoritative and names
the blocker when local context is incomplete.

## Decision

Show active and queued work together on vehicle details. Add a concise waiting
line to queued work-order rows and details, naming the active work order and
linking to it. On mobile, show the same-truck blocker when the local cache knows
it, prevent starting from that stale/local state, and ask the mechanic to
refresh after it closes. The server start guard handles blockers missing from
the cache. On the Dashboard, define active work as work in execution, awaiting
Chief Mechanic review, or overdue after execution started. Display that count
with the distinct vehicle count. Existing Due and Overdue indicators continue
to describe schedule urgency rather than execution state.

Keep one trigger per schedule. Time, odometer, and manual schedules retain
their own due calculations and deadlines while queued. Operations may
reschedule through the existing audited path when the plan genuinely changes;
the queue display does not alter dates or statuses.

An odometer-triggered work order also remains queued until the vehicle's latest
stored odometer reaches its due threshold; the warning buffer alone does not
make it startable. Starting preventive work before that threshold would make
the order active while its schedule still says the service is not due. The
server checks this under the same vehicle lock as the active-order and repair
checks. Web and mobile provide an early explanation,
but neither client reading is authoritative. Missing current or due readings
fail closed. This does not apply to time-based or manual work.

Existing work already recorded as In Progress is not automatically moved
back to the queue: the checklist or repair may already be underway. Review
such records through the existing work-order workflow.

## Alternatives

- **Add a new `WAITING` lifecycle status:** rejected. Queue position is derived
  from the existing order's vehicle and another active order; a new status
  would duplicate facts and complicate due handling.
- **Add another API or persisted queue table:** rejected. Current schedule
  responses already contain the data needed for this display.
- **Count every due or overdue schedule as an active work order:** rejected.
  A queued job is planned work, not work being executed. Keep due/overdue
  counts separate from active execution counts.
- **Automatically start the next order or advance its deadline:** rejected.
  Operations or the assigned mechanic should start it explicitly, and due
  status must remain truthful.

## Consequences

- The web derives blockers from its schedule response; mobile can show only
  blockers available in its local cache. The backend guard protects the actual
  start in both cases and provides a detailed refusal when local context is
  incomplete.
- The Dashboard still shows separate due and overdue totals, so its active
  count must exclude queued `DUE` and queued `OVERDUE` orders.
- Vehicles with multiple active orders from older data can still show every
  active order as a blocker until Operations resolves them.
