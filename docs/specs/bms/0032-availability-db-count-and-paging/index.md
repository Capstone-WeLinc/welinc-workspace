# Vehicle & Team Availability: counted in the database, paged on the server

Status: pushed, not yet in a pull request. Backend branch: `BMS/availability-db-count-and-paging` in `welinc-backend-bms` (into `development`); web branch: `BMS/availability-db-count-and-paging` in `welinc-web-bms` (into `development`); workspace branch: `docs/bms-availability-db-count-and-paging` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms`: `bms-booking-service/src/booking/booking.service.ts` and `internal-booking.controller.ts` (a new internal lookup by id), `bms-dispatch-service/src/booking-client.service.ts`, `src/fleet/fleet.service.ts`, `src/fleet/fleet.controller.ts`, `prisma/schema.prisma` and one migration (an index), and their tests; plus the `package-lock.json` of booking, dispatch and completion for the cross-spawn advisory (below). Touches `welinc-web-bms`: `src/pages/admin/VehicleAvailability.tsx`, `src/lib/fleet-source.ts` and `tests-unit/fleetSource.logic.test.ts`. No mobile change. No other page or endpoint changes.

This is the first of two parts of the lead's request ("dashboard and vehicle availability endpoints load all the bookings and count them in code; do it in the database and add pagination", 2026-12-01), ahead of staging's reseed with a year of bookings. The dashboards follow in their own spec.

## Problem

Every time Vehicle & Team Availability opened, and again every minute and on every focus, `GET /bms/config/vehicles/availability` did this in the dispatch service:

1. Read **every** confirmed assignment ever made (a year of finished jobs after the reseed).
2. Asked the booking service for **every** booking (`GET /internal/booking`, the whole table).
3. Matched them up in code, then sent every truck with its jobs to the browser.

The browser then searched, filtered and paged the trucks itself. Opening one truck's details (`/availability/:id/details`) built the whole list again just to pick out that truck.

## What it does

**In the database, not in code.** The dispatch service now reads only:

- confirmed assignments from **today onward** (`service_date >= today`), and
- each truck's **latest assignment before today** (`SELECT DISTINCT ON (vehicle_id) … ORDER BY service_date DESC`), used only when a truck has nothing ahead, as before.

A new index on `dispatch_assignments (state, service_date)` serves that date filter.

**Only the bookings it shows.** The booking service has a new internal route, `POST /internal/booking/by-ids` (service key only, up to 1000 UUIDs), and dispatch asks it only for the bookings of the trucks it is about to send. It never loads the whole bookings table here any more.

**One page at a time.** `GET /bms/config/vehicles/availability` (and the older `/vehicle-availability` alias) take `?page=&pageSize=` plus the page's own filters:

| Parameter | Meaning | Default |
|---|---|---|
| `page` | page number, from 1 | required to page; without it the answer is the whole list as before |
| `pageSize` | trucks per page, 1 to 48 | 12 |
| `search` | the page's search box, any case | none |
| `status` | `Available`, `Assigned`, `Under Maintenance` or `Under Repair` | all |
| `garage` | a garage name | all |
| `type` | a truck type | all |

The answer is `{ vehicles, fleet, total, page, pageSize, garages, types }`: the page's trucks (each row exactly as before), whether the list came from VMMMS or BMS's last copy (spec 0026), how many trucks match, the page shown (a page past the end shows the last one), and every garage and type in the fleet for the filter menus. Bad values answer 400.

The search and filters use the same fields and rules the page used in the browser: plate, alias, type, brand, model, brand and model together, the assigned driver and helpers, and the garage; the status as the card shows it ("Assigned" means booked today); the garage and truck type as the menus list them.

**One truck's details** read only that truck's assignments and bookings. An id that isn't a UUID answers "Vehicle not found" without a query.

**The page.** Vehicle & Team Availability asks for one page of 12 trucks with its current search and filters, and the server's count drives the pager. The search waits 300 ms after typing stops. Only the latest request fills the list, so a slow answer for an older page is dropped. The minute refresh reloads the page on screen. The cards, pager, filters, empty message and Retry look and work as before. The Drivers and Helpers tabs don't change: they are the crew list from Auth, not booking data.

## CI: the cross-spawn advisory

On 2026-12-01 a new critical advisory ([GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), cross-spawn 7.0.0 to 7.0.6) made `npm run audit:ci` fail in booking, dispatch and completion, so this pull request's CI failed before typecheck or tests ran; `development` fails the same way until this merges. cross-spawn comes in through `prisma` → `@prisma/dev` → `foreground-child`, and the fixed 7.1.2 is inside the range those packages allow, so only `package-lock.json` changes in those three services (`npm update cross-spawn`). No other dependency moves.

## Not in this change

- The dashboards (Admin, Operations, Customer Service): their own spec, next.
- The other pages' list endpoints (Booking, Scheduling, Job Order, Post-Service, Daily Sales): unchanged.
- `GET /internal/booking` (the whole list) stays for the services that still use it.
- The dispatch schema already differs from its migrations on two older columns (`drivers.license_type` and `address`, both tables' `updated_at` default); this change leaves that alone.

## Testing

- `bms-dispatch-service/test/fleet-service.contract.test.cjs`: the mocks now behave like the database (the `>= today` filter and the latest-before-today query) and fail if availability ever loads every booking. New cases: a truck's next job and the ones after it, reading only those bookings; a truck with nothing ahead showing its latest finished job; one page with each filter, the search on the driver's name, the filter menus and a page past the end; checking page and filter values; one truck's details.
- `bms-dispatch-service/test/assignment-timing.test.cjs`: its availability mock gets the two new calls; the test itself is unchanged.
- `bms-booking-service/src/booking/booking.by-ids.spec.ts`: reads only the asked bookings, once each; none for none; refuses anything but up to 1000 UUIDs.
- `welinc-web-bms/tests-unit/fleetSource.logic.test.ts`: the page URL and reading a page answer, including an older plain list.

## Deploy notes

The dispatch migration adds one index (`dispatch_assignments_state_service_date_idx`); run `prisma migrate deploy` with the deploy as usual. Deploy the booking service before or with dispatch, since dispatch calls its new `by-ids` route. No settings change.
