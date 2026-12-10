# Verification plan

## Acceptance checks

- [ ] Confirm the mobile Details form prefills the current vehicle odometer when no service reading is saved and shows helper text with the minimum allowed reading.
- [ ] Confirm mobile submission is blocked when the service odometer is blank or invalid and returns focus to Details with a clear message.
- [ ] Submit with a positive whole-number reading; confirm it is recorded as work-order evidence.
- [ ] Confirm zero, negative, fractional, and below-current readings are rejected when supplied, including by the mobile submit guard.
- [ ] Confirm the vehicle master odometer is unchanged after an entered-reading submission.
- [ ] Confirm the API still accepts an omitted service reading for existing callers.
- [x] Confirm the backend assignment and Chief Mechanic review checks remain in the submission/review paths.

## Checks run for the previous optional implementation

- Passed: `npm.cmd run build` in `welinc-backend-vmms`.
- Passed: `npx.cmd tsc --noEmit` in `welinc-mobile-vrms_vmms`.
- Passed: `git diff --check` in both changed repositories.
- Not run: automated tests.
- Pending: Expo Go/device acceptance and live API submission.

## Checks for the required mobile submission update

- Not run: TypeScript check or automated tests.
- Pending: Expo Go/device acceptance and live submission checks above.

