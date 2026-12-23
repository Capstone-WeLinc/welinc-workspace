# VMMS specifications

The numbered VMMS spec folders remain in place for existing references. Eight
numbered specs are the canonical module contracts; other numbered `index.md`
pages point to the applicable module. Rationale files remain as historical
decision records. VMMS `verify.md` files and the local verification guide have
been removed.

For current behavior, the source of truth is the current VMMS-owned project:
core backend, analytics backend, web, and VMMS mobile surfaces. The module
contracts below summarize the behavior present in those repositories and name
the relevant source areas. They do not turn a draft, an old decision, or an
unaccepted partner flow into a current feature.

| Module | Canonical numbered spec | Repository areas |
|---:|---|---|
| 1. Identity, access, and administration | [0040](0040-admin-operations-page-access/index.md) | Core auth/session, config, settings, audit; web access and admin pages |
| 2. Fleet records and availability | [0003](0003-operations-odometer-ownership/index.md) | Vehicles, garages, providers, odometers, status and fleet APIs |
| 3. Maintenance planning and schedules | [0008](0008-maintenance-status-lifecycle/index.md) | Schedule lifecycle, due evaluation, extensions, holds, predictions |
| 4. Work orders and maintenance history | [0053](0053-work-order-inspection-return/index.md) | Checklists, inspection, logs, review, workflow history |
| 5. Fuel operations | [0005](0005-fuel-receipt-scanning/index.md) | Fuel entries, imports, receipt review, anomalies and efficiency |
| 6. Maintenance costing | [0018](0018-maintenance-costing-exports-and-analysis/index.md) | Costing API, thresholds, audit, costing views and exports |
| 7. Reports and fleet dashboard | [0015](0015-fleet-dashboard-enhancement/index.md) | Dashboard, maintenance reports, fuel reports and scheduled summaries |
| 8. Analytics, mobile, and integrations | [0021](0021-analytics-data-readiness-and-ai-evidence/index.md) | Analytics service, VMMS mobile flows, notifications and partner APIs |

[VMMS scope and requirements reconciliation](../../scope/vmms/index.md) maps
these modules to the supplied BRD/RTM. Its RTM execution statuses remain the
project-owner-supplied values and must not be inferred from code presence.
Shared Auth, Portal, Gateway, BMS, and VRMS contracts remain in their owning
repositories and suite documentation.

