# Verify: Job Order and Scheduling lists · spec 0042

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `welinc-backend-bms`: `npm run audit:ci`, `typecheck`, `lint:ci`, `build` and `npm test` pass, including the new tests (dispatch 7, completion 1, booking 3)
- [x] `welinc-web-bms` (run from `C:\`): `npm run lint` (0 errors, the same 25 warnings), `typecheck`, `npm test` and `npm run build:prod` with the CI's `VITE_*` values pass

## Part 1: Job Order (locally)

- [x] The old page's own code on the whole job-order, post-service and booking lists gives the same rows as `GET /job-order/page` plus `POST /post-service/for-bookings`, 20 of 20. Each matched on the rows with their booking, amount and payment status, the total, the page and the three counts. The combinations:
  - each status;
  - eight searches (as typed, a leading space, a job order number, a booking number, `%`, no match);
  - pages 1 to 999 at 8, 25, 50 and "all";
  - two mixed combinations.

  A page took a median of 75 ms and was 1 to 100 KB, against about 2 MB of whole lists before
- [x] The "Distribute job order" list is the same as before. Locally all 18 assigned bookings already have a job order, so it is empty both times; the tests cover a booking without one
- [x] The old and the new page show identical text on 32 screens (16 each for Admin, with its KPI cards, and Operations). They cover:
  - pages and page sizes;
  - each status and searches;
  - two job orders' details dialogs;
  - the "Distribute job order" dialog.
- [x] The PDF report (everything, a search, Pending, Distributed with a search) and two single job order PDFs are identical to the old ones, apart from the "Generated <time>" line on each page
- [x] The page asks for `/job-order/page` and `/post-service/for-bookings`, never the whole `/job-order`, `/post-service` or `/booking`

## Part 2: Scheduling (locally)

- [x] `GET /scheduling` (28 items) and `GET /job-order/assigned-bookings` (18) answer exactly as before, byte for byte, now in about 40 to 110 ms instead of 120 to 150
- [x] The old and the new Admin and Operations Scheduling pages show identical text on 20 screens (11 Admin, 9 Operations): pages, page sizes, each status and searches
- [x] The Operations Scheduling page no longer asks for `/booking`

## Staging

- [ ] After the reseed: the Job Order and Scheduling pages load quickly
