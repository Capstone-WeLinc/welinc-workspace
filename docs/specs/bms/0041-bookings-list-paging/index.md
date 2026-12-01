# Bookings list: one page at a time

Status: merged. Branches: `BMS/bookings-list-paging` in `welinc-backend-bms` and `welinc-web-bms` (each into `development`); workspace branch: `docs/bms-bookings-list-paging` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches:

- `welinc-backend-bms`, booking only: new `bms-booking-service/src/booking/booking-page.ts`; `booking.service.ts` and `booking.controller.ts`; new test `booking-page.spec.ts`.
- `welinc-web-bms`: new `src/lib/paged-list.ts`; `src/pages/admin/BookingModule.tsx` and `src/pages/customerservice/CsBookings.tsx`.

No migration, no mobile change.

The second of the list-page changes (the "add pagination" part of the lead's 2026-12-01 request), after Post-Service in [0038](../0038-post-service-list-paging/index.md). Job Order, Daily Sales and Scheduling follow, each as its own spec.

## Problem

The Admin and CS Bookings pages downloaded every booking (`GET /booking`; locally 741 bookings, 1 MB) and filtered, counted and paged them in the browser:
- **Admin Bookings:** every 5 seconds while it was open, and again on every focus.
- **CS Bookings:** once on load, and again after every edit or new booking.

They show 8 rows by default. A year of reseeded data makes every load bigger.

## What it does

**`GET /booking/page?status=&search=&dateFrom=&dateTo=&page=&pageSize=`** (booking; Admin, Operations, Customer Service). It answers with:
- one page of full booking rows, the same rows `GET /booking` returns;
- the total and the page served;
- the six counts on the pages' cards.

Everything is filtered and counted in the booking database, with the pages' own rules (identical on both pages):

- **Status:** the displayed status. Confirmed and Scheduled show as Assigned, and Discrepancy and For Correction as For Plotting (`normalizeBookingStatus`).
- **Search:** the booking number or the client, ignoring case, as typed (not trimmed).
- **Dates:** the booking date's first 10 characters. Every booking date is `YYYY-MM-DD`.
- **Order:** newest booking first.
- **Counts:** over every booking, whatever the filters.
- **`pageSize=all`:** the pages' "All rows" choice.

**The pages.** Both ask for the page they show through a new shared hook, `usePagedList`, also meant for the next list pages. The status, search, dates, page and page size go to the server. The KPI cards read the counts. The search is sent 250 ms after typing stops.
- **Admin page:** still refreshes the page shown every 5 seconds, on focus and when a booking's status changes.
- **CS page:** still refreshes after an edit, a flagged discrepancy or a new booking.
- **Both:** the status and date links (`?status=`, `?date=`, `?to=`) work as before.

`GET /booking` still answers, for the pages and services that need the whole list.

## Not in this change

- **The Operations Job Order and Scheduling pages:** they still read the whole booking list, to look up the bookings behind their own job orders and schedules. They are changed in their own specs (Job Order and Scheduling are the next list pages).
- **A booking date that isn't `YYYY-MM-DD`:** the pages read such a date in the browser's time zone, and the server can't. None exists, since booking always stores `YYYY-MM-DD`. If one ever did, the date filters would leave it out.

## Testing

`bms-booking-service/src/booking/booking-page.spec.ts`:
- the six counts by displayed status, whatever the filters;
- the status groups (For Plotting with Discrepancy and For Correction; Assigned with Confirmed and Scheduled);
- the search lowered as typed;
- the date bounds;
- newest first, the page clamped to the last one, and "all";
- the query checks.

## Deploy notes

Deploy `welinc-backend-bms` (booking) before or with the web: the pages call the new route. No migration, no settings change.
