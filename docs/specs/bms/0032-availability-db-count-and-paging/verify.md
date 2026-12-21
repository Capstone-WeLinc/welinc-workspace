# Verify: Vehicle & Team Availability counted in the database, paged on the server · spec 0032

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `welinc-backend-bms`: `npm run typecheck`, `npm run lint:ci`, `npm run build` and `npm test` pass (dispatch contract tests 44 of 44, including the six new availability cases; booking service suites include the new `booking.by-ids.spec.ts`)
- [x] `welinc-web-bms` (run from `C:\`): typecheck passes; `npm run lint` has 0 errors and the changed files add no warnings (the two in `VehicleAvailability.tsx` were there before); `npm test` passes (25 session tests, 49 unit tests including 3 new `fleetSource` cases); `npm run build:prod` with the CI's `VITE_*` values passes
- [x] Locally, signed in: `?include=fleet&page=1&pageSize=12` answers 200 with `total`, `page`, `garages` and `types`; `page=0` answers 400; the route still answers 401 without a sign in
- [x] Locally: the paged rows are identical to the full list's rows, and one truck's details match its row
- [x] Locally: every truck's current job and upcoming jobs match the old logic recomputed from the database (all 691 confirmed assignments, sorted as the old code did): 5 of 5 trucks identical, including one with nothing ahead that shows its latest finished job

- [x] After the cross-spawn update: `npm run audit:ci` finds 0 vulnerabilities in all five services, and typecheck, lint, build and test pass again

## Database

- [x] The migration applies (`prisma migrate deploy`) and `dispatch_assignments_state_service_date_idx` exists
- [x] The migration matches `schema.prisma`: the drift check lists only the two older column differences, not the new index

## Web / manual

Checked in a real Chromium (Playwright) on the local stack, signed in as a BMS Admin.

- [x] Opening the page asks for `page=1&pageSize=12` and shows the cards with "Showing 1–5 of 5 vehicles"
- [x] Typing in the search waits, then asks the server once for `page=1` with the search; a search with no match shows "No vehicles found"
- [x] Clearing the search brings the trucks back
- [ ] Next and Previous ask the server for the next page (the local fleet has only 5 trucks, so there is no second page to click; the server's paging is covered by the contract tests)
- [ ] Each filter menu (status, garage, truck type) narrows the cards and resets to page 1
- [ ] A truck's details dialog opens with its current job and upcoming jobs
- [ ] The VMMMS offline note still shows when VMMMS is down (spec 0026)
- [ ] Operations sees the same page
- [ ] On staging after the reseed: the page opens quickly and the request size stays about one page
