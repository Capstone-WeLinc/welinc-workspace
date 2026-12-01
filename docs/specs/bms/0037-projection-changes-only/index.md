# Analytics projection: only what changed

Status: merged. Backend branch: `BMS/projection-changes-only` in `welinc-backend-bms` (into `development`); workspace branch: `docs/bms-projection-changes-only` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms` only:

- **Projection:** new `bms-analytics-projection/sync.mjs`; `worker.mjs`, `sales.mjs`, `scripts/build.mjs` and `package.json`. New test `test/sync.test.mjs`.
- **Booking:** `src/booking/booking.service.ts` and `internal-booking.controller.ts`; `prisma/schema.prisma` and one migration (an index on `bookings.updated_at`). New test `changed-since.spec.ts`.
- **Dispatch:** `src/dispatch/internal-dispatch.controller.ts`; `prisma/schema.prisma` and one migration (`dispatch_assignments.changed_at`). New test `projection-changes.spec.ts`.
- **Completion:** `src/internal-completion.controller.ts`; `prisma/schema.prisma` and one migration (`collections.changed_at`, `refunds.changed_at`, an index on `work_outcomes.updated_at`). New test `projection-changes.spec.ts`.

No change to the analytics service, the web or any page. The analytics database's tables and their contents stay the same.

The last part of the lead's request (2026-12-01) to stop loading every booking, after specs 0032 to 0036. Those moved the dashboards and reports onto the analytics read model, so the projection that fills it now matters for four reports: Operational, AI Demand Forecast, Daily and Monthly.

## Problem

Every 10 seconds, the projection read everything:
- every booking from booking;
- every confirmed assignment from dispatch;
- every work outcome, verified collection and synced refund from completion.

It then rewrote every booking in the analytics database, three statements per booking. Locally (741 bookings) that is 2.7 MB read and about 2,200 statements every 10 seconds. Each read has an 8-second limit. With a year of reseeded data a read can pass it; the run then fails and the analytics data stops updating, while the reports keep showing it.

## What it does

**Two kinds of run.**
- **Full:** what it did before, unchanged. It reads everything, rewrites it and removes bookings that are gone. It runs when the projection starts, once an hour after that (`PROJECTION_FULL_SYNC_MS`, default 3,600,000) as a safety net, and right after any failed run, so a failure never leaves a gap.
- **Changes:** every 10 seconds otherwise. It asks each service only for what changed since the last run started, minus a minute of overlap:
  - booking: `GET /internal/booking?since=`;
  - dispatch: `GET /internal/dispatch/assignments?since=`, assignments in any state, so one that stops being confirmed is seen;
  - completion: `GET /internal/completion/read-model/changes?since=`, the bookings whose work outcome, collections or refunds changed.

  For those bookings only, it reads their whole picture: the booking (`by-ids`, spec 0032), the confirmed assignment (`POST /internal/dispatch/assignments/by-bookings`), and the work, verified collections and synced refunds (`POST /internal/completion/read-model/by-bookings`). It reads 500 bookings at a time. It then rewrites them with the same statements as the full run, and replaces only their sales rows. With nothing changed it reads three empty answers (23 bytes) and writes nothing.

**"Changed since" needs every change to be dated.**
- **Already dated automatically:** bookings and work outcomes, through Prisma's `@updatedAt`.
- **Dispatch assignments:** they had an `updatedAt` set by hand, on only some writes, and the tracking page shows it. They get a new `changed_at` column that Prisma sets on every write, and `updatedAt` stays as it was.
- **Collections and refunds:** they had no such column; they get `changed_at` the same way. A refund becoming "synced" now changes it.
- **Indexes:** the four "changed since" lookups each have an index.

**Payment method order.** The projection takes a booking's last verified collection as its payment method. The full read model returned collections in no set order; it and the new per-booking lookup now both return them in creation order. No local booking has more than one verified collection, so nothing changes in the local data.

## Not in this change

- The full run itself is still a full reload, once an hour instead of every 10 seconds.
- Bookings are never deleted, so only the full run removes a booking that is gone (within the hour).

## Testing

- `bms-analytics-projection/test/sync.test.mjs`:
  - an idle "changes" run reads three answers and writes nothing;
  - a changed booking, assignment or payment in any service rewrites exactly those bookings from all three services;
  - an assignment no longer confirmed is removed;
  - only those bookings' sales rows are replaced;
  - lookups go 500 at a time;
  - the full run still removes bookings that are gone;
  - a failure rolls back.
- `bms-booking-service/src/booking/changed-since.spec.ts`, `bms-dispatch-service/src/dispatch/projection-changes.spec.ts`, `bms-completion-service/src/projection-changes.spec.ts`: each "changed since" and per-booking route, and their checks.

## Deploy notes

- **Migrations:** run `prisma migrate deploy` for booking, dispatch and completion, as the deploy does. Each adds a column or an index with `IF NOT EXISTS`.
- **Order:** deploy the three services before or with the projection. If the projection goes first, its "changes" runs fail on the missing routes; each failure makes the next run a full one, so it keeps updating every 20 seconds or so, as before, until the services arrive.
- **Settings:** none required. `PROJECTION_FULL_SYNC_MS` is optional.
