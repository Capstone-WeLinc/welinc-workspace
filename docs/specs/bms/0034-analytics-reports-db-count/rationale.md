# 0034. Analytics reports counted in the database: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

On 2026-12-01, after specs 0032 and 0033, the BMS group checked `welinc-backend-bms-analytics-ai` for the same problem the lead reported: loading every booking and counting in code. The Operational Report read every record from four BMS services, and the forecast read every booking row. The same check found the problem in the Admin Reports page and the analytics projection. The group chose the order: this service first, then the Reports page, then the projection.

## Decision 1: count the Operational Report in the analytics database

### Option 1: new counting endpoints in booking, dispatch and completion

**Pros:** each count runs where the data lives.
**Cons:** the Services and Vehicle filters cross services (the service is on the booking, the vehicle on the dispatch assignment), so no single database could apply them. Every filter would mean moving lists of booking ids between services.

### Option 2: count in the analytics read model (chosen)

**Pros:**
- The analytics database already holds a copy of each booking's service, date and status, its confirmed vehicle and its completion date, refreshed by the projection.
- The forecast already reads it.
- Both filters can be applied with one join.

**Cons:**
- The report is as fresh as the projection, normally about 10 seconds.
- Job orders aren't in the copy, so dispatch counts those.

## Decision 2: return groups, and keep the definitions in code

The queries return bookings grouped by exactly what the filters look at (service names and confirmed vehicle), plus the close month for closed jobs. The page code then filters and adds up the groups with the same `matchesService` as before. Service matching (letters only, case-insensitive, "contains") stays in one place, the groups are small (services × vehicles), and `computeOperationalReport` groups the full lists the same way in code, so the existing tests still check every definition.

## Decision 3: dispatch counts job orders, and lists their bookings only for a filter

Without a filter, the report needs only two numbers, so dispatch returns counts. With a filter it needs each job order's booking, so dispatch lists booking ids for the range only, and the analytics database groups those bookings. The rule matches the job order list the report used to read, including its hidden condition: a job order only appears once its confirmed assignment is complete (helpers, plus a driver or Subcon).

## Decision 4: group the forecast's bookings in SQL, with the crew rule in SQL too

The forecast needs each booking's day, service, cancellation and crew. Grouping by those turns a year of rows into a few hundred. The crew rule reads the notes with a regular expression, so the same pattern runs in PostgreSQL, with `[0-9]` for digits as in JavaScript. It was checked against the JavaScript version on 16 sample notes, including notes that span lines and notes with more than one resource line: all identical.

## Decision 5: limit the forecast's assignments to the forecast days

The resource plan only reads assignments on forecast days. `/dispatch/assignments` gets an optional date range instead of a new endpoint. Without dates it answers as before, so the Admin Reports page keeps working until its own change.

## Decision 6: remove `GET /data/booking` instead of paging it

Nothing in the web, mobile or other services calls it. Paging an unused endpoint would keep a route that returns every booking to anyone signed in.

## Decision 7: `IF NOT EXISTS` on the index

The local analytics database had an index named `bookings_date_idx` from an older migration (`20261115120000_bms_analytics_database`) that is no longer in the repo. Staging may or may not have it, so the migration creates it only when it is missing.
