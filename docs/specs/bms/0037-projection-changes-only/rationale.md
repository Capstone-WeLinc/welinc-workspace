# 0037. Analytics projection: only what changed: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

Specs 0034 to 0036 moved the Operational, Forecast, Daily and Monthly reports onto the analytics read model. The projection that fills it reloaded everything from three services every 10 seconds, so with a year of data one slow read would stop all four reports from updating. On 2026-12-01 the BMS group chose to make it read only what changed.

## Decision 1: read what changed, not less often

### Option 1: keep the full reload, every 5 minutes, written in bulk

**Pros:** a small change, in the projection only.
**Cons:**
- Every analytics report could be 5 minutes out of date.
- Each run still reads everything.

### Option 2: ask each service for what changed since the last run (chosen)

**Pros:**
- Reports stay about 10 seconds fresh.
- An idle run reads 23 bytes, and a busy one reads only the bookings that changed.

**Cons:**
- Three services gain internal routes.
- Three tables gain a "changed at" column.

## Decision 2: a new `changed_at` column instead of reusing `updatedAt`

Dispatch assignments already had `updatedAt`, but it is set by hand on only some writes, and the tracking page shows it. Making it automatic would change what customers see. A separate column, set by Prisma on every write (`@updatedAt`), was checked for `update` and `updateMany` on all three tables, and leaves `updatedAt` untouched. No BMS code writes these tables with raw SQL, so every write goes through Prisma.

## Decision 3: a minute of overlap, and a full run every hour

A "changes" run looks back a minute further than the last run started. That covers small clock differences between services and transactions that commit a little after their timestamp. Rewriting a booking twice gives the same row, so the overlap costs nothing but a few repeated rows.

The hourly full run is a safety net for anything the "changed since" questions could miss, and it is the only thing that removes bookings that are gone. Bookings are never deleted in BMS, so that is rare.

A failed run makes the next one a full run. Nothing changed during the failure is lost, since the full run reads everything. And if the projection is deployed before the services that answer "changed since", it simply keeps working the old way until they arrive.

## Decision 4: rewrite a changed booking from all three services

A change in one service (a payment, say) still rewrites the whole booking row: its booking, assignment, work and payments. That keeps one code path for writing a booking, the full run's own loop, so the two kinds of run can't drift apart.

## Decision 5: collections in creation order

The payment method shown is the booking's last verified collection. With no order, the full run and the new per-booking lookup could pick different ones, so both now sort by creation time.
