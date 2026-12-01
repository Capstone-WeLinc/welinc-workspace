# Admin Reports page: Daily and Monthly reports counted in the database

Status: merged. Branches: `BMS/reports-page-db-count` in `welinc-backend-bms`, `welinc-backend-bms-analytics-ai` and `welinc-web-bms` (each into `development`); workspace branch: `docs/bms-reports-page-db-count` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches:

- `welinc-backend-bms`, the analytics projection only:
  - new `bms-analytics-projection/sales.mjs`;
  - `worker.mjs`;
  - `scripts/build.mjs` and `package.json` (the new module is built and checked);
  - new test `test/sales.test.mjs`.
- `welinc-backend-bms-analytics-ai`:
  - new `src/reports/periodic/` (service and query DTOs);
  - `reports.controller.ts` and `reports.module.ts`;
  - `prisma/schema.prisma` and one migration (the `bms_sales` table);
  - three tests added to `test/db-counting.test.ts`.
- `welinc-web-bms`: `src/pages/admin/Reports.tsx`.

No other page, endpoint or service changes.

Part of the lead's request (2026-12-01) to stop loading every booking, after [0032](../0032-availability-db-count-and-paging/index.md), [0033](../0033-dashboards-db-count-and-paging/index.md), [0034](../0034-analytics-reports-db-count/index.md) and [0035](../0035-job-order-list-batched-bookings/index.md). The analytics projection is the last part, in its own spec.

## Problem

The Admin Reports page downloaded five complete lists when it opened, again every 15 seconds and on every focus, while any tab was open:

- every booking;
- every dispatch assignment;
- every job order;
- every post-service record;
- every Daily Sales row.

It then built the Daily and Monthly reports from them in the browser. Locally (741 bookings) that was about 2 MB per refresh, and `/job-order` failed until spec 0035. A year of reseeded data multiplies all of it.

The automatic save also recalculated five more series from those lists on every tab and stored them, although nothing reads them back:
- bookings and revenue per day;
- bookings per service;
- jobs per vehicle;
- job orders by status.

## What it does

**Analytics projection.** It already fetched every verified collection and synced refund every run, but kept only their total per booking. It now also stores each one as a row in the analytics database's new `bms_sales` table:
- one row per verified collection;
- one negative row per refund of a verified collection, on the refund's own date.

These are the rows of the Daily Sales list, keyed by booking. It replaces them in one statement per run and skips them, without failing, until the migration has created the table. It also stores each booking's start time (`preferredTime`) in the existing `bookings.time` column, which it had left empty.

**Analytics service.** There are two new Admin-only endpoints. They count in the analytics database with the page's own rules, listed in the service's header comment:

| Endpoint | What it answers |
|---|---|
| `GET /reports/daily?serviceId=&vehicleId=` | Today's bookings matching the filters, all statuses (one day, so a short list); collected payments by method for today's active bookings; the bookings with a sales row above zero today, which count as completed jobs |
| `GET /reports/monthly?from=&to=&serviceId=&vehicleId=` | Trips by month (not cancelled, day already come), trips still ahead, trips by service in the page's order, bookings by status, and revenue, payment methods and paid trips by month and in total. At most 24 months |

- **Services filter:** compares the booking's service exactly, as the page did.
- **Vehicle filter:** compares the vehicle on the booking's confirmed assignment.

**Web Reports page.**
- It loads only the open tab's report (Daily or Monthly), plus the small fleet and crew lists for the filters and today's free trucks and helpers.
- It refreshes them every 15 seconds as before.
- The Operational Report and the AI Demand Forecast load their own data as before (spec 0034).
- Today's bookings table, sales by service and jobs by hour still work from today's list in the page.
- Everything else comes counted.

**Saving.** "Save report" and the automatic save now store what the open tab shows:
- **Daily:** its figures, sales by service, jobs by hour and today's bookings.
- **Monthly:** its figures, month by month, and its three breakdowns.
- **Operational:** its figures.
- **Forecast:** the forecast.

The automatic save still runs whenever the shown figures change. A Daily save is now dated with today's date; before, it took the first day of a 12-month range. The five hidden series are no longer saved.

**What doesn't change.** Every figure, chart, table, filter and export on the four tabs. Locally the old and new page showed identical text and chart labels on all 11 checked screens (see verify.md).

## Not in this change

- **The "Office Pull out" filter.** It matches no booking, because bookings are spelled "Office Pull Out" and the Services filter compares exact text. This was already so and is kept, since the reports must not change. The Operational Report's filter ignores case and spacing (spec 0034), so the two tabs can differ for this service.
- **Freshness.** The reports are as fresh as the projection, normally within about 10 seconds, the same as the Operational Report and the forecast.
- **The projection's full reload every 10 seconds.** That is the next spec.

## Testing

- `welinc-backend-bms/bms-analytics-projection/test/sales.test.mjs`:
  - a row per collection, and a negative row per refund on its own date, with the refund's collection's booking and method;
  - refunds of unverified collections left out;
  - one insert, skipped until the table exists.
- `welinc-backend-bms-analytics-ai/test/db-counting.test.ts`:
  - the Daily Report's three queries and Manila's today;
  - the Monthly Report's trips, trips ahead, service order, statuses and sales totals;
  - the period checks.

## Deploy notes

- **Migration:** the analytics migration creates `bms_sales`; run `prisma migrate deploy` with the analytics deploy as usual.
- **Order:** deploy `welinc-backend-bms` (the projection) and `welinc-backend-bms-analytics-ai` before the web.
  - If the web goes first, the new endpoints don't exist yet.
  - Until the new projection has run once, Daily payments and Monthly revenue read as zero and today's bookings have no start time. It runs every 10 seconds.
  - The projection on its own is safe to deploy before the migration; it skips the sales rows until the table exists.
- No settings change.
