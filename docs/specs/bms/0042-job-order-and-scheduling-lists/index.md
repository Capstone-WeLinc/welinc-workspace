# Job Order and Scheduling lists: only what they show

Status: merged. Branches: `BMS/job-order-and-scheduling-lists` in `welinc-backend-bms` and `welinc-web-bms` (each into `development`); workspace branch: `docs/bms-job-order-and-scheduling-lists` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches:

- `welinc-backend-bms`:
  - **dispatch:** `src/dispatch/dispatch.service.ts`, `job-order.controller.ts`, `src/booking-client.service.ts`; new tests `job-order-page.spec.ts` and `schedule-list.spec.ts`.
  - **completion:** `src/work/work.service.ts` and `work.controller.ts`; new test `post-service-for-bookings.spec.ts`.
  - **booking:** `src/booking/booking-dashboard.ts`, `booking.service.ts`, `internal-booking.controller.ts`; new test `open-search.spec.ts`.
- `welinc-web-bms`:
  - `src/pages/operations/OperationsJobOrder.tsx`, which is also the Admin Job Order page;
  - `src/pages/operations/OperationsScheduling.tsx`;
  - `src/lib/job-order.ts` and `src/lib/paged-list.ts`.

No migration, no mobile change.

The third and fourth list pages of the lead's 2026-12-01 "add pagination" request, after Post-Service ([0038](../0038-post-service-list-paging/index.md)) and Bookings ([0041](../0041-bookings-list-paging/index.md)). Daily Sales is the last.

## Part 1: Job Order

### Problem

The Job Order page (Operations, and Admin with its three KPI cards) downloaded three whole lists on every visit, about 2 MB locally:
- every job order (`/job-order`, 435 KB);
- every post-service record (`/post-service`, 562 KB), for each job order's amount and payment status;
- every booking (`/booking`, 1 MB), for each row's details.

It then searched, filtered, counted and paged them in the browser. The slowest list took 1.5 seconds.

### What it does

**`GET /job-order/page?status=&search=&page=&pageSize=`** (dispatch; Admin, Operations). It returns:
- one page of job orders, each with its booking;
- the total and the page served;
- the three counts (total, Pending, Distributed);
- `openWithJobOrder`, the open bookings that already have a job order. The "Distribute job order" dialog leaves those out, as it did when it had the whole list.

Rules, the page's own:
- **Which job orders:** those of the full list, on a complete confirmed assignment, newest first.
- **Status:** "distributed" in any case is Distributed; everything else is Pending.
- **Search:** the job order number (or id), the client or the booking number, as typed, ignoring case.
- **Booking numbers:** they live in booking, so dispatch reads a short summary of every listed job order's booking (spec 0038's internal `POST /internal/booking/summaries`). Full bookings are read only for the rows shown.

**`POST /post-service/for-bookings`** (completion; Admin, CS, Operations) returns the post-service records of up to 1,000 bookings, with the full list's rules: ready in dispatch, report submitted, not cancelled. The page asks for its shown rows' records and takes each one's amount and payment status, exactly as it did with the whole list (`withPostService` in `src/lib/job-order.ts`).

**The page.** It asks for the page it shows through the shared `usePagedList` hook (spec 0041, which now also passes on extra fields such as `openWithJobOrder`). The KPI cards read the counts. The PDF report fetches every filtered row when clicked. The job order PDF and the details dialog use the row's own booking. Generating a job order uses the chosen schedule, which already carries its booking.

## Part 2: Scheduling

### Problem

The schedule list (`GET /scheduling`, and `GET /job-order/assigned-bookings`, which is built from it) is small: only bookings For Plotting, Rescheduled or Assigned (28 locally). But dispatch built it from every booking and every confirmed assignment, keeping only those statuses. The Operations Scheduling page also downloaded every booking, only to read the booking number each schedule row already has.

### What it does

- **Booking's internal search** (`POST /internal/booking/search`, spec 0033) can leave out the date range when every status asked for is an open one: For Plotting, For Verification, Assigned, Rescheduled, Discrepancy, For Correction, Confirmed or Scheduled. Completed and Cancelled still need a range, so the search can't read the whole history. A new `newestFirst` option lists bookings in `GET /booking`'s order.
- **Dispatch's `schedules()`** asks booking only for For Plotting, Rescheduled and Assigned bookings, newest first, and reads only their confirmed assignments. Its answer, and the assigned bookings built from it, are unchanged byte for byte.
- **The Operations Scheduling page** no longer loads `/booking`; it shows each schedule's own booking number, the same value.

The schedule list stays a whole list. It holds open bookings only, so it doesn't grow with the history, and the pages page it as before.

## Not in this change

The full `GET /job-order`, `GET /post-service` and `GET /booking` still answer, for anything that needs a whole list. The Daily Sales pages are the last list change.

## Testing

- `bms-dispatch-service/src/dispatch/job-order-page.spec.ts`:
  - the counts (Distributed in any case);
  - the search on job order number, client and booking number, as typed;
  - the status filter, and the page clamped with each row's booking, number and amount;
  - `openWithJobOrder` for open bookings only;
  - a missing booking still failing the list;
  - the query checks.
- `bms-completion-service/src/work/post-service-for-bookings.spec.ts`: ready, submitted and not cancelled; the limits.
- `bms-booking-service/src/booking/open-search.spec.ts`: open statuses without dates, newest first; the range kept; Completed and Cancelled refused without one.
- `bms-dispatch-service/src/dispatch/schedule-list.spec.ts`: only open bookings asked for, only their assignments read, never every booking.

## Deploy notes

Deploy `welinc-backend-bms` (booking, dispatch and completion together) before or with the web: the Job Order page calls the new routes, and dispatch's schedule list uses booking's new search option. No migration, no settings change.
