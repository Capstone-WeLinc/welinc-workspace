# Why

## Context

- Staging's Pending Review tab looked empty and the page showed "Booking service returned 500" on and off. Its Network tab showed 503 from the API, a 51 second load once, and counts of 7,485 records in total.
- Pending Review being empty on its own was the seed (it finalizes every record); the error was a separate problem.

## Options

1. **Limit how many batches are sent at once and keep booking's message** (chosen).
   - Pros: small, one file, no change to results, removes the burst that can run booking's 5 connections dry, and the next failure explains itself.
   - Cons: the page still reads every submitted record on each load, so it stays slow while the data is large.
2. **Raise the booking pool size.** Pros: no code change. Cons: costs database connections, only hides the burst, and the Azure database has a connection limit shared by every service.
3. **Move the Post-Service filtering into the booking service.** Pros: the proper fix for the load time. Cons: a larger change across two services; better decided after seeing option 1 on staging.
4. **Cache the list in the completion service.** Cons: stale rows after a submit or finalize, and extra invalidation rules.

## Rationale

- Option 1 first: it fixes what the evidence shows (a burst against a small pool) at the lowest risk, and gives the real reason if something else is wrong.
- 3 batches at a time leaves 2 of staging's 5 connections for everything else, including the projection worker.
- The cause was found from the browser's Network tab, not from staging's logs, which were not available. If the booking logs show a different cause, this spec should say so.
