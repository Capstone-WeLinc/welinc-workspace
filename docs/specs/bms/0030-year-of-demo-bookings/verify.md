# Verify: BMS demo seed, a year of bookings on the real fleet · spec 0030

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `test/demo-contract.test.mjs`: 8 tests pass (truck types, helpers, window, per day cap, volume, seasons, states, customers, numbering, determinism, identical helper copies)
- [x] Planner at VMMMS's planned fleet size (25 bookable trucks): median 18 bookings a day, 10th to 90th percentile 7 to 22
- [ ] `npm run test:seed:integration` (rewritten for the new flow; needs the prebuilt seed images, not run)

## Database (local stack, VMMMS fleet of 6 trucks, 3 bookable)

- [x] Booking `npm run seed`: planned and inserted 731 bookings from 2025-11-30 to 2026-12-14; removed 148 old demo bookings, kept the 2 edited ones
- [x] Dispatch `npm run seed`: crew linked (24 drivers, 42 helpers), 687 trips assigned; 134 old trips removed (the 2 kept old bookings keep theirs)
- [x] Completion `npm run seed`: 670 completed jobs with payments; 131 old ones removed
- [x] Second run of all three: nothing added, nothing removed
- [x] All 687 trips on a truck of the booked type, with the helper count of the booked rate
- [x] No truck on two trips the same day
- [x] All 24 drivers work; 96% of their trips are from their own garage
- [x] Job orders: today and past Distributed, future Pending; numbers continue the app's sequence
- [x] More bookings in December (72) than in the rainy months (43 to 55)
- [x] Analytics projection: 741 bookings (731 demo, 8 real, 2 kept old)

## Web / manual

Checked through the APIs the web app calls, signed in as the BMS admin (21 checks); the screens themselves weren't opened in a browser.

- [x] Bookings list (`GET /bms/booking`): 741 bookings, 731 demo, real looking customers and addresses, a truck rate on each, 2 trips today; a booking opens
- [x] Scheduling (`/bms/scheduling`): 24 rows from today on; dispatch assignments: all 687 demo trips on a truck of the booked size
- [x] Job orders (`/bms/job-order`): 691, numbered like `JO-2026-0687` with truck and team
- [x] Post-service (673 rows) and collections (11 pending verification) load
- [x] Operational report for the year: 678 bookings, 673 completed, 38 cancelled, 671 job orders
- [x] Demand forecast (`POST /bms/reports/forecast`) trains on 366 days and 678 bookings
- [x] A new driver (Domingo Ilagan) has 28 trips, through the route the mobile backend uses (`/internal/dispatch/team-bookings`)
- [ ] The screens in a browser
- [ ] A new booking made in the app gets the next booking number for today, and its job order the next number

## Commands

- [x] `npm run test:live` passes end to end
- [x] `npx eslint` on the seed scripts and tests: no errors
- [x] Backend CI (`npm run lint:ci`, `typecheck`, `build`, `test`) passes
- [ ] Staging: `scripts/seed-demo.sh staging --confirm` after the deploy
