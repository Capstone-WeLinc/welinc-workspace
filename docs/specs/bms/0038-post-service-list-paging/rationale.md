# 0038. Post-Service list one page at a time: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

With the dashboards, reports and projection done (specs 0032 to 0037), the "add pagination" part of the lead's request remained: five list pages still downloaded their whole list. On 2026-12-01 the BMS group chose to take them slowest first, one spec each. Post-Service was the slowest at 1.3 to 3 seconds, built with about 2,000 queries per load.

## Decision 1: filter on the server with the page's own rules

### Option 1: page the full list on the server and leave filtering to the page

**Pros:** small.
**Cons:** the tabs, search, dates and counts work on the whole list, so the page would still need every record.

### Option 2: the server filters, counts and pages (chosen)

**Pros:** the page asks for what it shows, with its filters.
**Cons:** the server must follow each page's rules exactly. The two pages differ in small ways (trimmed search, which records count as pending), so the route takes `rules=admin` or `rules=cs`, and both sets are checked against the old pages' own code.

## Decision 2: read short summaries across services, not completion's own copy

A record belongs on the list when dispatch says it's ready, completion has a submitted report, and booking says it isn't cancelled. The search and dates use the booking's number, client and date.

Completion keeps a copy of the booking number, client and date on each work record, but it is written once and never updated. Filtering on it could give different answers from the old page. So completion asks dispatch which records are ready, and booking for a short summary of each. That is still one read per request over all submitted records, but about 100 bytes each with no per-record queries, instead of 400 KB built with 2,000 queries. Keeping completion's copy current would remove even that; it would be its own change.

## Decision 3: full rows only for the page shown

Rows with payments need three queries for any number of bookings (work records, verified collections, their refunds). They are built only for the page shown, or for every filtered row when the page asks for all rows or exports.

## Decision 4: keep the full list, made faster

The Job Order pages read payment amounts from `GET /post-service` until their own change, so it stays. Building its rows with the same three batched queries makes it faster with a byte-for-byte identical answer.

## Decision 5: look a booking up by alias

The pages save a record by its alias (`WL-…`), and completion found the booking by reading every booking. A lookup by the unique alias gives the same booking, and the same 404 when there is none.

## Decision 6: the search waits for typing to stop

Filtering in the browser was instant. Sent to the server, each keystroke would be a request, so the search is sent 250 ms after typing stops. The result is the same once it settles.
