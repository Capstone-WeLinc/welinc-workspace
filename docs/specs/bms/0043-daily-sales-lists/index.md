# Daily Sales lists and the Reports page: only what they show

Status: merged. Branches: `BMS/daily-sales-lists` in `welinc-backend-bms` and `welinc-web-bms` (each into `development`); workspace branch: `docs/bms-daily-sales-lists` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches:

- `welinc-backend-bms`, **completion:**
  - `src/collections/collections.service.ts` and `collections.controller.ts`;
  - new `src/collections/sales-queries.ts`;
  - new test `src/collections/sales-lists.spec.ts`.
- `welinc-web-bms`:
  - `src/pages/admin/AdminSalesReport.tsx`;
  - `src/pages/customerservice/CsDailySales.tsx` and `CsDashboard.tsx`;
  - `src/pages/admin/Reports.tsx`.

No migration, no mobile change.

The last list pages of the lead's 2026-12-01 "add pagination" request, after Post-Service ([0038](../0038-post-service-list-paging/index.md)), Bookings ([0041](../0041-bookings-list-paging/index.md)), and Job Order and Scheduling ([0042](../0042-job-order-and-scheduling-lists/index.md)).

## Part 1: Daily Sales

### Problem

Three pages downloaded every sale ever recorded (`GET /daily-sales`, 405 KB and about 0.9 seconds locally) and filtered, counted and paged it in the browser:

- **Admin Sales Report:** every submitted sale, to show one day, week, month or year.
- **CS Daily Sales:** every completed sale, to show 8 rows a page under the worklist.
- **CS dashboard:** every completed sale, every 15 seconds, to count today's.

The service built that list from every verified collection and every refund.

### What it does

**Completion, three new routes.** The rows, their order and their fields are the whole list's:
- a verified collection on its business date;
- a refund of a verified collection on the refund's own business date, whatever the collection's date;
- newest date first; within a date, collections newest first, then refunds newest first.

| Route | Roles | Answer |
|---|---|---|
| `GET /daily-sales/range?from=&to=&completedOnly=` | Admin, CS | The rows dated `from` to `to` (both `YYYY-MM-DD`, both included) |
| `GET /daily-sales/page?offset=&limit=&completedOnly=` | Admin, CS | `{ items, total, offset, limit }`: rows `offset` on, `limit` of them (1 to 1000, or `all`), and how many there are in all. Ordered, counted and paged in SQL |
| `GET /daily-sales/year?year=` | Admin | Each of the 12 months' in-house and subcontracted rows and Cash, BDO, GCash, Xendit and total money, and the year's totals. Counted in SQL, in cents |

`completedOnly` keeps the rule CS already sees: the booking's work is completed with its arrival time, and its issue details when an issue was reported.

The whole list (`GET /daily-sales`) and the daily summary (`GET /daily-sales/summary`) answer exactly as before. They now share the range code, so the summary reads only its own day.

**Admin Sales Report.**
- **Daily, Weekly, Monthly:** the page asks for its period's dates only. Its own code then makes the cards, rows and totals as before.
- **Yearly:** the page shows the server's month figures.
- **A month's details:** the dialog asks for that month's invoices when it opens.

**CS Daily Sales.**
- The worklist (records to submit, then those awaiting approval) still comes first. It is small and changes as CS works.
- The verified sales after it come a page at a time: the table asks for exactly the sales its page shows, and the total is the worklist plus the sales count.
- The "Download PDF" report still covers every sale, so it fetches the whole list when clicked.

**CS dashboard.** It asks for today's sales only.

## Part 2: Reports page saved reports

### Problem

The Reports page downloaded every saved report (`GET /reports/saved`, 1.3 MB and about 3.5 seconds locally). It did this:
- on opening;
- after every save, including the automatic save each time the figures change.

It then threw the list away: nothing on the page shows it.

### What it does

The page no longer asks for it. Saving, by hand and automatically, is unchanged.

## Not in this change

- `GET /daily-sales` and `GET /reports/saved` still answer, for anything that needs them.
- `POST /daily-sales/submit` still counts its day from the whole list, once per submit.

## Testing

`bms-completion-service/src/collections/sales-lists.spec.ts`:
- **Range:**
  - a refund dated in the range whose collection is dated earlier;
  - a refund outside the range left out;
  - the range agreeing with the whole list;
  - bad dates refused.
- **Summary:** kept to its date; an empty date gives no sales.
- **Page:**
  - rows built in the database's order with the count;
  - the offset and limit checks;
  - the paging and the completed-work rule in the SQL.
- **Year:** 12 months and the year's totals in pesos; a bad year refused.

## Deploy notes

Deploy `welinc-backend-bms` (completion) before or with the web: the pages call the new routes. No migration, no settings change.
