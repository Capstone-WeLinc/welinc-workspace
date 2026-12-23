# Module 7. Reports and fleet dashboard

**Canonical module contract.** Source of truth: current VMMS repositories. The VMMS scope and earlier numbered slices are context and traceability, not proof of current behavior.

## Dashboard

The dashboard separates current operational state from period activity. It provides supported Manila date filters, actionable queues, current status/workload summaries, recent work, and refresh/loading/error/last-updated states. Queue items link to the relevant workflow where a route exists.

Some period metrics use recorded dates because the source record does not have a dedicated completion timestamp. No response-time SLA or real-time accuracy claim is made without measured runtime evidence.

## Management reports

Maintenance reports cover supported upcoming and completed maintenance records. Fuel reports cover fill-ups, cost, efficiency, and anomaly context while excluding voided records. Filters and exports are limited to each report's implemented controls; exports use filtered report data and formats supported by that page.

Scheduled daily/monthly summaries run on Manila-time schedules and notify management recipients. Report costs use Philippine Peso and do not include income/profit. Fuel report export actions are recorded in the fuel audit path; general report/dashboard page-view audit coverage is not claimed as complete.

## Current source areas

Core API: `reports`, scheduled report service, fuel, and maintenance-costing reads. Web: `Dashboard`, `MaintenanceReports`, and `FuelReports`.

## Acceptance boundary

Source-to-report accuracy, full print/PDF parity, response-time targets, and broad audit coverage require separate evidence. See [VMMS scope](../../../scope/vmms/index.md).

This contract consolidates feature slices 0015, 0019, 0020, and 0035. [Rationale](rationale.md) records dashboard/report decisions.