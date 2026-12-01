# Verify: analytics reports counted in the database · spec 0034

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `welinc-backend-bms-analytics-ai`: `npm audit --omit=dev --audit-level=high`, `prisma generate`, `typecheck`, `lint:ci`, `build`, `test:auth` and `npm test` pass (28 tests, 4 of them new). The audit first failed on `development` too (critical cross-spawn advisory GHSA-ghv9-86vm-4v8m, as in spec 0032); the lockfile now has cross-spawn 7.1.2
- [x] `welinc-backend-bms`: `npm run audit:ci`, `typecheck`, `lint:ci`, `build` and `npm test` pass, including `report-counts.spec.ts` (5 tests)
- [x] Locally, signed in as Admin, the old and the new code answer the same 21 requests identically: 11 Operational Reports (12 months, 3 years, one month, one day, three service filters, a vehicle filter, both filters, "All", a service that matches nothing), 9 forecasts (every horizon, a service, a garage, a vehicle, a service with a garage, and a past period) and the Resources snapshot. 54 numbers differed only below one billionth (sums added in a different order)
- [x] Locally, the Operational Report took 2 to 4 seconds before and 55 to 210 ms after. The first try of three of the eleven old reports failed with 503 ("Some report records couldn't be loaded") because `/job-order` used up the booking service's database connections
- [x] The forecast's crew rule in SQL matches `crewRequirement` on 16 sample notes (the local data has no "Welinc service resource" lines)

## Database

- [x] The analytics migration applies; `bookings_date_idx` exists. On the local database, which already had it from an older migration, the first version failed, and `IF NOT EXISTS` fixed it

## Web / manual

- [x] Admin Reports → Operational Report (real Chromium, local): `/reports/operational` answers 200, no "couldn't be loaded" message; the figures (676 bookings, 99% with a vehicle, 668 completed and 38 cancelled, 663 job orders with 16 not distributed), the monthly chart and jobs per vehicle show
- [x] Admin Reports → AI Demand Forecast: "Generate Forecast" answers 201, and Demand Forecast, Service Demand, Resource Planning and AI Insights all render
- [ ] On staging after the reseed: both reports load without "Some report records couldn't be loaded"
