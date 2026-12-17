# 0061. Analytics roadworthiness risk matrix

**Status**: Approved for implementation
**Scope**: [Analytics, mobile synchronization, and release readiness](../../../scope/vmms/index.md#8-analytics-mobile-synchronization-and-release-readiness)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Expand the Vehicle Risk Matrix and Priority Maintenance Alerts with current
checklist findings, VMMS inspection repair referrals, and vehicle-level repair
recurrence. The matrix remains a derived, read-only maintenance follow-up
indicator. It does not certify statutory or physical roadworthiness. Checklist
templates gain no risk-class field; item recurrence is derived from inspection
history and referral findings keyed by stable checklist item IDs.

## Risk score

- Keep the score on a 0-100 scale; higher means more maintenance follow-up.
- Rebalance the maximum contribution to four factors:

| Factor | Maximum | Calculation |
|---|---:|---|
| Schedule health | 50 | Overdue: 15 points each, capped at 30; other active schedules excluding overdue: 5 points each, capped at 10; completion gap: 0.10 points per percentage point below 100%, capped at 10. |
| Unresolved checklist findings | 25 | 5 points per distinct currently unresolved failed checklist item, capped at 25. Do not count repeated review rows for the same unresolved item more than once. |
| Open repair follow-up | 10 | 10 while an inspection repair finding/referral remains unresolved; 0 after the affected item passes a later inspection and the repair handoff is closed. |
| Referral recurrence | 15 | Count distinct resolved-then-referred inspection repair episodes per vehicle in a rolling 12-month window: 0-1 episodes = 0 points, 2 = 5, 3 = 10, 4+ = 15. Add 5 when the same checklist item recurs, capped at 15 total recurrence points. |

- Sum the four factors and cap the score at 100.
- Count inspection referral episodes by stable vehicle ID. Exclude
  `FUEL_ANOMALY` referrals from the maintenance roadworthiness matrix.
- A repair episode is one unresolved repair condition, not one transport
  attempt, retry, or repeated referral submission. Count a recurrence only
  after the previous condition is repaired and verified, then a later
  inspection refers the vehicle again. Multiple failed checklist items from
  one inspection referral are one vehicle-level episode and distinct
  item-level findings.
- Calculate item recurrence from inspection history and referral payloads
  using checklist item IDs. `pass` and `fail` are assessed outcomes;
  `notChecked` does not enter the failure denominator. Do not add a risk class
  or weight field to checklist templates or records.
- Keep existing score bands initially: Low below 40, Medium 40 through 70,
  and High above 70. These are provisional under the rebalanced formula and
  must be reviewed against historical examples before being described as
  validated.
- Derive the outlook from the score and current open findings:
  - `LOW_RISK`: score below 40 and no unresolved failed finding or repair
    referral.
  - `REVIEW`: score 40-70, or any unresolved failed finding/referral.
  - `HOLD`: score above 70. This is an operational review state, not a
    dispatch prohibition or legal roadworthiness determination.
  - `NOT_ASSESSED`: no maintenance history is available.
- An unresolved checklist failure or repair referral cannot appear as Low
  Risk, even when the numerical score is below 40. `notChecked` alone marks
  inspection incompleteness; it is not a mechanical failure.
- Show each factor's value, points, and cap; show open referral status, the
  12-month referral count, and recurring checklist item IDs/labels when
  available. Preserve the existing explanatory non-certification disclaimer,
  search, risk filters, live schedule counts, and sorting.

## Priority alerts

- Keep existing `OVERDUE_MAINTENANCE` and `DUE_SOON` alerts. Add
  `FAILED_CHECKLIST`, `REPAIR_REFERRAL`, and `REPEAT_REPAIR` alerts.
- Keep one current alert per underlying active cause. Repeated syncs, delivery
  attempts, and referral status updates must not create duplicate repair
  episodes or alerts.
- Alert severity is the most urgent of the trigger severity and vehicle risk
  severity. An overdue alert remains at least High; aggregate vehicle risk
  must never downgrade the overdue trigger. Failed/open repair alerts are at
  least Medium and may be raised by the vehicle risk level. Repeat repair
  alerts rise with distinct episode count and repeated checklist item.
- Include the vehicle ID/plate, schedule/work-order ID, alert type, due date or
  age, checklist item ID/label/note where applicable, referral ID/ticket/status
  where applicable, recurrence count/window, severity, and recommended action.
- Derive alert state from source records: open, awaiting repair, awaiting
  verification, or resolved. A finding resolves only after the affected item
  passes a later inspection and its repair handoff is closed. Do not add a
  separate acknowledgement database in this slice.
- Provide filters for severity and alert type, group related current alerts by
  vehicle without hiding their underlying findings, and link each alert to its
  relevant work order or repair handoff when a supported target exists.
- Preserve the due-soon rule (today through seven days) and existing
  recommended actions for overdue and due-soon schedules.

## Data and API impact

- Extend analytics source synchronization to read VMMS inspection history and
  `INSPECTION` repair referral records from the VMMS-owned database. Use the
  referral row ID, vehicle ID, schedule/work-order ID, source, status,
  timestamps, attempt counters, and failed-item findings. Do not count
  `attempts` or `manualRetryCount` as referrals.
- Extend DuckDB vehicle KPI and alert rows additively with the new factor
  values and alert context. Existing snapshots must initialize/upgrade without
  destructive table replacement.
- Extend `/analytics/vehicles` and `/analytics/alerts` additively. Keep the
  endpoints read-only, current Admin/Operations access, snapshot freshness,
  and existing response fields.
- No checklist-template field, core VMMS schema migration, shared-service
  contract, notification producer, or mobile change is included.

## Acceptance criteria

1. Each vehicle's score is the capped sum of the four documented factors;
   each factor includes its value, points, and maximum.
2. Current unresolved failed checklist items count once each. A later pass
   clears the active finding; `notChecked` does not count as a failure.
3. Referral recurrence is based on distinct inspection repair episodes in the
   rolling 12-month window, grouped by vehicle, with same-item recurrence
   identified. Retries and duplicate submissions do not increase the count.
4. Open repair status contributes separately from historical recurrence and
   cannot be treated as resolved before a passing reinspection and closed
   handoff.
5. Risk bands retain their boundaries pending historical calibration; an
   unresolved failure/referral never displays Low Risk; no-history vehicles
   display Not Assessed.
6. Alerts include current schedule, checklist, repair referral, and repeat
   repair causes without duplicate alerts. An overdue alert is never
   downgraded below High.
7. The UI explains factors and alert causes, offers type/severity filtering,
   and preserves the non-certification disclaimer, live schedule counts,
   search, and read-only behavior.
8. Existing analytics access, data health, predictions, exports, and report
   behavior remain intact.

## Affected repositories

- `welinc-backend-vmms-analytics-ai`: source sync, risk factors, analytics
  response fields, and alert generation.
- `welinc-web-vmms`: vehicle matrix and priority alert explanation/filtering.

## Verification status

The Analytics and web changes are implemented. Builds and targeted checks pass;
live PostgreSQL/DuckDB integration and full CI remain outstanding. See
[verify.md](verify.md) for command results and remaining checks.
