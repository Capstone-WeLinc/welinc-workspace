# Verify: CS status chart and password change · spec 0046

Steps from [index.md](index.md). Ticked only where it was actually checked.

## Automated

- [ ] `welinc-backend-bms`: `npm run audit:ci`, `typecheck`, `lint:ci`, `build` and `npm test` pass
- [ ] `welinc-web-bms` (run from `C:\`): `npm run lint`, `typecheck`, `npm test` and `npm run build:prod` with the CI's `VITE_*` values pass

## Password change (locally)

- [x] Three password fields. "Update password" is off without the confirmation and on a mismatch, which is said under the field
- [x] The request carries `currentPassword`, `newPassword` and `confirmPassword`, and the fields clear on success. The request was caught in the browser, so no account password was changed
- [ ] A real password change signs in with the new password

## CS dashboard (locally)

- [x] The chart's counts equal the Monthly report's for the same period: 629 Completed, 43 Cancelled, 14 Assigned, 12 For Plotting, 698 in all
- [x] "Bookings Today" (3) and "Past Date, Not Assigned" (3) are the same as before the change
- [x] Desktop and phone width: no sideways scroll; every status name readable on the phone
- [ ] The Admin Dashboard and Monthly report look as before

## Staging

- [ ] A password change works, and the CS dashboard shows the chart

## Weekly bookings graph update

- [ ] The CS dashboard replaces the Booking status card with a line graph titled **BOOKINGS THIS WEEK**.
- [ ] The x axis always shows Monday through Sunday for the current Asia/Manila week, including at month/year boundaries.
- [ ] Each point is the count of non-cancelled bookings by service date; days with no bookings show zero and future dates in the week remain visible.
- [ ] The y axis uses whole-number ticks and the graph has an accessible label listing all seven day/count pairs.
- [ ] Desktop and phone widths show all seven weekday labels without page-level horizontal scrolling.
- [ ] The Admin Monthly report still shows its existing Booking status chart; existing dashboard KPIs and actions are unchanged.

### Automated checks for this update

- [x] Booking dashboard focused spec covers the week range, query and response (6 tests passed, 2026-12-03).
- [x] Web weekly graph logic covers day filling, an empty week and y-axis scaling (included in `npm run test:unit`, 52 tests passed, 2026-12-03).
- [x] Booking service build passes (`npm run build`, 2026-12-03).
- [x] `welinc-web-bms`: full lint (0 errors, 25 warnings), typecheck and unit tests pass (2026-12-03).
- [x] Web development build passes with the documented local API/portal addresses (2026-12-03).
- [ ] Web production build: not completed; this environment lacks `VITE_API_BASE_URL` and `VITE_PORTAL_URL`.
- [ ] Full backend CI checks and manual browser/phone-width review remain pending.
