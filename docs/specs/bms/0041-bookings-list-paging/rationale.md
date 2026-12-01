# 0041. Bookings list one page at a time: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

The list pages are the "add pagination" part of the lead's 2026-12-01 request, taken slowest first (see spec 0038). Bookings was next: the biggest download (1 MB locally), every 5 seconds on the Admin page.

## Decision 1: count and filter in the booking database

Unlike Post-Service, everything these pages filter on lives in the booking service's own table: status, booking number, client and date. So the whole page is one count query and one page query in SQL, plus one count per status for the cards, with nothing read from other services.

## Decision 2: keep the pages' exact rules

- **Status:** the pages filter and count by the displayed status. The server maps each displayed status to the raw statuses behind it (For Plotting with Discrepancy and For Correction; Assigned with Confirmed and Scheduled).
- **Search:** the pages lowered the text but didn't trim it. The server does the same, with `position()`, so `%`, `_` and quotes in a search are plain text, as in the browser.
- **Checking it:** all 33 checked combinations came out identical to the old code.

## Decision 3: one shared hook for the list pages

Spec 0038 gave Post-Service its own hook. Bookings needs the same thing with different filters and counts, and so will Job Order, Daily Sales and Scheduling. `usePagedList` takes the route, the filters, the page, the page size and the empty counts. 0038's hook stays as it is, merged and working.

## Decision 4: keep the refresh behaviour

The Admin page refreshed every 5 seconds, on focus and on a booking status change; the CS page after its own changes. Both still do, but each refresh is now one page (0.2 to 70 KB) instead of the whole list (1 MB).

## Decision 5: leave the Operations lookups to their own pages' specs

The Operations Job Order and Scheduling pages read the booking list only to find the bookings behind their own rows. Those pages are the next list specs, which can look up just those bookings, so changing them twice made no sense.
