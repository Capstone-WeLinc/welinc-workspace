> Historical decision record. The current contract is [Module 4](../0053-work-order-inspection-return/index.md), based on VMMS repository behavior.

# Rationale

Decision record for [index.md](index.md).

## Context

Maintenance Logs currently opens details in a modal, while Work Orders already uses a full detail view. The modal has limited room for the vehicle, schedule, execution, parts, attachments, costs, and audit context needed to review a completed log.

VMMS mobile captures a quantity and a material cost for each part. The completed demo fixture stored the per-unit amount as its entire materials subtotal, so the UI showed a ₱12,800 line beside a ₱3,200 subtotal and calculated a ₱4,400 total. For quantity 4 at ₱3,200 per unit and ₱1,200 labor, the fixture must store ₱12,800 materials and ₱14,000 total. The completed sample also needs execution and inspection checklist results in the progress fields consumed by the clients.

## Decisions

- Use a dedicated Maintenance Log detail route and follow the full-page Work Order pattern. A route makes the record linkable and allows browser navigation; list state must be restored on return.
- Treat each part amount as a unit price and compute an extended line total from quantity. The assigned Chief Mechanic records part names, quantities, and prices during inspection. Mechanics continue to upload checklist photos and attachments.
- Keep part-name, quantity, and price writes restricted to the assigned Chief Mechanic in the backend. Mechanic submissions may omit parts details, but retain their attachment writes; approval requires complete valid parts details and required photos for changed items and all returned items, including returned items resubmitted as Checked.
- Include returned item IDs in the Chief Mechanic's cost review and subtotal. The return reason, rather than the mechanic's Checked/Changed selection, determines whether a returned item needs parts and cost details.
- Keep the backend as the source of persisted totals. Client previews improve feedback but do not authorize clients to set aggregate parts or total costs.
- Include Work Orders UX improvements in the same slice so web and mobile entry, completed details, Maintenance Logs, exports, and cost reporting use one visible breakdown.
- Keep demo records trustworthy at creation time: validate seeded material subtotals against quantity multiplied by unit price, persist the matching total, and provide completed checklist execution and inspection data.
- Reuse the current role guards, work-order assignment rules, log locking/unlocking, void/cancellation, audit, attachment, and signature flows.
- Limit implementation to VMMS-owned backend/web code, VMMS screens in the shared mobile app, and VMMS-owned documents. Shared auth, portal, gateway, and non-VMMS systems are outside scope.

## Alternatives considered

- **Keep material cost as a line total**: rejected for new entry because the mobile flow already records quantity independently and the user expects the entered price to be multiplied. It also leaves the current label ambiguous.
- **Only enlarge the modal**: rejected because the request is to review all details like a Work Order, and a modal remains cramped and cannot be linked or navigated as a page.
