> Historical decision record. The current contract is [Module 2](../0003-operations-odometer-ownership/index.md), based on VMMS repository behavior.

# Rationale

## Context

The mobile work-order Details form starts blank when no service reading is saved, and the API accepts an omitted reading for compatibility. Requiring the value at mobile submission ensures each completed work order submitted by a mechanic includes the service reading while preserving the API's existing caller compatibility. The reading remains work-order evidence and does not update the vehicle master odometer.

## Options considered

1. Keep requiring the field. This blocks valid work submission when a mechanic cannot obtain a reading.
2. Make the field optional while validating any value that is supplied. This supports submission without a reading and preserves useful evidence when a reading is available.

## Previous decision (2026-12-04)

Choose option 2. The field is optional from mobile through the VMMS API. The API validates and compares an entered reading as before, but skips those checks when the value is absent. Missing values are not replaced with schedule reference readings and do not change the vehicle master odometer.

## Decision record

- Approved by the user's request on 2026-12-04.

## Current decision (2026-12-05)

Require the service odometer in the mobile Details form before a mechanic submits completed work for Chief Mechanic review. The mobile app must show a red asterisk and block submission when the value is missing or invalid. Keep the API's acceptance of an omitted reading for compatibility with existing callers. Supplied readings remain validated and do not update the vehicle master odometer.

- Approved by the user's request on 2026-12-05.
- This changes mobile submission behavior only; it does not change the API contract, shared auth, gateway, or another system's contract.

## Current decision (2026-12-09)

Prefill the mobile service odometer field from the vehicle's current master odometer when no service reading has been saved. Show helper text with the current value and state that the mechanic must enter that value or a higher one. Block mobile submission when the entered value is below the current vehicle reading. Preserve a previously saved service reading, and keep work-order readings as evidence that do not update the vehicle master odometer.

- Approved by the user's request on 2026-12-09.

