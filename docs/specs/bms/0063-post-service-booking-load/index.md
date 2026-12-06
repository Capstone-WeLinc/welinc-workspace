# Post-Service page: ask booking a few batches at a time

Status: merged. Backend branch `BMS/post-service-booking-load`, spec branch `docs/bms-post-service-booking-load`.

Touches only the BMS completion service (`welinc-backend-bms/bms-completion-service/src/booking-client.service.ts`).

## Problem

On staging the Post-Service page (CS and Admin) sometimes showed "Unable to load Post-Service records — Booking service returned 500", and when it did load it took 2 to 4 seconds, once about 50 seconds before failing with 503.

The page reads every submitted work record, about 7,500 on staging, and asks the booking service about all of them on every load and every tab click. The ids go in batches of 500, all 15 batches sent at the same moment. Staging's booking service has 5 database connections and gives up waiting for one after 1.9 seconds, so a burst can make a batch fail and the whole page fail with it. The error text also hid booking's own reason.

## What it does

- Asks the booking service for at most 3 batches at a time (`summaries` and `by-ids`), leaving connections free for other callers. The answers come back in the same order as before.
- When booking answers with an error, the error now carries booking's own message: `Booking service returned 500: <reason>`. Dispatch's client already did this.

## Not changed

- What the page returns: same rows, counts, tabs and paging.
- Batch size (500), the 8 second timeout, the booking service, its pool size and the database.
- The page still reads every submitted record for each load. Moving the filtering into the booking service is a larger change, left for later if this is not enough.

## Testing

See [verify.md](verify.md).

## Deploy notes

Completion service only. No migration, no new setting. After it is deployed, reload Post-Service on staging a few times.
