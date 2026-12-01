# Verify: dashboards counted in the database, short lists only · spec 0033

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `welinc-backend-bms`: `npm run audit:ci`, `typecheck`, `lint:ci`, `build` and `npm test` pass, including the three new spec files (booking 4 tests, dispatch 2, completion 3)
- [x] `welinc-web-bms` (run from `C:\`): typecheck passes; `npm run lint` has 0 errors and the same 30 older warnings (the dashboards add none); `npm test` passes; `npm run build:prod` with the CI's `VITE_*` values passes
- [x] Locally, signed in as Admin: every figure computed the old way (from the full lists, with the old page code) matches the new endpoints, 15 of 15: revenue today and this month, today's jobs, unassigned before today and in the next 7 days, job orders to distribute (count and the first 5 in order), issues, to verify, CS today's bookings, received today, next 7 days, the 5 latest, past date not assigned, and the trend's 318 dates
- [x] Locally, sizes and times: `/booking` 1 MB in 6.4 s, `/post-service` 409 KB in 9.1 s and `/scheduling` 75 KB in 6.4 s before; `/booking/dashboard` 16 KB in 78 ms, `/scheduling/dashboard` 11 KB in 170 ms, `/post-service/dashboard` 25 bytes and `/daily-sales/revenue` 41 bytes after. The old `/job-order` failed (booking database connections used up)

## Database

- [x] The booking migration applies and `bookings_date_idx` and `bookings_status_date_idx` exist

## Web / manual

Checked in a real Chromium (Playwright) on the local stack.

- [x] Admin dashboard loads with no "Live data couldn't be loaded", calls only the dashboard endpoints (no `/booking`, `/scheduling`, `/job-order`, `/post-service` or `/daily-sales` list), and shows its KPI cards, today's jobs, the trend chart, Action Required and Keep an Eye On
- [x] Operations dashboard loads with no error, calls `/scheduling/dashboard` and no old list, and shows its KPI cards, today's jobs, Action Required and "Job Orders to Distribute" with "View all (16)"
- [x] Customer Service dashboard loads with no error, calls `/booking/dashboard` and `/post-service/dashboard` instead of the booking and post-service lists, and shows its KPI cards, today's bookings, the latest bookings and Action Required (it still calls the daily sales lists, which this change leaves alone)
- [ ] The trend chart's Monthly and Yearly views match the old page
- [ ] An open issue and a "to verify" item show on the Admin and CS dashboards (none exist in the local data; covered by the tests)
- [ ] A day with revenue shows the same figure as the old page (the local data has no sales this month; covered by the tests)
- [ ] On staging after the reseed: the dashboards load quickly and the "Live data couldn't be loaded" banner is gone
