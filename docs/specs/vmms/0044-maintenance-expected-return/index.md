# 0044: Maintenance expected return

**Status:** VMMS implementation drafted; cross-system contract work remains pending partner review and verification.

## Goal

Show an operational expected return date for a vehicle while a maintenance work order is active. Keep the estimate attached to its work order so it is traceable and clears from the vehicle view when the work is no longer active.

## Contract

- Derive the optional date-only `expectedReturnDate` from the maintenance due date source: use `targetDueDate` for time-based schedules and the existing odometer prediction's `estimatedDueDate` for odometer-based schedules.
- Do not ask Operations to enter a second date. If an odometer estimate is unavailable, leave the return date unknown; BMS holds only the maintenance start date rather than inventing an outage window.
- Keep a saved odometer estimate if a later edit with the same vehicle and due odometer cannot produce a refreshed prediction. Status transitions do not clear the estimate.
- Prefer the saved estimate in the scheduling table across Due, Overdue, and In Progress; use a live prediction only when no saved estimate exists.
- Treat this value as the return-date estimate for VMMS vehicle availability and BMS holds. The BMS hold includes the return date, following the existing VRMS/BMS convention that trips on that date are still affected.
- The vehicle overview derives its expected return from active maintenance work orders. If more than one active order exists, use the latest known date only when every active order has a date; otherwise show **Not estimated**. Show the blocking work order reference when available.
- Keep the derived estimate on the work order as history after completion or cancellation, but do not show it as the vehicle's current return date.
- Show the estimate on the VMMS vehicle overview and work-order details. Keep schedule due-date labels clear about their source.
- Do not change BMS or VRMS repositories, shared auth, or their data contracts in this slice. The BMS Flow B connection and the VRMS-to-VMMS return-date contract require partner-owned follow-up before cross-system delivery.

## Acceptance criteria

- [x] Time-based schedules use their due date as the expected return date; odometer-based schedules use the prediction estimate when one is available.
- [x] The return date is read-only in the schedule form, and an unavailable odometer estimate remains unknown.
- [x] Editing an unchanged odometer schedule preserves its saved estimate when a refreshed prediction is unavailable.
- [x] The scheduling table displays the saved odometer estimate across status transitions.
- [x] Vehicle details show the estimate only while qualifying maintenance work is active; unknown or conflicting active estimates show **Not estimated**. An active VRMS repair remains the governing vehicle availability status.
- [x] Work-order details show the vehicle return estimate.
- [x] Mechanics can see the estimate on their VMMS mobile work-order detail without gaining permission to edit it.
- [x] Schedule due-date calculations and recurrence behavior do not use the expected return date.
- [x] BMS/VRMS follow-up contract needs are recorded and remain clearly pending.

## Related files

- [Rationale](rationale.md)
- [Verification](verify.md)
