# 0032. Vehicle & Team Availability counted in the database, paged on the server: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

On 2026-12-01 the shared lead said they would raise staging's resources for the BMS services, but that the BMS dashboard and vehicle availability endpoints load all bookings and count them in code. That has to happen in the database, with pagination, because staging's reseed is a year of data. The BMS group agreed to do vehicle availability first and the dashboards in a separate change, so each is smaller to review.

## Decision 1: where the work moves

### Option 1: keep the endpoint, cache its answer

**Pros:** smallest code change.
**Cons:** the first load after each expiry still reads a year of assignments and every booking; it doesn't do what the lead asked.

### Option 2: filter in the database, read only the bookings shown (chosen)

**Pros:** what the lead asked. The assignment query reads today onward plus one row per truck; the booking service returns only the bookings on screen. The work no longer grows with history.
**Cons:** a new internal route in the booking service, one migration, and a raw query for "latest per truck" (Prisma has no `DISTINCT ON`).

## Decision 2: how bookings are fetched

### Option 1: one internal call per booking (`GET /internal/booking/:id`)

**Pros:** no new route.
**Cons:** many calls per page; the job order list already suffers from this pattern.

### Option 2: one lookup by ids (chosen)

**Pros:** one call per page (batches of 500); validated UUIDs; capped at 1000.
**Cons:** one new internal route.

A `POST` with the ids in the body, not a long query string, so a page with many upcoming jobs can't hit URL length limits.

## Decision 3: where search and filters run

### Option 1: page on the server, keep filtering in the browser

**Pros:** smaller server change.
**Cons:** the browser would only filter the page it has, so a search would miss trucks on other pages.

### Option 2: search, filter and page on the server (chosen)

**Pros:** correct results with pagination; the browser only gets 12 trucks.
**Cons:** the page's filter rules now live on the server too. They are written to match the page's own rules field by field, and the tests cover each filter.

The status filter doesn't need any booking: it uses the truck's status and whether it is booked today, which dispatch knows from its own assignments. So the server can filter the whole fleet and read bookings only for the page.

## Decision 4: keep the old answer without `page`

The endpoint still answers the whole list when `page` is missing, so an older web build keeps working during a deploy. It now uses the same database-side reading, so it no longer loads every booking either.

## Decision 5: the drivers and helpers tabs stay as they are

They list the crew from Auth (a few dozen people) and never touched bookings, so they are outside the lead's request. Their paging stays in the browser.
