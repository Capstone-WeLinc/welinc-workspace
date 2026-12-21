# Verify: BMS reconciles VMMMS Flow A changes · spec 0052

Tick an item only after the behavior has been tested. VMMMS and VRMS repositories must remain unchanged.

## Dispatch and integration

- [x] An A2 status event and an A3 deactivate/delete event reconcile only the assigned bookings inside the documented date window; deactivation/deletion covers every upcoming trip. Verified with the isolated PostgreSQL workflow and service tests for both lifecycle events.
- [x] A future `expectedBackAt` in the BMS vehicle dispatch profile is used when present; otherwise the next seven Manila calendar days are used.
- [x] Returning to Available, reassigning, or rescheduling clears only the VMMMS impact. These updates are stored separately from booking discrepancy and Job Order edit flags; no code path writes those flags.
- [x] Operations and Customer Support each receive one notification for a new impact; duplicate events and repeated reconciliation do not add duplicates.
- [x] A1 reconciliation bypasses the fleet-list cache, runs on startup, every 30 seconds, and daily at 02:00 Asia/Manila; a failed read records the error without applying stale data.
- [x] A1 `availabilityVersion` prevents a delayed older A2 event from replacing a newer snapshot.
- [x] Catch-up records the corrected-truck count for BMS Admin; a locked reconciliation is skipped while another replica owns the advisory lock.
- [x] Assignment returns the documented 409 code and reason for available lifecycle/status information, refuses an unknown/deleted 404 safely, and retains 503 behavior during VMMMS outages.

## BMS web

- [x] The availability page refreshes its visible vehicle page every five seconds, without a manual refresh or loss of filters/page, and stops polling while hidden or off the vehicle tab.
- [x] Affected booking and Job Order views display “Needs update” and the reason; unaffected booking rows do not.

## Documentation and validation

- [x] `bms-vmms-integration.md` and `fleet-api.md` describe the implemented BMS-only behavior and limitations accurately; the four selected Flow A items are complete, and no Flow B or VMMMS checklist items were changed.
- [x] Focused dispatch, booking API, and Flow A UI tests pass; BMS backend/web typecheck and build pass.
- [x] The Flow A migration applies in a fresh disposable BMS database. No existing BMS database, VMMMS/VRMS database, or container was migrated or changed.

## Test run notes

- BMS dispatch: 25 Jest suites, 221 tests passed; the package build and contract/timing tests also passed.
- BMS web: 5 session test files (25 tests) and 52 unit tests passed; typecheck and build passed.
- Flow A browser checks: all 4 passed, including visibility/off-tab polling and Admin, Customer Support, and Operations impact displays.
- Isolated PostgreSQL workflow: verified A1 startup reconciliation, expected-return window, A2 receipt/deduplication, A3 deactivation, notification outbox counts, clearing on Available, and failed-read state.
- Migration SQL: applied successfully in a new disposable database. The selected isolated workflow database and migration database are disposable test data; the existing BMS database was not changed.
- The full 31-test mocked UI suite had 11 failures in unrelated monthly-report and shared-session tests; all 4 Flow A browser tests passed in that run.
- Live VMMMS sender-to-BMS container testing was not performed. No VMMMS/VRMS code, database, or container was changed.

## Repair chain with the real VRMS and VMMMS (2026-12-20)

- [x] A repair opened in VRMS on an Available truck: VMMMS set Under Repair in about 20 seconds, BMS showed it within about a minute, the booking showed Needs Reschedule, its Job Order Pending, notifications were created, and assigning the truck was refused with 409 `VEHICLE_UNAVAILABLE`.
- [x] A repair opened on a truck already Under Maintenance, then cancelled: VMMMS and BMS went to Under Repair, then back to Under Maintenance (not Available).
- [x] BMS followed VMMMS in 20 to 60 seconds, not five: VMMMS sends its A2 queue once a minute and BMS's catch-up runs every 30 seconds. The integration doc now says "about a minute". Test data was restored from backups afterwards.
