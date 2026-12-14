# 0033. Maintenance log details and work order costing

**Status**: Approved; implementation updated, verification pending  
**Scope**: [Work orders, checklists, and maintenance history](../../../scope/vmms/index.md#4-work-orders-checklists-and-maintenance-history)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Replace the Maintenance Logs details modal with a full page, improve the Work Orders detail experience, and make itemized materials costing consistent across the VMMS backend, web, and mobile work order flows. Quantity is explicit: each material line total is quantity multiplied by its unit price. The total maintenance cost includes material and labor costs.

## Goals

- Let staff review the complete maintenance log and completed work order without a cramped modal.
- Make quantity, unit price, extended line cost, material subtotal, labor cost, and final total easy to distinguish.
- Calculate costs consistently when users save work and when VMMS displays, reports, and exports the completed work.
- Preserve existing role checks, assignment checks, maintenance-log locks, and edit audit behavior.

## Behavior

### Maintenance Log details page

- Replace the `View` modal on Maintenance Logs with a dedicated route at `/maintenance-logs/:logId`.
- The details page has a clear back-to-list action. Returning to the list restores the user's search, filters, sort, and page. Browser back/forward and direct links to a log work as expected.
- Present the complete record in readable sections: vehicle and work-order identity, schedule and assignment details, status and dates, checklist and execution progress, parts and attachments, itemized and aggregate costs, maintenance remarks, technician/signature details, and applicable review/audit state.
- Keep actions available to the same authorized roles and in the same valid states. In particular, do not bypass unlock approval, completed-log locks, cancellation/void rules, or edit audit history.
- Empty or unavailable optional details have an explicit label rather than disappearing or showing an implementation value.

### Work Orders UI/UX

- Keep list and detail views distinct, with consistent page headers, status, vehicle identity, and a predictable back-to-list action.
- Organize the detail view into scannable sections for vehicle/schedule context, assignment, checklist, execution, parts and attachments, costs, and completion/approval state.
- Separate editable work from read-only completed work. Keep role- and assignment-based actions visible only where they are valid; completed records remain locked unless the existing authorized unlock flow is used.
- Mechanics remain responsible for checklist photos and attachments. The assigned Chief Mechanic records part names, quantities, and **Unit price** during inspection; Mechanics do not edit those parts fields. Show the calculated **Line total** separately. The user cannot type a conflicting line total or aggregate total.
- Present a cost summary with material subtotal, labor, and total maintenance cost. Use the same labels and totals on web, mobile, printable/exported work-order records, and Maintenance Logs.
- Retain current checklist, attachment, signature, submit, approve/reject, cancellation, and PDF flows while improving hierarchy, spacing, and small-screen readability.

### Cost calculation

- For each recorded part line, calculate `lineTotal = round(quantity × unitPrice, 2)`.
- Calculate `partsCost = sum(lineTotal)` and `totalCost = round(partsCost + laborCost, 2)`.
- Apply the calculation to changed execution items and every item returned for rework, even when the mechanic resubmits a returned item as Checked. A quantity must be greater than zero; unit price and labor must be non-negative valid currency values. Reject invalid or incomplete cost data before final approval, with an item-specific message.
- VMMS backend owns the persisted canonical totals. Web and mobile calculate previews using the same rules and reconcile to the backend response after save/submit.
- The existing mobile payload's `quantity` and `materialCost` fields are interpreted as quantity and **unit price**. Mechanics submit the work checklist and its required photos without editing part names, quantities, or prices. The assigned Chief Mechanic enters those parts details during inspection and reviews the mechanic's photos. The backend ignores Mechanic writes to the parts fields, accepts their attachment writes, and requires complete valid parts details for changed items and every returned item before approval. A returned item's checked status does not remove it from cost validation or the subtotal. The web Work Orders view preserves its role policy and displays the quantity-based breakdown; it lets the assigned Chief Mechanic complete required details for returned items.
- Preserve peso values to two decimal places and use Philippine Peso formatting on visible totals and exports.

### Seed data

- Demo completed work orders store material subtotals calculated as the sum of `quantity × unitPrice` and total maintenance cost as material subtotal plus labor.
- Seeded completed records include checklist results in the execution and inspection progress fields consumed by web and mobile screens.
- The seed validates itemized material subtotals against fixture values so a unit-price/subtotal mismatch fails seeding.

## Acceptance criteria

1. Selecting `View` opens a full Maintenance Log page, not a modal; the route supports direct navigation and browser history.
2. Returning to Maintenance Logs restores the prior search, filters, sort, and pagination state.
3. The log page shows all available vehicle, schedule, checklist, execution, parts, attachment, cost, remarks, signature, and decision/audit details without exposing actions to unauthorized roles.
4. Existing log lock, unlock, void/cancel, and audit rules behave the same through the page as they do today.
5. Given quantity `4` and unit price `₱3,200`, the parts line is `₱12,800`. Material subtotal sums extended line totals; total maintenance cost adds labor exactly once.
6. VMMS mobile Mechanics submit with their existing Photos flow and no editable part name, quantity, or price fields. The assigned Chief Mechanic records part names, quantities, and unit prices during inspection, reviews mechanic-uploaded photos, and sees calculated line totals and the cost summary. Web review displays quantity, unit price, line total, and aggregate cost while preserving existing role permissions.
7. Backend validation rejects zero/negative quantities, negative or invalid prices, and invalid labor values. Mechanic part-detail writes do not alter stored parts; Chief Mechanic approval requires valid details for changed and returned items (even if returned items are Checked) and persists server-calculated totals rather than trusting client-supplied aggregates.
8. Work Order list/detail, Maintenance Logs, reports, and exports show consistent persisted totals; rounding to two decimal places is consistent.
9. Work Order details clearly distinguish editable in-progress work from locked completed work and preserve current role, assignment, approval, attachment, signature, and unlock rules.
10. The VMMS seed's completed samples have cost aggregates consistent with itemized quantities and include checklist execution and inspection results.
11. VMMS-only implementation changes stay in VMMS backend, VMMS web, the VMMS screens/flow in the shared mobile app, and VMMS-owned documentation. Do not change shared auth, gateway, portal, or another system's code.

## Affected repositories

- `welinc-backend-vmms`: canonical quantity-based validation/calculation, persisted totals, and consistent checklist/cost seed fixtures.
- `welinc-web-vmms`: Maintenance Log page/route, Work Orders detail/editor UX, and consistent cost displays, reports, and exports.
- `welinc-mobile-vrms_vmms`: VMMS work order quantity/unit-price labels, previews, totals, and PDF display. Keep VRMS behavior unchanged.
- No shared service or cross-system API changes are planned.

## Delivery status

Implemented in VMMS backend, web, and VMMS mobile work-order flows. The seed stores quantity-based material subtotals and completed checklist data. Existing backend/web production builds and mobile TypeScript checks predate the Chief Mechanic parts-ownership update; verification for this update is pending. Automated tests and interactive/browser/device verification were not run.
