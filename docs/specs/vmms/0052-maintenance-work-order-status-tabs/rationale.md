> Historical decision record. The current contract is [Module 4](../0053-work-order-inspection-return/index.md), based on VMMS repository behavior.

# Rationale

## Context

Mobile Maintenance currently puts status choices in a filter sheet. Mechanics and Chief Mechanics must open the sheet repeatedly to move between lifecycle queues. Chief Mechanics also have a separate queue-scope switch between work needing review and all supervised work.

## Options considered

1. Keep status in the filter sheet. This adds repeated steps for a common queue change.
2. Add ordered status tabs and keep the existing filter sheet and Chief Mechanic queue switch. This makes status changes direct without removing less common filters or changing review scope.

## Decision

Choose option 2. â€œAllâ€ is the default tab to preserve the complete list on entry. The requested categories follow in order, with Returned appended after Completed. â€œDoneâ€ and â€œCompletedâ€ remain distinct: Done is submitted and awaiting Chief Mechanic review; Completed is approved and closed. Returned groups rejected and for-repair work. Overdue orders are not duplicated in the In-progress category.

## Decision record

- The user requested the status order and confirmed that Done and Completed should remain distinct on 2026-12-04.
- This is a mobile presentation/filtering change; there are no API or role-permission changes.

