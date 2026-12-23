> Historical decision record. The current contract is [Module 6](../0018-maintenance-costing-exports-and-analysis/index.md), based on VMMS repository behavior.

# Rationale — 0049 Maintenance cost threshold overrides

## Context

Maintenance Costing currently applies one Admin-configured threshold to every
vehicle. The user requested an optional per-vehicle threshold. The existing
global threshold remains useful as the fleet policy and needs to remain the
default when no exception is configured.

## Decision

Use a fleet default with sparse per-vehicle overrides. Keep the existing global
settings-catalog source of truth. Store overrides in a separate relational
table and audit set/clear actions independently, so the global setting and
audit contract remain unchanged.

Admin manages both the global value and per-vehicle exceptions in Settings.
Maintenance Costing remains a read-only report and shows each truck's
effective threshold so users can understand why a flag appears.

## Alternatives considered

### Give every vehicle its own mandatory threshold

Rejected because it duplicates the global value across the fleet, creates
more maintenance work, and makes future global policy changes ambiguous.

### Put overrides in generic maintenance defaults

Rejected because checklist intervals and service triggers are operational
maintenance data, while this threshold is a costing flag policy.

### Reuse the global audit table for overrides

Rejected because vehicle identity and clearing an override have different
semantics, and changing the existing audit schema would make the global audit
contract harder to interpret. A separate append-only audit keeps each scope
clear.

## Tradeoffs

- Sparse overrides make the default easy to reason about and avoid configuring
  every vehicle.
- A per-vehicle override can remain configured while a vehicle is inactive;
  inactive vehicles still appear in costing reports. Soft deletion prevents
  new changes and preserves existing audit history.
- The effective threshold must be included in report rows and exports; a flag
  without its comparison threshold would be difficult to explain.

