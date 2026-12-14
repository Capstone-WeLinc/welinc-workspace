# Verify: maintenance log details and work order costing

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

Steps derived from [index.md](index.md). Build/type checks are recorded below; behavioral checks remain pending because automated tests and interactive verification were not run.

## Checks run

- [x] `welinc-backend-vmms`: `npm run build`.
- [x] `welinc-web-vmms`: `npm run build` (`tsc -b && vite build`).
- [x] `welinc-mobile-vrms_vmms`: `npx tsc --noEmit`.
- [ ] Run the focused backend/web/mobile behavioral suites with local saved,
      submitted, approved, and rejected work-order fixtures.

## Backend

- [ ] Validate quantity, unit price, and labor boundaries, including invalid, blank, zero, and negative values.
- [ ] Submit changed items with different quantities and prices; verify each extended line, parts subtotal, and total with labor are rounded to two decimals and persisted consistently.
- [ ] Verify Mechanic progress cannot create or change part names, quantities, or prices, including a forged API payload; verify only the assigned Chief Mechanic can edit these fields during review.
- [ ] Verify assigned Mechanics can still upload and remove checklist photos/attachments, and Chief inspection displays those attachments as review evidence.
- [ ] Verify Chief Mechanic approval is blocked until every changed item has complete valid parts details and required photos, then persists server-calculated totals.
- [ ] Verify server totals ignore/reject conflicting client aggregate totals.
- [ ] Verify work-order update, submit, approval/rejection, and authorized maintenance-log edit preserve role, assignment, lock, and audit rules.
- [ ] Inspect the seeded completed quantity-four example; verify the line and materials subtotal are ₱12,800, labor is ₱1,200, total is ₱14,000, and checklist execution/inspection results are populated.

## Web

- [ ] Open a Maintenance Log from the list and verify it navigates to a direct-linkable full page rather than a modal.
- [ ] Use a local router/history test to verify Back restores search, filter,
      sort, and pagination state.
- [ ] Verify all available log sections, optional/empty values, role-based actions, attachments, and decision/audit context.
- [ ] Verify Work Orders web displays quantity and unit price, the calculated line total, and labor/material/overall summary; the assigned Chief Mechanic can enter required part details for returned Checked items.
- [ ] Verify completed records are read-only unless the existing unlock flow authorizes an edit.
- [ ] Compare list, details, Maintenance Logs, reports, PDF, and spreadsheet totals for the same completed work order.

## Mobile

- [ ] Verify Mechanics retain the Photos flow but have no editable part name, quantity, or price fields; the assigned Chief Mechanic records those details for changed or returned items, including Checked returns, and sees mechanic-uploaded photos, line totals, and the cost summary.
- [ ] Verify submit validation and backend reconciliation on a work order with quantity greater than one.
- [ ] Verify completed VMMS work order details and exported PDF use the same line totals and aggregate totals.
- [ ] Confirm VRMS mobile screens and behavior are unchanged.

## Runtime and data

- [ ] Verify Operations/Admin and mechanic role behavior with local web/mobile
      role fixtures and mocked API authorization responses.
