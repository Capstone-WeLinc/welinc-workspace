# 0036. Admin Reports page counted in the database: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

While checking spec 0034 on 2026-12-01, the BMS group found the Admin Reports page downloads five full lists every 15 seconds and builds the Daily and Monthly reports in the browser. The group took it after the `/job-order` fix (0035) and before the projection.

## Decision 1: count in the analytics database

### Option 1: new bounded endpoints in booking, dispatch and completion

**Pros:** no projection change.
**Cons:**
- Each filter crosses services: the service is on the booking, the vehicle on the dispatch assignment, and the payments in completion.
- Lists of booking ids would move between services for every filter.
- The page would keep most of its logic.

### Option 2: the analytics read model, with the sales rows added (chosen)

**Pros:**
- The projection already fetched every verified collection and refund each run; it now also keeps them as rows.
- Both reports become a few SQL queries with one join for the filters, like the Operational Report in 0034.
- No new calls between services.

**Cons:**
- The reports are as fresh as the projection (about 10 seconds).
- The projection writes one more table per run until its own change makes it incremental.

## Decision 2: the server sends counts, the page keeps the last steps

The server sends:
- today's bookings, which is one day, so a short list;
- trips, statuses and sales already grouped by month.

The page keeps sorting today's bookings by time, the hourly chart, the month list and the status order, with the same code as before. This kept the change to the page's data code only, and let every figure be compared screen by screen against the old page.

## Decision 3: keep the page's rules, including the odd ones

The reports had to look exactly the same, so the server follows the page's rules even where they differ from other screens:
- **Exact service match:** "Office Pull out" matches nothing.
- **Revenue:** includes BPI payments, but the method breakdown lists only Cash, BDO, GCash and Xendit.
- **Completed jobs today:** includes bookings with a positive sales row today, whatever their date.

Changing any of these is a decision for the reports' owners, not part of this change.

## Decision 4: save what the open tab shows

The automatic save recalculated five series from the full lists on every tab, and nothing reads saved reports back. Keeping them would have meant new server endpoints for data no one views. Saving what the tab shows keeps a useful record and needs nothing extra. The Daily save's date was the first day of a 12-month range, which was wrong; it is now today's.

## Decision 5: the projection skips the sales table until it exists

The projection is in `welinc-backend-bms` and the table comes from the analytics migration, so either repo can deploy first. If the table is missing, a failed insert would roll back the projection's whole run and stop all analytics updates. Checking for the table and skipping the rows keeps the projection working.
