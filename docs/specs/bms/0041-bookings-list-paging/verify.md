# Verify: Bookings list one page at a time · spec 0041

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `welinc-backend-bms`: `npm run audit:ci`, `typecheck`, `lint:ci`, `build` and `npm test` pass, including `booking-page.spec.ts` (4 tests)
- [x] `welinc-web-bms` (run from `C:\`): `npm run lint` (0 errors, 25 warnings, none new), `typecheck`, `npm test` and `npm run build:prod` with the CI's `VITE_*` values pass
- [x] Locally, the old pages' own code on the full list gives the same answer as `GET /booking/page` for all 33 checked combinations. Each matched on the rows, the total, the page served and the six counts:
  - every status;
  - eleven searches (as typed, with a leading space, upper case, no match, and `%`, `_` and a quote);
  - five date ranges;
  - pages 1 to 999 at 8, 25, 50 and "all" rows;
  - two mixed combinations.

  A page took a median of 32 ms and was 0.2 to 70 KB, against the full list's 1 MB

## Web / manual

Checked in a real Chromium on the local stack.

- [x] The old and the new pages show identical text on 36 screens, 18 per page. They cover:
  - pages 1, 2 and 7;
  - 25 and 50 rows with later pages;
  - every status;
  - searches (including a leading space, upper case and no match);
  - a status with a search;
  - the `?status=` link.
- [x] Neither page asks for the full booking list; each asks for the page it shows. The Admin page still refreshes it about every 5 seconds (6 requests in 20 seconds)
- [x] A booking's details open from both pages (Admin: View; CS: Row actions, View)
- [ ] On staging after the reseed: both Bookings pages load quickly
