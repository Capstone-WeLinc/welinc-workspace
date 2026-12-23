> Historical decision record. The current contract is [Module 4](../0053-work-order-inspection-return/index.md), based on VMMS repository behavior.

# 0067. Request, review, and fuel anomaly histories: rationale

Decision record for [index.md](index.md).

## Context

Requests & Reviews records operational decisions, but once a decision is made
the item leaves its pending queue. Staff then need a durable way to answer who
reviewed it, what decision they made, when they made it, and why. A review
outcome must remain distinct from the operational outcome it may lead to; for
example, confirming an inspection handoff does not fix the defect or remove a
BMS dispatch hold.

Fuel anomalies also carry current state and selected latest-action fields.
Those fields support current-state behavior but cannot preserve a sequence
when a note or status changes. Append-only events make detection evidence and
subsequent operational actions explainable over time.

## Options considered

### Rely on current status fields and the central Audit Logs page

Not chosen. Current fields can be overwritten and do not provide a complete
per-record timeline. The central Audit Logs page is Admin-only oversight and
does not fit day-to-day workflow access for authorized Operations or fuel
roles.

### Add record-level append-only workflow history (chosen)

Persist events with their subject, actor, timestamp, action, reason, and
relevant state data. Show them from the associated request or anomaly and keep
completed review items discoverable. Write an event in the same transaction as
the action it records.

**Advantages**:

- Staff can follow a record's full operational sequence without relying on
  mutable snapshots or broad audit searches.
- Review outcomes stay distinct from maintenance completion and BMS readiness.
- Transactional event writes prevent an action from appearing successful when
  its history is missing.
- Existing access rules and partner contracts remain the boundaries.

**Tradeoffs**:

- New persistence, read APIs, and timeline UI need to cover multiple review
  item types and fuel anomaly actions consistently.
- Older records may not have enough source data to reconstruct complete
  histories. New history starts from rollout; existing persisted audit evidence
  can be shown only where it maps reliably to the same subject and event.
- External event detail is limited to data VMMS already receives; this spec
  cannot establish partner-side actions absent an existing integration event.

## Data and access decisions

- Store only operational event data needed to explain the action; exclude
  credentials, file contents, and unrelated personal data.
- Use subject-level access checks for reads and writes. Do not make all
  timeline entries visible just because an Admin can access the central audit
  page.
- Preserve current workflow state fields and contracts while history becomes
  the durable event sequence.
