# Dashboards: counted in the database, short lists only

Status: merged. Backend branch: `BMS/dashboards-db-count-and-paging` in `welinc-backend-bms` (into `development`); web branch: `BMS/dashboards-db-count-and-paging` in `welinc-web-bms` (into `development`); workspace branch: `docs/bms-dashboards-db-count-and-paging` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms`:

- booking: new `src/booking/booking-dashboard.ts`; `booking.service.ts`, `booking.controller.ts`, `internal-booking.controller.ts`; `prisma/schema.prisma` and one migration (two indexes).
- dispatch: `src/dispatch/dispatch.service.ts`, `scheduling.controller.ts`, `internal-dispatch.controller.ts`, `src/booking-client.service.ts`.
- completion: `src/work/work.service.ts` and `work.controller.ts`, `src/collections/collections.service.ts` and `collections.controller.ts`, `src/booking-client.service.ts`, `src/dispatch-client.service.ts`.
- New tests: `booking-dashboard.spec.ts`, `scheduling-dashboard.spec.ts`, `completion-dashboard.spec.ts`.

Touches `welinc-web-bms`: `src/pages/admin/AdminDashboard.tsx`, `src/pages/operations/OperationsDashboard.tsx`, `src/pages/customerservice/CsDashboard.tsx`, and `src/lib/job-order.ts` (one helper exported). No mobile change. No other page or endpoint changes.

The second of two parts of the lead's request (2026-12-01): "dashboard and vehicle availability endpoints load all the bookings and count them in code; do it in the database and add pagination". Vehicle availability was [spec 0032](../0032-availability-db-count-and-paging/index.md).

## Problem

Each dashboard refreshed every 15 seconds and on every focus, and each time it downloaded complete lists and counted them in the browser:

| Dashboard | Full lists it downloaded |
|---|---|
| Admin | every booking, every schedule, every job order and post-service record (twice), every sale |
| Operations | every schedule, every job order and post-service record |
| Customer Service | every booking, every post-service record |

On the server those lists were themselves built from every booking: `/scheduling` and `/post-service` load the whole bookings table, and `/job-order` asks the booking service once per job order. Locally (741 bookings, 691 job orders) `/booking` was 1 MB and took 6 seconds, `/post-service` 9 seconds, and `/job-order` failed outright: its hundreds of parallel lookups used up the booking service's database connections ("timeout exceeded when trying to connect"). A year of reseeded data on staging makes all of this worse; it fits the "Live data couldn't be loaded" banner seen on the staging dashboard.

## What it does

Each service counts its own part in its database and answers with the counts and short lists the dashboards show. Nothing sends every booking any more.

| New endpoint | Who | What it answers |
|---|---|---|
| `GET /booking/dashboard` (booking) | Admin, CS | the trend chart's bookings per service date (this week and this year, cancelled left out); today's bookings; the 5 latest; bookings received today; bookings in the next 7 days; bookings still to plot whose date has gone by |
| `GET /scheduling/dashboard` (dispatch) | Admin, Operations | today's jobs (each with its job order's truck); unassigned bookings before today and in the next 7 days; job orders to distribute: how many, and the first 5, soonest first |
| `GET /post-service/dashboard` (completion) | Admin, CS | open issues, and work to verify |
| `GET /daily-sales/revenue` (completion) | Admin | today's and this month's revenue |

How each is counted:

- **Bookings:** `count` and `groupBy` queries on the bookings table, by service date and status, with two new indexes (`date`, and `status, date`). "Today" is Manila's.
- **Schedules:** dispatch asks the booking service (new internal `POST /internal/booking/search`, by status and a bounded date range) only for today's schedulable bookings and the ones still to plot up to 7 days ahead, then reads only those bookings' assignments.
- **Job orders to distribute:** counted from job orders that aren't Distributed with a complete confirmed assignment, the rule the job order list applied; only the 5 shown read their booking (one `by-ids` call, spec 0032).
- **Post-service:** only work outcomes not yet finalized can be an open issue or "to verify", so only those are read, then checked the way the post-service list checks them (details recorded, ready in dispatch, booking not cancelled). Dispatch's readiness check takes an optional list of bookings (new internal `POST /internal/dispatch/post-service-ready`), so the whole history isn't sent back.
- **Revenue:** only this month's verified collections and refunds (refunds of verified collections, as in the sales list), and only their bookings' statuses, to leave out cancelled bookings as before.

**Pagination.** The dashboards show short lists with a "View all" link to the full page. The server now sends only what is shown: today's jobs and bookings (one day), the 5 latest bookings, and the first 5 job orders to distribute with the total for "View all (n)".

**What the pages still decide.** Whether one of today's unassigned bookings has passed its pickup time depends on the clock, so the server sends today's list and the page decides, as before. A past date is always past, so those are counted on the server.

**What doesn't change.** Every number, card, list, chart, link and colour on the three dashboards is the same; only where the numbers come from changes. The regular list endpoints (`/booking`, `/scheduling`, `/job-order`, `/post-service`, `/daily-sales`) are unchanged for the pages that use them.

## Not in this change

- The CS dashboard still reads its own submissions (`/approvals/mine`) and today's sales (`/daily-sales?completedOnly=true`, `/daily-sales/summary`). They load sales and approvals, not bookings, so they were left out of this request; they can be their own change if the lead wants them.
- The regular list endpoints and their pages, including `/job-order`'s one-call-per-job-order lookup, which still overloads the booking service on a large history. Worth its own change.
- Before today and in the next 7 days, "unassigned" reads bookings marked For Plotting or Rescheduled; a booking marked Assigned has its confirmed assignment (dispatch sets that status when it confirms one).

## Testing

- `bms-booking-service/src/booking/booking-dashboard.spec.ts`: the trend range across a year end, Manila's today, each count's database filter (cancelled left out, nothing reads the whole table), and the internal search's checks.
- `bms-dispatch-service/src/dispatch/scheduling-dashboard.spec.ts`: today's jobs with their job order truck, the unassigned counts before today and up to day 7, job orders to distribute (only complete assignments, soonest first, only the shown ones read), and never loading every booking.
- `bms-completion-service/src/work/completion-dashboard.spec.ts`: open issues and "to verify" against each rule of the old list; nothing asked when nothing is open; revenue for today and the month, with a refund of last month's sale, a refund of an unverified collection, and a cancelled booking.

## Deploy notes

The booking migration adds two indexes (`bookings_date_idx`, `bookings_status_date_idx`); run `prisma migrate deploy` with the deploy as usual. Deploy the backend before or with the web: the dashboards call the new endpoints. Within the backend, booking's new internal search and dispatch's new readiness route are used by dispatch and completion, so deploy the three services together. No settings change.
