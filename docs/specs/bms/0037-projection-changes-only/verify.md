# Verify: analytics projection reads only what changed · spec 0037

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `welinc-backend-bms`: `npm run audit:ci`, `typecheck`, `lint:ci`, `build` and `npm test` pass, including the new tests (projection 5, booking 2, dispatch 3, completion 2)
- [x] Prisma sets `changed_at` on both `update` and `updateMany` for dispatch assignments, collections and refunds (checked in the running containers with writes that change no data); the assignment's own `updatedAt` stays as it was
- [x] The three services' schemas and databases agree on everything this change adds (the older differences `prisma migrate diff` shows are unrelated)

## Projection, locally

- [x] After the change, a full run writes exactly what the old projection wrote: the same content fingerprint for `bookings` (741), `scheduled_bookings` (691), `bms_sales` (672) and `bms_projection_rows` (741)
- [x] It runs a full run at start, then "changes" runs every 10 seconds; with nothing changed, a run reads 23 bytes in about 25 ms instead of 2.7 MB (about 1 MB of bookings, 0.5 MB of assignments and 1.2 MB of completion data), and writes nothing
- [x] Each kind of change reached the analytics copy through a "changes" run, within one or two runs, and so did undoing it:
  - a booking field;
  - an assignment field;
  - an assignment that stops being confirmed (removed) and is confirmed again;
  - a verified payment that stops being verified (sales row and amount paid removed, status Pending) and is verified again;
  - a work outcome field
- [x] After undoing the test changes and a full run, the fingerprint matched the original exactly
- [x] The hourly full run is on a timer: a second worker run with `PROJECTION_FULL_SYNC_MS=60000` did a full run at start (13:10:50), "changes" runs every 10 seconds, and another full run 62 seconds later (13:11:52)
- [x] Re-run on the running stack: all nine change checks passed again (every source value and timestamp restored exactly afterwards), the fingerprint matched the original, an idle run read 23 bytes, and the reports matched (16 of 16, 21 of 21)
- [x] A failed run makes the next one full: with dispatch down, 48 runs failed, and the first run after it came back was a full run (the projection hadn't restarted), followed by "changes" runs again
- [x] The reports that read the analytics copy still give the old answers: Daily and Monthly 16 of 16 (spec 0036), Operational and Forecast 21 of 21 (spec 0034)

## Staging

- [ ] After the reseed: the projection's log shows "changes" runs every 10 seconds and a full run each hour, and the Reports page's figures follow new bookings and payments within about 10 seconds
