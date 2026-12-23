> Historical decision record. The current contract is [Module 8](../0021-analytics-data-readiness-and-ai-evidence/index.md), based on VMMS repository behavior.

# Rationale — 0061 Analytics roadworthiness risk matrix

Decision record for [index.md](index.md).

## Context

The original risk score uses overdue schedules, other active schedules, and
completion gap. It does not use failed checklist results or repair referrals.
The work-order workflow stores inspection history, including item IDs and
`pass`/`fail`/`notChecked` outcomes. The VMMS repair-referral record stores the
vehicle, inspection source, work-order/schedule link, lifecycle status,
delivery-attempt counters, and failed-item findings.

The matrix needs to distinguish a current unresolved finding from recurrence
after a prior verified repair. Referral attempts are delivery mechanics, not
separate vehicle defects. Fuel-anomaly referrals are a different domain and
must not inflate maintenance roadworthiness risk.

Checklist templates currently have no safety-class field. This decision does
not add one. Item-level recurrence is derived from stable checklist item IDs
and recorded inspection/referral history. Frequency is an observed recurrence
signal, not a claim about the inherent safety severity of an item.

The matrix remains a maintenance follow-up indicator. It cannot certify
statutory or physical roadworthiness, and a missing inspection result cannot
be interpreted as a pass.

## Decision

Rebalance the 0-100 risk score across schedule health (50), unresolved
checklist findings (25), current repair follow-up (10), and referral
recurrence (15). Cap each factor and expose its underlying values and points.
Keep existing score bands initially, but treat them as provisional until
historical review validates the rebalanced score.

Count one distinct inspection repair episode per unresolved condition. Count
recurrence only after the prior repair is closed and verified by a later pass,
then a subsequent inspection refers the vehicle again. Count episodes by
vehicle ID over a rolling 12 months. Distinguish repeated failures of the same
checklist item when stable IDs are available. Never add delivery retries,
manual retries, duplicate syncs, or repeated submission attempts to the
recurrence count.

Use an outlook floor for unresolved findings: an open failure/referral cannot
display Low Risk. A `notChecked` inspection remains incomplete evidence, not a
mechanical failure. The `HOLD` band is an internal review state only; it is not
a dispatch restriction or legal roadworthiness ruling.

Keep priority alerts source-linked and deduplicated. Combine trigger and
vehicle severity by maximum urgency so an overdue schedule remains High.
Represent current repair state from VMMS referral/inspection records and
resolve failed-item alerts only after a passing reinspection and closed repair
handoff. No separate acknowledgement store or notification producer is added.

## Alternatives considered

- **Add risk class to every checklist item.** Rejected for this slice. The
  user requested no checklist item class; item recurrence will come from
  existing inspection/referral history instead.
- **Treat every referral send/retry as a new recurrence.** Rejected because
  transport retries do not represent new vehicle defects.
- **Keep only the current schedule score.** Rejected because an open failed
  checklist item or repair referral could otherwise appear low risk.
- **Call a low score “Roadworthy.”** Rejected because these records are not a
  statutory or physical inspection certification.
- **Add a separate alert acknowledgement database.** Deferred. This slice
  derives alert state from existing work-order and repair-referral lifecycle
  data.

## Limitations

Item-level historical rates can show recurring failures, but cannot establish
the safety consequence of a first-time failure. If users later require
different first-failure weights without changing checklist templates, a
separate, maintained analytics rule keyed by checklist item ID will require a
new decision and validation set. Historical referral episodes may be
ambiguous when old records lack stable checklist IDs or a verified repair
closure; such records must not be guessed into a recurrence count.
