# 0033. Dashboards counted in the database, short lists only: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

On 2026-12-01 the shared lead said the BMS dashboard and vehicle availability endpoints load all bookings and count them in code, and that this must happen in the database, with pagination, before staging's reseed with a year of data. Vehicle availability was done first (spec 0032). The BMS group chose the narrower reading for the dashboards: remove every path that loads all bookings, count in the database, page the lists, and leave the daily sales lists alone.

## Decision 1: one dashboard endpoint per service, not one for the whole app

### Option 1: a single `/dashboard` endpoint that gathers everything

**Pros:** one call per page.
**Cons:** one service would have to read the others' data through internal calls for every figure; BMS keeps each database inside its own service.

### Option 2: each service counts its own part (chosen)

**Pros:** every count runs in the database that holds the data; the gateway already routes each service's paths; each endpoint can be tested on its own.
**Cons:** the pages make three or four calls instead of one (still far less data than before).

## Decision 2: what stays on the page

Today's unassigned bookings leave "Today's jobs" and count as "past date" once their pickup time has passed. That depends on the clock at the moment the page refreshes, so the server sends today's short list and the page keeps deciding, with the same function as before. Every date before today is past whatever the time, so those are counted on the server.

## Decision 3: keep the old figures exactly

The rules are copied from the page code, field by field: cancelled means the status "Cancelled"; "For Plotting" includes Discrepancy and For Correction on the CS dashboard; a job order is "to distribute" when its status isn't Distributed and its assignment is complete (as the job order list counted it); revenue leaves out cancelled bookings' sales and counts refunds of verified collections on their own date. All 15 dashboard figures were checked against the old code on the local data and came out identical.

One assumption is new: before today and in the next 7 days, dispatch only asks for bookings marked For Plotting or Rescheduled. A booking marked Assigned has its confirmed assignment, because dispatch sets that status when it confirms one. Reading Assigned bookings for past dates would mean reading a year of finished jobs again.

## Decision 4: "pagination" on the dashboards

### Option 1: page controls on each dashboard list

**Pros:** literal pagination.
**Cons:** the dashboards are summaries; each list already ends in "View all", which opens the full page.

### Option 2: send only what the dashboard shows, with the total (chosen)

**Pros:** the server sends one day of jobs, the 5 latest bookings and the first 5 job orders with their total for "View all (n)". The dashboards look and work exactly as before.
**Cons:** none for the dashboards; the full pages keep their own lists.

## Decision 5: the regular list endpoints stay as they are

`/booking`, `/scheduling`, `/job-order`, `/post-service` and `/daily-sales` are used by the Booking, Scheduling, Job Order, Post-Service and Daily Sales pages. Changing them was outside the request and risks those pages. `/job-order`'s one-call-per-job-order lookup still overloads the booking service on a large history (it failed locally during these checks); it is noted as its own follow-up.
