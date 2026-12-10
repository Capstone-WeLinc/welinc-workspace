# Verification plan

## Acceptance checks

- [ ] Confirm Maintenance renders All, Overdue, In-progress, Due, Pending, Done, Completed, Returned in order.
- [ ] Confirm status selection filters only the list and retains other filter and Chief Mechanic queue state.
- [ ] Confirm Done includes submitted `Done` and legacy `For Verification` records awaiting review.
- [ ] Confirm Completed contains approved work and no Done record appears in both tabs.
- [ ] Confirm Returned contains rejected and for-repair work orders.
- [ ] Confirm an overdue order does not appear in In-progress, including orders that were previously in progress.
- [ ] Confirm Dashboard deep-link filters, filter-sheet statuses, and role-specific work-order visibility still work.
- [ ] Confirm the tabs scroll horizontally and selected accessibility state is announced on a narrow phone.

## Checks run

- Passed: `npx.cmd tsc --noEmit` in `welinc-mobile-vrms_vmms`.
- Passed: `git diff --check` in `welinc-mobile-vrms_vmms`.
- Passed: Impeccable detector on `screens/WorkOrderScreen.tsx` (no findings).
- Not run: automated tests.
- Pending: Expo Go/device interaction and visual acceptance.

