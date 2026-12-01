# Analytics reports: counted in the database

Status: merged. Analytics branch: `BMS/analytics-reports-db-count` in `welinc-backend-bms-analytics-ai` (into `development`); backend branch: `BMS/analytics-reports-db-count` in `welinc-backend-bms` (into `development`); workspace branch: `docs/bms-analytics-reports-db-count` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms-analytics-ai`:

- `src/reports/operational/operational-report.ts` and `operational-report.service.ts`: the Operational Report.
- `src/reports/forecasting/demand-forecast.service.ts`: the AI Demand Forecast.
- `src/data/data.controller.ts`: `GET /data/booking` removed.
- `prisma/schema.prisma` and one migration (an index on the bookings' service date).
- New test `test/db-counting.test.ts`, added to `npm test`.
- `package-lock.json`: cross-spawn 7.1.2, for the CI audit (critical advisory GHSA-ghv9-86vm-4v8m, already failing on `development`; the same fix as spec 0032).

Touches `welinc-backend-bms` (dispatch only): `src/dispatch/dispatch.service.ts`, `dispatch.controller.ts`, new test `src/dispatch/report-counts.spec.ts`.

No web, mobile or projection change.

The third part of the lead's request (2026-12-01): "they load all the bookings and count them in code; do it in the database and add pagination", after vehicle availability ([0032](../0032-availability-db-count-and-paging/index.md)) and the dashboards ([0033](../0033-dashboards-db-count-and-paging/index.md)). Two more parts follow, each its own spec: the Admin Reports page, which still downloads the full lists, then the analytics projection.

## Problem

| Endpoint | What it loaded each time |
|---|---|
| `GET /reports/operational` (Admin Reports, Operational tab) | from the BMS services: every booking, every assignment, every job order and every post-service record |
| `POST /reports/forecast` (Admin Reports, Forecast tab) | every booking in its own database from about 400 days back, one row each; from dispatch, every assignment |
| `GET /data/booking` | every booking, no filter. Nothing called it, but the gateway routes `/data` |

The Operational Report then counted everything in code. Locally (741 bookings) each report took 2 to 4 seconds. The first try of three of the eleven checked reports failed with "Some report records couldn't be loaded": `/job-order` makes one booking lookup per job order, which used up the booking service's database connections. A year of reseeded data makes it fail more often.

## What it does

**Operational Report.** It counts in the analytics database: the copy of bookings, confirmed assignments and completion dates that the projection keeps, which the forecast already reads. Three queries return groups instead of bookings:

- bookings dated in the range, cancelled ones left out, by service names and confirmed vehicle;
- completed and cancelled jobs that closed in the range, by Manila close month;
- with a Services or Vehicle filter only: the issued job orders' bookings, grouped the same way.

Dispatch counts the job orders issued in the range, with a new `GET /dispatch/job-orders/issued?from=&to=` (Admin). It applies the same rule as the job order list the report used to read: active, Pending or Distributed, on a complete confirmed assignment. With `bookings=true` it also lists each job order's booking, for the filters. The fleet's plates still come from `/bms/config/vehicles`.

The page code applies the Services and Vehicle filters to the groups and adds them up, with the same functions as before. `computeOperationalReport` still turns the full lists into the same groups in code, so the existing tests check every definition.

**Demand forecast.** One query counts the bookings by service date, service names, cancellation and crew, instead of returning each booking. The crew rule is the same: a confirmed assignment with a truck gives its driver and helpers, otherwise the "Welinc service resource" line in the notes. The forecast then works from the counts. The resource plan only looks at assignments on the forecast days, so dispatch's `GET /dispatch/assignments` takes an optional `from` and `to` and the forecast asks for those days only. Without dates, the endpoint returns every assignment as before; the Admin Reports page still uses it that way.

**Index.** The analytics `bookings` table gets an index on `date`, the column both reports filter by. The migration uses `IF NOT EXISTS`, because databases set up by an older migration already have an index with that name.

**`GET /data/booking`** is removed. `/data/vehicles`, `/data/drivers` and `/data/helpers` stay.

**Pagination.** Both reports now return only their figures (a few kilobytes, the same as before). Nothing sends a list of bookings, so there is nothing left to page.

**What doesn't change.** Every figure, chart and table on both reports, and the Resources snapshot. Locally all 21 checked answers came out identical to the old code (see verify.md).

## Not in this change

- The Admin Reports page (`welinc-web-bms`), which still downloads full `/booking`, `/dispatch/assignments`, `/daily-sales`, `/job-order` and `/post-service` for its Daily and Monthly reports. It is the next spec.
- The analytics projection (`bms-analytics-projection`), which reloads every booking, assignment and completion record every 10 seconds. It is the spec after that.
- The report's numbers are as fresh as the projection, normally within about 10 seconds. The forecast already read the same copy.

## Testing

- `welinc-backend-bms-analytics-ai/test/operational-report.test.ts` (unchanged, 24 tests across both files): every definition still holds when the full lists are grouped and then added up.
- `welinc-backend-bms-analytics-ai/test/db-counting.test.ts`:
  - the Operational Report calls only the job-order count and the fleet, and asks for bookings only with a filter;
  - a filter without the job orders' bookings fails loudly instead of miscounting;
  - the forecast reads grouped rows and asks for the forecast days' assignments only.
- `welinc-backend-bms/bms-dispatch-service/src/dispatch/report-counts.spec.ts`:
  - the job-order count's rules and its Manila midnights, with bookings listed only when asked;
  - bad dates are refused;
  - assignments with and without dates.

## Deploy notes

The analytics migration adds `bookings_date_idx` when it is missing; run `prisma migrate deploy` with the deploy as usual (the analytics deploy job does). Deploy `welinc-backend-bms` (dispatch) before or with the analytics service: the Operational Report calls the new job-order count. Dispatch on its own is safe to deploy first; the forecast works against the old dispatch too, it just receives every assignment. No settings change.
