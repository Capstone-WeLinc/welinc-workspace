# Verify: BMS reconciles VMMS Flow A changes · spec 0052

Tick an item only after the behavior has been tested. VMMS and VRMS repositories must remain unchanged.

## Dispatch and integration

- [ ] An A2 status event and an A3 deactivate/delete event reconcile only the assigned bookings inside the documented date window; deactivation/deletion covers every upcoming trip.
- [ ] A future `expectedBackAt` in the BMS vehicle dispatch profile is used when present; otherwise the next seven Manila calendar days are used.
- [ ] Returning to Available, reassigning, or rescheduling clears only the VMMS impact and preserves discrepancy/edit flags.
- [ ] Operations and Customer Support each receive one notification for a new impact; duplicate events and repeated reconciliation do not add duplicates.
- [ ] A1 reconciliation is uncached, runs on startup, every 30 seconds, and daily at 02:00 Asia/Manila; it retries after a failed read without applying stale data.
- [ ] A1 `availabilityVersion` prevents a delayed older A2 event from replacing a newer snapshot.
- [ ] Catch-up records the corrected-truck count for BMS Admin; concurrent replicas do not run the same reconciliation simultaneously.
- [ ] Assignment returns the documented 409 code and reason for available lifecycle/status information, refuses an unknown/deleted 404 safely, and retains 503 behavior during VMMS outages.

## BMS web

- [ ] The availability page refreshes its visible vehicle page every five seconds, without a manual refresh or loss of filters/page, and stops polling while hidden or off the vehicle tab.
- [ ] Affected booking and Job Order views display “Needs update” and the reason/window; unaffected rows do not.

## Documentation and validation

- [ ] `bms-vmms-integration.md` and `fleet-api.md` describe the implemented BMS-only behavior and limitations accurately; only the four selected Flow A items are marked complete.
- [ ] Focused dispatch, booking API, and UI tests pass; BMS backend/web typecheck and build pass.
- [ ] Required BMS migrations apply to the BMS databases; no VMMS/VRMS database or container is changed.
