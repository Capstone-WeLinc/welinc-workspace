# 0078: Rationale

## Problem

A suite reseed wipes VMMMS and VRMS but BMS only added rows. Staging kept old holds, handoffs, test bookings and edited demo bookings, and newer features had no data.

## Decisions

- **A separate command, not a flag in `seed`.** Wiping is destructive, so it has its own name and the add-only run stays the default (rejected: `BMS_SEED_RESET=1`, which can be left set).
- **Truncate everything but a keep list,** so a table added later is reset without anyone remembering to list it. No `CASCADE`: a kept table that depends on an emptied one stops the reset instead of losing rows.
- **Jobs go back to `npm run seed` after the reseed,** so starting a job by hand never wipes.
- **Demo outbox rows are marked delivered,** so enabling a flow later cannot send a year of made-up events.
- **Open repairs are read from VRMS** rather than invented, so BMS and VRMS agree. They are stored at version 0, so any later update from VRMS wins. If VRMS is down, the seed says so and carries on.

## Found on the way

The seed integration test had three expectations that no longer matched the app: the analytics report was read before analytics was filled, and two assumed a collection is the full booking amount (it is the balance after the down payment). They are corrected. Its fixture now has five trucks, so duplicate pairs have somewhere to appear.
