# 0052. Maintenance work-order status tabs

**Status**: Implemented; Expo Go/device acceptance pending  
**Scope**: [Work orders, checklists, and maintenance history](../../../scope/vmms/index.md#4-work-orders-checklists-and-maintenance-history)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Add status tabs to the mobile Maintenance work-order list so staff can switch between work-order states quickly.

## Behavior

- The status tabs appear in this order: **All**, **Overdue**, **In-progress**, **Due**, **Pending**, **Done**, **Completed**, **Returned**. â€œAllâ€ is the default so the existing list remains complete on entry.
- Selecting a status tab filters the list to that status while preserving other active filters.
- â€œDoneâ€ means submitted and waiting for Chief Mechanic review, including the legacy `For Verification` status. â€œCompletedâ€ means Chief Mechanic-approved work.
- â€œReturnedâ€ groups work orders rejected by the Chief Mechanic or sent back for repair.
- `Overdue` remains separate from `In-progress`, including work that became overdue while in progress.
- Existing Chief Mechanic â€œNeeds reviewâ€ and â€œAll supervisedâ€ tabs remain available; status tabs filter the currently selected Chief Mechanic list.
- Status tabs are horizontally scrollable on small screens and expose selected state to accessibility services.
- Existing dashboard deep-link status filters and filter-sheet status options continue to work.
- The tabs do not change role assignment, work-order visibility, or status transitions.

## Acceptance criteria

1. Mobile Maintenance shows the requested status tabs in the specified order, with â€œAllâ€ before them as the unfiltered default and â€œReturnedâ€ after â€œCompletedâ€.
2. Selecting a status tab filters the visible list without resetting maintenance type, priority, mechanic, or Chief Mechanic queue selection.
3. â€œDoneâ€ shows work awaiting Chief Mechanic review; â€œCompletedâ€ shows approved and closed work.
4. â€œOverdueâ€ and â€œIn-progressâ€ are mutually exclusive tab results.
5. The status tabs remain usable at narrow phone widths and announce the selected tab accessibly.
6. All existing role and assignment restrictions remain unchanged.

## Affected repositories

- `welinc-mobile-vrms_vmms`: status tab presentation and work-order status filtering only.
- No API or shared-service changes are planned.

## Delivery status

Implementation is complete. The mobile TypeScript check, diff check, and Impeccable detector pass. Expo Go/device acceptance remains pending.

