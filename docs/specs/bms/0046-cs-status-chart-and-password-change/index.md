# CS dashboard bookings this week, and a password change that works

Status: the password-change and status-chart work is marked merged in the prior record; the weekly bookings graph update is in progress.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches:

- `welinc-backend-bms`, **booking:** `src/booking/booking-dashboard.ts` and its spec.
- `welinc-web-bms`:
  - `src/components/ProfilePage.tsx`;
  - `src/pages/customerservice/CsDashboard.tsx`;
  - `src/pages/customerservice/BookingsThisWeekChart.tsx` and `bookingsThisWeek.ts`;
  - `src/components/reports/monthly/MonthlyReport.tsx` and `monthlyReport.css`;
  - `src/lib/booking.ts`, `src/pages/admin/Reports.tsx`;
  - `tests-unit/monthlyReport.logic.test.ts`.

No migration, no auth or mobile change.

Both parts come from the head developer, 2026-12-03.

## Part 1: password change

**Problem.** Changing a password from the BMS profile page always failed with 400. The shared auth service requires `confirmPassword`, and BMS web sent only the current and new passwords.

**What it does.** The profile page (Admin, CS and Operations) has a "Confirm new password" field and sends `confirmPassword`. "Update password" stays off until all three are filled and the two new passwords match, and a mismatch is said under the field. All three fields clear after a change.

## Part 2: CS dashboard

**Original change.** The "Today's Bookings" list was replaced by the Monthly report's **Booking status** chart over the last 12 whole months, by service date, cancelled included. That status chart and the Admin report calculations remain unchanged by this follow-up.

**Weekly graph update.** The CS dashboard now replaces that status chart with a line graph titled **BOOKINGS THIS WEEK**:
- one point for each day from Monday through Sunday of the current Asia/Manila calendar week;
- counts are grouped by service date and exclude cancelled bookings, matching the existing active booking trend;
- missing days are shown as zero, and future days in the current week are included;
- the vertical scale uses readable whole-number ticks and the line uses the cyan style in the supplied reference.

The graph's accessible label describes all seven day/count pairs. The status chart on the Admin Monthly report is unchanged.

The "Bookings Today" number and "Past Date, Not Assigned" stay and count as before.

**`GET /booking/dashboard`** (also used by the Admin dashboard):
- `todaysBookings`, whole bookings, is removed;
- `todaysSchedule` has only each of today's active bookings' `date`, `status` and `preferredTime`, which those two numbers need;
- `statuses` is new: `{ from, to, counts: [{ status, count }] }`, counted in the database.
- `week` is added: `{ from, to, counts: [{ date, count }] }`, grouped by service date for the full Monday-Sunday Manila week and excluding cancelled bookings.
- Existing `statuses` remains available for other dashboard/report consumers; only the CS dashboard stops rendering it.

The counting by shown status moved from the Reports page to `statusDistribution` in `src/lib/booking.ts`, which both pages use.

## Not in this change

- The Monthly report's own look on a phone, and its data route, which stays Admin only.
- The auth service.

## Testing

- `booking-dashboard.spec.ts`: the 12-month period across years and a leap February; the status grouping query; today's rows limited to the three fields.
- Weekly graph coverage: Monday/Sunday and year-boundary ranges, database grouping for the full week, zero-filled days and readable axis ticks.
- `tests-unit/monthlyReport.logic.test.ts`: statuses grouped as shown, in the report's order.

## Deploy notes

Deploy `welinc-backend-bms` (booking) and `welinc-web-bms` together: the old web reads `todaysBookings`, and the new web reads the new fields.
