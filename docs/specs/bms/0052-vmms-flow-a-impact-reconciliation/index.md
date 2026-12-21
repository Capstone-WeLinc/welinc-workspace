# BMS reconciles VMMMS fleet changes with assigned work

Status: implemented and verified as recorded in [verify.md](verify.md). This BMS-only change covers the four Flow A items selected in [bms-vmms-integration.md](../../../integration/bms-vmms-integration.md).

## Scope

Changes are limited to `welinc-backend-bms`, `welinc-web-bms`, and BMS-specific documentation in `welinc-workspace`. No files in VMMMS or VRMS repositories are changed. Flow B and Flow C are out of scope.

## Behavior

- When a truck becomes unavailable, flag only upcoming assigned bookings within the smallest date window available to BMS: before a future `expectedBackAt` in the BMS vehicle dispatch profile, or the next seven Manila calendar days when no future return date is known. A deactivated or deleted truck affects every upcoming assigned trip.
- Store a VMMMS-owned impact separately from the booking discrepancy flag and the Job Order's existing edit flag. Show the resulting “Needs update” state on affected bookings and Job Orders.
- Notify Operations and Customer Support once when work becomes affected. Repeated events and reconciliation runs do not duplicate notices. Clear only the VMMMS impact when the work is reassigned/rescheduled or the truck becomes Available.
- Refuse every unassignable truck with 409 `VEHICLE_UNAVAILABLE`; preserve 503 `FLEET_UNAVAILABLE` when a fresh VMMMS read fails. Use remembered A3 lifecycle events for a specific retired/deleted explanation; use a safe generic message when VMMMS's 404 cannot distinguish them.
- Reconcile against an uncached VMMMS A1 fleet list on startup, every 30 seconds, and daily at 02:00 Asia/Manila. The BMS-side poll compensates for missed A2 events without modifying VMMMS. A failed read changes no fleet or impact state and is retried.
- Refresh the visible BMS availability page every five seconds without resetting its filters or page. Record catch-up results and the number of trucks corrected for BMS Admin.

The A1 `availabilityVersion` is the version fence when reconciling snapshots, so a delayed A2 event cannot overwrite a newer fleet read. VMMMS does not currently provide maintenance dates through this Flow A integration; when no future `expectedBackAt` exists in the BMS profile, the seven-day window applies. Flow B/C date sources remain out of scope.
