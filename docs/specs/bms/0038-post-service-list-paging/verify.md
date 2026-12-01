# Verify: Post-Service list one page at a time · spec 0038

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `welinc-backend-bms`: `npm run audit:ci`, `typecheck`, `lint:ci`, `build` and `npm test` pass, including the new tests (completion 8, booking 2)
- [x] `welinc-web-bms` (run from `C:\`): `npm run lint` (0 errors, the same 29 older warnings), `typecheck`, `npm test` and `npm run build:prod` with the CI's `VITE_*` values pass
- [x] Locally, the old Admin and CS pages' own code on the full list gives the same answer as `GET /post-service/page`, 58 of 58. That's 29 per page:
  - every tab;
  - eight searches (as typed, trimmed, upper case, with spaces, no match);
  - five date ranges;
  - pages 1 to 999 at 8, 25, 50 and "all" rows;
  - two mixed combinations.

  Each answer matched on the rows, the total, the page served and all four counts. A page took a median of 134 ms and was 0.1 to 30 KB, against 400 KB in 1.3 to 3 s before
- [x] `GET /post-service`, the full list the Job Order pages still read, answers exactly as before (673 rows, byte for byte), now in 0.8 to 1.5 s instead of 1.3 to 1.8 s
- [x] `GET /post-service/:alias` returns the same row as the old list for three records (48 to 92 ms); an unknown alias still answers 404 "Booking not found"

## Web / manual

Checked in a real Chromium on the local stack.

- [x] The old and the new pages show identical text on 30 screens, 15 per page. They cover:
  - pages 1, 2 and 5;
  - 25 and 50 rows with later pages;
  - every tab;
  - searches, including a leading space (Admin finds nothing, CS trims);
  - a tab with a search.
- [x] The Excel exports of the old and new pages are identical cell by cell, 6 of 6 (3 per page: everything, a search, a tab with a search; up to 4,718 cells)
- [x] The Admin page asks for `/post-service/page` for each page and never the full list
- [ ] A record with Pending Review or an issue reported shows on the right tab and in the counts (none in the local data; covered by the tests)
- [ ] On staging after the reseed: both Post-Service pages load quickly
