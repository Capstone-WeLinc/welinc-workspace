# Verify: extension request cancellation and mobile due odometer

## Acceptance checks

- [ ] Assigned Mechanic sees a cancel action on their own pending request; confirmation is required.
- [ ] Cancellation succeeds only for the assigned request creator and a pending request.
- [ ] Cancelled requests remain in history with a cancellation audit event and do not change schedule dates or status.
- [ ] Cancelled requests free the pending slot but remain included in the two-request lifetime limit.
- [ ] Mobile history shows cancellation status and hides the action for other users or reviewed requests.
- [ ] Mobile schedule details show one canonical `Due odometer (km)` row and omit odometer reading, interval, and buffer distance.
- [ ] Manual schedules without an odometer due target do not show an odometer due row.
- [ ] Time-triggered work orders show the canonical `Due date` from synchronized VMMS schedule data.
- [ ] Extension calendar opens to the current Manila month and permits selecting today or later; submission rejects dates on/before the current due date.

## Implementation status

- Implemented: assigned-requester cancellation, retained `CANCELLED` state,
  cancellation audit event, and mobile confirmation flow.
- Implemented: due-odometer details row replacing odometer reading, interval,
  and buffer distance.

## Verification status

- Passed: mobile TypeScript check and VMMS backend build.
- Passed: Impeccable detector returned no findings for the changed mobile screen.
- Not run: automated tests.
- Pending: apply the database migration, then verify the cancellation API and
  mobile behavior on an integrated environment/device.

