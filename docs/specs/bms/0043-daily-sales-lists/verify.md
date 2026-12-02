# Verify: Daily Sales lists and the Reports page · spec 0043

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `welinc-backend-bms`: `npm run audit:ci`, `typecheck`, `lint:ci`, `build` and `npm test` pass, including the 9 new tests
- [x] `welinc-web-bms` (run from `C:\`): `npm run lint` (0 errors, the same 25 warnings), `typecheck`, `npm test` and `npm run build:prod` with the CI's `VITE_*` values pass

## Part 1: Daily Sales (locally)

- [x] `GET /daily-sales` (all, submitted, completed) and 14 daily summaries (7 dates, with and without `completedOnly`) answer exactly as before, byte for byte
- [x] `GET /daily-sales/range` gives the old whole list's rows dated in the range, in the same order. Checked on 40 ranges (with and without `completedOnly`):
  - days, weeks and months;
  - a range crossing a year;
  - the first and last days with sales;
  - six days that have refunds;
  - empty ranges, and one covering everything.
- [x] `GET /daily-sales/page` gives the old list's slice and its count, 24 of 24: offsets 0 to 9999 at 3, 8, 25, 50, 1000 and `all`, with and without `completedOnly`
- [x] `GET /daily-sales/year` shows the same figures the old page computed, for every month of 2024 to 2027 and each year's total
- [x] Bad input is refused (400): a missing `to`, a limit of 0, a two-digit year
- [x] The new routes took a median of 27 ms. Today's sales, a CS page and a year are 2 B, 5 KB and 1.5 KB, against 405 KB for the whole list
- [x] The old and the new pages show identical text on 42 screens:
  - Admin Sales Report:
    - each period on 2026-12-02 (no sales) and on three days with sales (browser clock set);
    - Yearly for 2025, 2026 and 2027, with its second page;
    - three months' details;
    - the sales details dialogs.
  - CS Daily Sales:
    - pages and page sizes;
    - the last page and "All rows";
    - each of the three days.
  - CS dashboard: today and the three days.
- [x] The CS "Download PDF" report (749 sales, 53 pages) is identical to the old one, apart from the "Generated <time>" line on each page
- [x] The pages ask for `/daily-sales/range`, `/daily-sales/page` and `/daily-sales/year`, never the whole `/daily-sales`. The CS PDF asks for it only when clicked

## Part 2: Reports page (locally)

- [x] The Reports page no longer asks for `/reports/saved`, and still saves (`POST /reports/save`)

## Staging

- [ ] After the reseed: the Sales Report, CS Daily Sales, CS dashboard and Reports pages load quickly
