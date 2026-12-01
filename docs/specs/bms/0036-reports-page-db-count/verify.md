# Verify: Admin Reports page counted in the database · spec 0036

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `welinc-backend-bms`: `npm run audit:ci`, `typecheck`, `lint:ci`, `build` and `npm test` pass, including `bms-analytics-projection/test/sales.test.mjs` (2 tests)
- [x] `welinc-backend-bms-analytics-ai`: `npm audit --omit=dev --audit-level=high`, `prisma generate`, `typecheck`, `lint:ci`, `build`, `test:auth` and `npm test` pass (31 tests, 3 of them new)
- [x] `welinc-web-bms` (run from `C:\`): `npm run lint` (0 errors; one warning fewer than before, none new), `typecheck`, `npm test` and `npm run build:prod` with the CI's `VITE_*` values pass
- [x] Locally, the old page's own calculations on the five full lists give the same answers as `/reports/daily` and `/reports/monthly`. That's 16 of 16 for today, across 6 Daily and 10 Monthly filter combinations (6, 12 and 24 months; all, one service, a vehicle, both, a service that matches nothing), each answered in 20 to 60 ms. It's also 25 of 25 for 5 past days with real payments (cash, BDO and GCash, with refunds) and 5 filter combinations, run through the service in the analytics container
- [x] The projection stores 672 sales rows (654 verified collections and 18 refunds) and the start time of 739 of the 741 bookings (2 have none)

## Database

- [x] The analytics migration applies and `bms_sales` exists with its two indexes
- [x] With `bms_sales` dropped (the projection deployed before the migration), the real projection keeps running: its runs logged `"status":"ok"` with `"sales":"skipped"`, its health answered 200 and bookings kept updating. Recreated from the migration's SQL, the next run filled it again (672 rows), and the reports matched the old page again (16 of 16)

## Web / manual

Checked in a real Chromium on the local stack.

- [x] The old and the new page show identical text and chart labels on 11 screens: Daily with all, one service, a vehicle, and both filters; Monthly at 12, 6 and 24 months, with two services, a vehicle, and a service with a vehicle. The only difference was Recharts' hidden off-screen measuring element, which holds the last label it measured
- [x] The new page calls `/reports/daily` and `/reports/monthly` and none of `/booking`, `/dispatch/assignments`, `/daily-sales`, `/job-order` or `/post-service`. Before, it called each of the five every 15 seconds
- [x] PDF and Excel exports of the Daily and Monthly reports download
- [x] The Excel exports of the old and the new page are identical cell by cell (5 exports: Daily with no filter and with a service and a vehicle; Monthly at 12 months, 24 months with a service, and 6 months with a vehicle). The only differing cell is the time of export
- [x] The open report refreshes every 15 seconds and only the open tab's report is asked for; changing a filter or the tab asks again with the new filters or period
- [x] With the analytics service stopped, the Daily tab shows "Unavailable" and "could not be loaded", as the old page did when its lists failed, plus an error message; it recovers on its own at a later refresh once the service is back
- [x] "Save report" stores what the open tab shows (Daily: today's date and its figures; Monthly: its figures); the automatic saves do the same
- [x] The Operational Report and the AI Demand Forecast (all four tabs) still work
- [ ] On staging after the reseed: the Reports page loads quickly and its Daily and Monthly reports show figures
