# 0049. Maintenance cost threshold overrides

**Status**: Implemented in backend and web code; automated, runtime, and database migration verification pending  
**Scope**: [Maintenance costing](../../../scope/vmms/index.md#6-maintenance-costing)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Keep one Admin-managed fleet threshold as the default and let Admin optionally
set a different high-cost threshold for an individual vehicle. A vehicle with
no override inherits the fleet threshold. Use the effective threshold for both
the high-cost flag and recurring-high-cost candidate calculation.

## Approved behavior

- Keep the existing global threshold and its API, settings-catalog entry, and
  audit path as the fleet default.
- Store at most one positive PHP threshold override per non-deleted vehicle.
  Setting an override replaces its prior amount; clearing it returns the
  vehicle to the fleet default.
- Preserve the existing strict comparison: a cost is flagged only when it is
  greater than the effective threshold. Apply the effective threshold to both
  selected-period total cost and each of the three consecutive monthly totals
  used by the recurring candidate rule.
- Return the fleet threshold, per-vehicle effective threshold, and whether the
  effective value comes from a vehicle override, fleet default, or no
  configured threshold. Preserve existing top-level `threshold` response
  meaning as the fleet default.
- Include the effective threshold and source in vehicle costing rows and
  XLSX exports so a flag can be explained from the report.
- Add Admin-only API operations to list the fleet threshold and all
  non-deleted vehicles with their optional overrides, set an override, and
  clear an override. Keep Admin/Operations costing reads and existing
  Admin-only global threshold updates.
- Audit override set and clear actions with actor, vehicle ID and plate
  snapshot, previous value, new value when set, action, and timestamp. Keep
  audit records append-only.
- In Admin Settings, retain the global threshold as the default and add a
  searchable vehicle override section. Show inherited versus overridden
  values, allow setting a positive amount with up to two decimals, and provide
  an explicit action to return a vehicle to the fleet default.
- Keep threshold administration in Settings. The Maintenance Costing report
  becomes read-only and links Admins to Settings for threshold changes.
- Do not change maintenance intervals, schedules, vehicle defaults, eligible
  completed-work records, cost visibility, or data from VRMS/BMS.

## UI behavior

- Explain that an override affects only that vehicle; other vehicles continue
  using the fleet default.
- Show the fleet default once, with its current PHP amount and update state.
- List vehicles in a compact, searchable table with plate, model, effective
  threshold/source, and an edit/reset action. Include inactive but non-deleted
  vehicles because they remain in costing reports.
- Keep row editing local until Save; Reset requires an explicit action and
  immediately restores inheritance after successful API confirmation.
- Preserve entered drafts on request failure, disable only the row being
  saved, announce success/errors, and show loading, empty, and no-search-match
  states.

## Data, migration, and security

- Add a relational per-vehicle override table with a unique vehicle reference,
  positive `DECIMAL(12,2)` threshold, updater, and update timestamp.
- Add a separate append-only vehicle-override audit table with a plate
  snapshot and set/clear action. Protect it with the existing VMMS append-only
  trigger.
- Do not alter or duplicate the global threshold row or its audit history.
- Enforce positive values with at most two decimal places in DTO validation
  and database constraints. Reject unknown properties and vehicles that are
  missing or soft-deleted.
- All override read/write endpoints are Admin-only. Costing data remains
  Admin/Operations-only and does not disclose updater identities.

## Affected repositories

- `welinc-backend-vmms`: schema, additive migration, threshold administration
  endpoints, effective threshold calculation, costing rows, export columns,
  and append-only audit.
- `welinc-web-vmms`: Admin Settings UI/API client and read-only threshold
  context on the costing report.
- VMMS-owned specification and scope reconciliation.

## Acceptance criteria

1. With no fleet or vehicle threshold, high-cost and recurring flags remain
   inactive.
2. Without an override, a vehicle uses the global threshold; a set override
   affects only that vehicle; clearing it restores the global threshold.
3. Equality does not trigger a high-cost or recurring flag; values above the
   effective threshold do.
4. The costing response and XLSX identify each truck's effective threshold
   and whether it is inherited, overridden, or unconfigured.
5. Admin can search vehicles, set an override, and restore the fleet default
   from Settings. Failed saves retain the draft and report an actionable error.
6. Only Admin can list or mutate vehicle overrides. Admin/Operations retain
   costing report access; existing global settings and audit behavior remain
   compatible.
7. Set and clear actions produce append-only audit records with actor and
   vehicle snapshot. Existing global audit records remain intact.
8. Maintenance-costing totals, eligible records, period semantics, permissions,
   and unrelated maintenance defaults remain unchanged.

