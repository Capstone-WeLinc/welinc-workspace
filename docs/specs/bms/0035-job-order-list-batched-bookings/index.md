# Job order list: bookings read in one batched lookup

Status: merged. Backend branch: `BMS/job-order-list-batched-bookings` in `welinc-backend-bms` (into `development`); workspace branch: `docs/bms-job-order-list-batched-bookings` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms` (dispatch only): `bms-dispatch-service/src/dispatch/dispatch.service.ts`, and a new test `src/dispatch/job-order-list.spec.ts`. No web, mobile or other service change.

Part of the lead's request (2026-12-01) to stop loading every booking, after [0032](../0032-availability-db-count-and-paging/index.md), [0033](../0033-dashboards-db-count-and-paging/index.md) and [0034](../0034-analytics-reports-db-count/index.md). Found while checking 0034: the Admin Reports page's calls failed because of this list.

## Problem

`GET /job-order` (dispatch) lists the job orders whose confirmed assignment is complete, each with its booking number and amount. It looked each booking up with its own call to the booking service, all at once: 691 calls locally, one per job order. Each call takes a booking database connection, so the booking service ran out ("timeout exceeded when trying to connect", hundreds of times in its log) and answered 503.

The list then failed, and so did any other call that needed the booking service at that moment, such as `/post-service`.

Who calls it:
- the Admin and Operations Job Order pages;
- the Admin Reports page, together with four other full lists.

Locally it took 3.8 seconds alone, and loading the Reports page made it fail. A year of reseeded data makes each call slower and the failures likelier.

## What it does

`legacyJobOrders` asks the booking service once for every listed job order's booking, with the internal `by-ids` lookup from spec 0032. The client sends batches of 500 and the booking service reads each batch with one query. Everything else stays the same: which job orders are listed, their order, and every field, including `bookingNo`, `totalAmount` (formatted as before) and `paymentStatus`.

As before, if a listed job order's booking no longer exists, the list fails with 503 instead of showing the job order without its booking.

`GET /job-order/:id` and the other single job order routes still look up their one booking as before.

## Not in this change

- **Paging the list.** `/job-order` still returns every listed job order (435 KB locally) for the pages that filter and page it in the browser. Paging it means changing the Job Order pages too.
- **The other lists the Job Order pages load.** The web Job Order pages also load the full `/post-service` list for amounts and payment status. It is one request rather than one per job order, and it stopped failing once the booking service was no longer flooded. Paging it belongs with the Reports page change.
- **The Admin Reports page.** It still downloads five full lists for its Daily and Monthly reports; that is the next spec.

## Testing

`bms-dispatch-service/src/dispatch/job-order-list.spec.ts`:
- 1,199 listed job orders need one batched lookup and no single lookups;
- the order and the fields the web shows (booking id and number, amount as "₱1,500.00", payment status) stay the same;
- the list still fails when a booking is gone.

## Deploy notes

Dispatch only. It uses `POST /internal/booking/by-ids`, which booking has had since spec 0032. No migration, no settings change.
