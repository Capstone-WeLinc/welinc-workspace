# Reports: the Services filter finds "Office Pull out"

Status: merged. Branches: `BMS/office-pull-out-filter` in `welinc-backend-bms-analytics-ai` (into `development`); workspace branch: `docs/bms-office-pull-out-filter` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms-analytics-ai`:
- `src/reports/periodic/periodic-report.service.ts`;
- `src/reports/operational/operational-report.ts` (exports its existing `normalizeService`);
- `test/db-counting.test.ts`.

No web change, no migration.

## Problem

On the Admin Reports page, picking "Office Pull out" in the Services filter made the Daily and Monthly reports show nothing: no trips, no revenue. Bookings save the service as "Office Pull **O**ut", and since spec [0036](../0036-reports-page-db-count/index.md) these two reports compared the name exactly. The rule itself came from the page's code before 0036.

The Operational Report on the same page already matched it, so the tabs disagreed for that service.

## What it does

The Daily and Monthly reports use the Operational Report's rule (`matchesService`), done in SQL. A booking matches when its service or its service type contains the filter's text, both reduced to lower-case letters only. "Office Pull out", "Office Pull Out" and "office pull-out" all find the same bookings.

"All services" still adds no filter. The other services find exactly what they found before.

## Testing

`test/db-counting.test.ts`:
- **"Office Pull out":** both reports compare the service and the service type as letters only, using `officepullout`, with no exact match left.
- **"All services":** adds no Services filter.
- The existing Daily test now expects this rule instead of the exact match.

## Deploy notes

Deploy `welinc-backend-bms-analytics-ai`. Nothing else changes.
