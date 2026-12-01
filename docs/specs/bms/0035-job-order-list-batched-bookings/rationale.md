# 0035. Job order list: bookings read in one batched lookup: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

While checking spec 0034 on 2026-12-01, the Admin Reports page's `/job-order` call failed with 503. Putting dispatch back to `development` showed the failure predates 0034. The booking service's log showed the cause: hundreds of "timeout exceeded when trying to connect" errors, one booking lookup per job order. The Job Order pages use the same list, and the planned Reports page change wouldn't fix them, so the BMS group made this its own change first.

## Decision 1: one batched lookup, not a new endpoint

### Option 1: return the booking number and amount from a join in dispatch

**Pros:** no call to booking at all.
**Cons:** dispatch doesn't hold the booking number or the current amount, and BMS keeps each database inside its own service.

### Option 2: use the existing `by-ids` lookup (chosen)

**Pros:**
- One call per 500 job orders instead of one per job order.
- `by-ids` already exists (spec 0032) and reads each batch with one query.
- No change to booking, the web or the answer.

**Cons:** the list still carries every job order.

## Decision 2: keep failing when a booking is gone

The old list failed with 503 when a single job order's booking couldn't be found. Showing such a job order with no booking number would be a new behaviour that the pages don't expect, so the list keeps failing, with a message naming the booking.

## Decision 3: no paging in this change

The Job Order pages filter, search and page the whole list in the browser. Paging on the server means changing those pages and their filters, which is a bigger change with more risk. The flood of calls was what broke things; with it gone, the list answered in under a second locally, and the pages and the Reports page loaded with no failed calls. Paging stays possible later.
