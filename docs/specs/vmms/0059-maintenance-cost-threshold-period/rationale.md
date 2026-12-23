> Historical decision record. The current contract is [Module 6](../0018-maintenance-costing-exports-and-analysis/index.md), based on VMMS repository behavior.

# Rationale

## Context

VMMS stores a single fleet maintenance cost threshold and optional per-vehicle
amount overrides. The threshold has no time basis, while costing reports can
show monthly, annual, custom, and all-time ranges. Comparing the same amount to
any selected range makes its meaning change with the report filter.

## Options considered

1. Add one global cadence shared by the fleet default and every vehicle
   override.
2. Store cadence with each threshold amount, allowing overrides to use a
   different monthly or annual limit.

## Decision

Choose option 2. A vehicle override represents a complete replacement for the
fleet default, so its time basis must be independently stored and inherited
with the amount when no override exists.

Evaluate limits over full Manila calendar buckets matching the selected
cadence. Keep displayed report totals date-bounded and separate from threshold
evaluation. This preserves a stable meaning for a monthly or annual amount
even when a user is viewing a shorter or longer report range. Three consecutive
over-limit buckets continue to represent recurring high cost; the bucket
length follows the configured cadence.

Use `MONTHLY` as the migration and compatibility default to preserve current
threshold behavior. Keep cadence optional for older API clients, preserving
an existing setting's cadence on amount-only updates.

## Decision record

- The user requested a monthly/annual option for high-cost thresholds.
- Threshold values already have fleet-default and vehicle-override ownership;
  cadence follows that same ownership and override precedence.
- Threshold writes are Admin-only and already audited. Cadence is added to the
  same audit record so changes are attributable and reviewable.
- This is a VMMS web/API contract; it does not change BMS or VRMS integration.
