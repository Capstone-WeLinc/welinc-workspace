# Module 6. Maintenance costing

**Canonical module contract.** Source of truth: current VMMS repositories. The VMMS scope and earlier numbered slices are context and traceability, not proof of current behavior.

## Cost data and permissions

Maintenance costing derives amounts from eligible completed and Chief Mechanic-approved VMMS maintenance records. It is separate from VRMS repair and fuel costs and contains no income or profit calculations. Admin and Operations have fleet-cost read access under API role checks; Admin owns threshold writes.

## Thresholds and analysis

Admin configures a positive fleet threshold and optional per-vehicle overrides. Each threshold stores a monthly or annual cadence. Existing thresholds use a monthly migration default; a vehicle without an override inherits the fleet amount and cadence. Threshold changes record previous and new values in the business audit.

Comparisons use full `Asia/Manila` calendar-month or calendar-year buckets for the effective threshold, while displayed reports remain bounded by selected dates. Recurring high cost requires three consecutive over-limit buckets at the configured cadence. Garage breakdowns reflect current vehicle assignment, not historical assignment.

The costing page exposes selected-period totals and vehicle detail with effective threshold and source. PDF and XLSX exports use the current filter and optional vehicle scope. Aggregate costing is not a mobile page; mobile may show individual submitted work cost under its existing permissions.

## Current source areas

Core API: `maintenance-costing` and audit. Web: `MaintenanceCosting`, Settings threshold panels, and costing export utilities.

## Acceptance boundary

Migration application, browser/export parity, and runtime audit acceptance remain separate from source implementation. See the scope reconciliation for current evidence.

This contract consolidates feature slices 0018, 0033, 0049, and 0059. [Rationale](rationale.md) records the threshold-cadence decision.