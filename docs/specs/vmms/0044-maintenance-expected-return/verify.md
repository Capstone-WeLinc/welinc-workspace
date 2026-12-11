# Verification

## Implemented, not yet verified

- [x] Database migration adds the nullable work-order expected return date.
- [x] API derives the field from time-based/manual target due dates or saves the odometer prediction date, without changing schedule due-date or recurrence behavior.
- [x] Vehicle details derive the active maintenance return consistently, including unknown estimates and multiple active orders.
- [x] Web schedule form shows the return estimate as read-only and uses the same date in the BMS preview and schedule write.
- [x] VMMS mobile mechanics can view the estimate.

## Acceptance and integration

- [ ] Manually verify time-based and manual return dates follow Due Date, and odometer-based return dates follow the current estimate.
- [ ] Manually verify the return estimate is read-only and shows **Not estimated** when odometer history cannot produce a date.
- [ ] Manually verify a saved odometer estimate remains after the schedule becomes Due, Overdue, or In Progress when the vehicle and due odometer are unchanged.
- [ ] Manually verify the scheduling table prefers a refreshed live prediction, falls back to the saved last estimate when prediction is unavailable, and labels the fallback clearly across Due, Overdue, and In Progress.
- [ ] Manually verify the calendar places odometer schedules on the live or saved estimate date, visibly labels each as **Estimate** or **Last estimate**, updates the date when a newer prediction is available, and leaves schedules without either date off the grid.
- [ ] Manually verify changing the vehicle or due odometer does not retain an estimate for the previous inputs.
- [ ] Manually verify the vehicle summary stops showing the estimate after maintenance completes or is cancelled.
- [ ] Partner BMS Flow B routes exercised with a real VMMS token after auth scopes are granted.
- [ ] Partner-approved completion/early-release behavior verified in BMS.
- [ ] Partner-approved VRMS expected-return field delivered to VMMS and verified end to end.

No runtime or partner integration checks have been run for this spec yet.
