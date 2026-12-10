# 0051. Required service odometer on mobile submission

**Status**: Implemented; Expo Go/device acceptance pending  
**Scope**: [Work orders, checklists, and maintenance history](../../../scope/vmms/index.md#4-work-orders-checklists-and-maintenance-history)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Mechanics must enter an odometer reading at service before submitting completed work for Chief Mechanic review. The API continues to accept an omitted reading for compatibility with other existing callers. An entered value is validated and recorded as work-order evidence; it does not update the vehicle's master odometer.

## Behavior

- The mobile work-order form displays a red required-field asterisk and prefills the current vehicle odometer when no service reading is saved; it does not prefill the schedule reference reading.
- A mechanic cannot submit completed work for review until a positive whole-number service odometer is entered.
- The form explains the current vehicle reading and blocks submission when the service reading is below that reading.
- The API continues to accept a missing service odometer for compatibility; if a value is supplied, it must be a positive whole number and cannot be lower than the latest recorded vehicle reading.
- The API omits the service reading from the maintenance log when it is absent. It skips reading comparison and vehicle lookup that exist only to validate an entered service reading.
- Existing assignment, checklist, maintenance-class, work-description, material-cost, and role validations remain in force.
- Work-order readings remain evidence and do not write to the vehicle master odometer.

## Acceptance criteria

1. The mobile Details form marks the service odometer as required with a red asterisk.
2. Opening a schedule with no service reading displays a blank field rather than the schedule's odometer reference.
3. A mechanic cannot submit completed work while the service odometer is blank or invalid; the Details step opens with a clear message.
4. A provided reading must be a positive whole number and cannot be below the latest vehicle reading.
5. Work-order readings remain evidence and do not change the vehicle master odometer.
6. Work-order assignment, checklist, costing, and Chief Mechanic review rules remain unchanged.

## Affected repositories

- `welinc-mobile-vrms_vmms`: keep the field blank when no service reading is saved and require a valid value before mechanic submission.
- `welinc-backend-vmms`: keep accepting omitted readings for compatibility and conditionally validate/persist an entered value.
- No shared service or cross-system API changes are planned.

## Delivery status

The mobile required marker and submission guard are implemented. This update's TypeScript check and automated tests were not run. Expo Go/device acceptance remains pending; the backend contract is unchanged.

