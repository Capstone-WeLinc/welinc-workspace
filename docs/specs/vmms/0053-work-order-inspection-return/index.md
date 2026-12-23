# Module 4. Work orders and maintenance history

**Canonical module contract.** Source of truth: current VMMS repositories. The VMMS scope and earlier numbered slices are context and traceability, not proof of current behavior.

## Work-order execution and inspection

Mechanics act on assigned work orders. Execution checklist items use `Checked` or `Changed`; all required execution items must be addressed before submission. Chief Mechanic inspection items use `Pass`, `Failed`, or `Not Checked`. Approval follows the configured inspection and cost requirements.

A failed or unchecked inspection returns the affected items to the assigned Mechanic. Returned items restart in `Pending` with the specified previous notes and part details cleared. Other work and the ordered review history remain available. Resubmission returns the work to Chief Mechanic review.

## Maintenance logs and review

Completed work produces a retained maintenance log with its work-order relationship and supported parts, labor, completion, odometer, and attachment data. Work-order start time is persisted and shown where the web/mobile response models expose it.

Operations cannot directly edit or void persisted logs. Reasoned requests receive Admin review; approved maintenance edits use the one-time time-limited unlock, and approved voids retain the record while excluding it from active totals. Scheduled work that did not occur uses cancellation, not log voiding. API role and assignment guards remain authoritative.

## Current source areas

Core API: `maintenance-schedules`, `checklists`, `workflow-history`, audit, and attachment flows in `welinc-backend-vmms`. Web: `WorkOrders`, `ChecklistTemplates`, `MaintenanceLogs`, and `RequestsReviews`. Mobile: VMMS work-order, execution, inspection-return, and status screens.

## Acceptance boundary

Build/source checks do not establish interactive or device acceptance. Migration and runtime state remain recorded in the VMMS scope reconciliation.

This contract consolidates feature slices 0010, 0012, 0029, 0033, 0047, 0052, 0053, 0057, 0060, and 0067. [Rationale](rationale.md) preserves the original inspection-return decision.