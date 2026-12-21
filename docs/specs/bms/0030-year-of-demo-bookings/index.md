# BMS demo seed: a year of bookings on the real fleet

Status: pushed, not yet in a pull request. Backend branch: `BMS/year-of-demo-bookings` in `welinc-backend-bms` (into `development`); workspace branch: `docs/bms-year-of-demo-bookings` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches only `welinc-backend-bms` seed code: `scripts/demo-common.mjs` (and its identical copy in each of booking, dispatch and completion), the three services' `scripts/seed-demo.mjs`, their `package.json` seed commands, the root `scripts/seed-demo.mjs`, `test/demo-contract.test.mjs`, `test/demo-seed.integration.cjs`, `.env.example` and the READMEs. `bms-dispatch-service/scripts/seed-resources.mjs` is removed. No migration, no service code, no web or mobile change. In the workspace, the seed section of [hosting-handoff.md](../../../context/bms/hosting-handoff.md) is rewritten.

This covers asks C1 to C3 in [demo-data.md](../../../integration/demo-data.md#c-asks-for-bms), most of C5 (real looking customers and addresses) and C7 stays as spec 0029 made it.

## Problem

- **C1.** The suite reseed (`scripts/seed-demo.sh`) and the staging jobs only call `npm run seed` in each BMS service. That command only added catalogs and crew. The demo bookings came from a separate host script that drove the containers with `docker compose exec` and passed a plan between them, which a Container Apps job can't do. So staging BMS never got bookings.
- **C2.** The old demo put every booking on the first available truck, whatever its size, with the same crew.
- **C3.** It had 150 bookings over 90 days: about 1.6 a day, too few for the dashboards or the demand forecast.
- The old rows were named "DEMO Client 001" with one Quezon City address. Their saved fingerprints also no longer matched (later migrations added columns), so every old row looked edited and a rerun failed.

## What it does

### C1: `npm run seed` is the demo, per service

| Service | `npm run seed` |
|---|---|
| booking | catalogs (as before), then its demo part |
| dispatch | crew (spec 0029), then its demo part |
| completion | its demo part |
| analytics | no change; the projection worker brings the demo into the read model within seconds |

They run in that order, each on its own, as the reseed and the staging jobs already call them. No plan is passed between them:

- **Booking** reads the VMMMS fleet, plans the bookings and stores the plan in `bms_demo_seed_runs` (dataset `bms-demo-v2`).
- **Dispatch** reads the bookings from booking's internal API (`GET /internal/booking`) and picks out the demo ones by their id, which comes from the booking number and the time it was made.
- **Completion** reads the bookings from booking and the trips from dispatch's internal API (`/internal/dispatch/assignments` and `/internal/dispatch/job-orders/:id`).

These calls use the BMS service key, which the staging jobs already have, because they get the same settings as their app.

Safe to run again:
- A rerun adds only what is missing.
- A demo row someone edited is never written again.
- A demo row someone deleted isn't brought back. The ledger `bms_demo_seed_records` remembers what the seed inserted.

### C2: trucks, drivers and helpers that fit

- **Truck type.** Each VMMMS truck gets the BMS truck type a customer books:
  - Light Duty: `4W L300 FB Van` for vans (by capacity, or by model when capacity is 0: L300, Hilux, Hiace, H100), else `10ft. Closed Van`;
  - Medium Duty: `6W 14ft. with Lifter`;
  - Heavy Duty: never booked, since BMS has no rate for it yet (ask C8).

  A booking only ever goes to a truck of its own type.
- **Helpers.** As many as the booked rate states ("(2 Helpers)", "(1 HELPER)"). Otherwise 1 on a van and 2 on a 6 wheeler.
- **Garages.** Each booking's route (the truck rate location code) fits the truck's garage:
  - Marikina mostly does NCR to NCR and Rizal;
  - Sta. Rosa does Laguna, Cavite and South to South;
  - Pulilan does Bulacan and North to North.
- **Crew.** Drivers and helpers are split over the garages by how many trucks each has. They mostly work trucks from their own garage; about 1 trip in 10 is covered from another one. The least used truck and people go first, so the work spreads out.
- **No double booking.** A truck, driver or helper is never on two trips the same day. Real assignments already in the database are respected.
- **Today onward:** an AVAILABLE truck when one is free.

### C3: a working company's volume

- **Window:** 365 days of history, today, and 14 days ahead.
- **Volume:** about 0.75 jobs per bookable truck per day, never more than the trucks of a type at a garage.
  - Fewer on Sundays and in the rains (June to September).
  - More in summer and before Christmas.
  - Almost none on Christmas Eve, Christmas, New Year's Eve and New Year's Day.
- **Scale:**
  - The local fleet today has 3 bookable trucks (one L300 van, one 10ft van and one 6 wheeler; `WOB 2947` is inactive in VMMMS): about 730 bookings, around 2 a day.
  - VMMMS's planned fleet in demo-data.md section A: about 18 a day, between 15 and 25 on most days.
- **States follow the calendar:**
  - Past bookings are Completed (about 94%) or Cancelled.
  - Today's are Assigned, with their job order Distributed.
  - The next days are Assigned (most of the next 3 days), For Plotting or Cancelled, with fewer the further ahead.
- **Payments:** older jobs are almost all paid; the last two weeks have more pending, unpaid and partial ones. About 2.5% of paid jobs get a 25% refund. A day gets its daily submission once its collections are all verified.

### Customers (most of C5)

- **People:** Filipino names for home moves and unit transfers. **Businesses:** names like "Marikina Hardware Supply" for office pull outs and corporate deliveries. Businesses come back often.
- **Addresses:** street, barangay, city, province and ZIP in NCR, Bulacan, Cavite, Laguna, Rizal, Pampanga and Batangas.
- **Details:** item lists and special instructions.
- **Emails** are `@example.com`, so no demo booking can ever email a real person.
- **Numbers** look like the app's:
  - booking `WL-<uuid>` / `BN-<day made>-NNNNN`, continuing after any real booking that day;
  - job order `JO-<year>-NNNN` from dispatch's own number sequence, so the app's next job order never clashes.

### The fleet changes

Booking stores the plan and keeps it. It plans again, with today as the new "today", when:
- the bookable fleet changes (a truck added or removed, or a change of type or garage); status changes don't count;
- `BMS_SEED_REPLAN=1` is set.

Each service then removes the old demo rows nobody edited (`updated_at` still equal to `created_at`) and adds the new ones. So once VMMMS seeds the 36 trucks from section A, the next reseed brings BMS up to that volume.

### The old demo

The first run removes the old 150-booking demo (dataset `bms-demo-v1`), except rows someone changed after it was seeded:
- 2 bookings locally;
- dispatch and completion also keep their rows for those 2.

## Removed

- `bms-dispatch-service/scripts/seed-resources.mjs`, and the `plan`, `load`, `inspect`, `apply` and `complete` steps that passed a manifest between services.
- The `BMS_SEED_MANIFEST` setting.
- The 150 "DEMO Client" bookings and their trips, payments and refunds.

## Not in this change

- **C6:** the window moves with today only when booking plans again, not on every reseed.
- **C8:** a truck type for Heavy Duty trucks.
- **C9:** the expedite requests.
- **The analytics demand forecast:** it now has a year of history to learn from, but its own data and model are untouched.

## Testing

- `test/demo-contract.test.mjs` (in `npm test`) covers the planner:
  - truck type mapping and helper counts;
  - a year plus two weeks;
  - never more jobs a day than trucks;
  - about 0.75 jobs per truck per day;
  - Sundays, rains and Christmas;
  - states by date;
  - real looking customers;
  - booking numbers after real ones;
  - the same plan from the same inputs;
  - identical copies of the shared helper.
- Local run on the real stack, with all three seeds run twice:

| Service | First run | Second run |
|---|---|---|
| booking | 731 bookings; 148 old ones removed, 2 edited kept | adds nothing |
| dispatch | 687 trips; 134 old ones removed | adds nothing |
| completion | 670 completed jobs; 131 old ones removed | adds nothing |

- The projection brought in 741 bookings (731 demo, 8 real, 2 kept old).
- Checks on the seeded data:
  - all 687 trips are on a truck of the booked type, with the right number of helpers;
  - no truck is used twice in one day;
  - all 24 drivers work, 96% of their trips from their own garage.
- `npm run test:live` passes.
- `test/demo-seed.integration.cjs` is rewritten for the new flow but not run: it needs the prebuilt seed images.

## Deploy notes

- No new required settings. `BMS_SEED_REPLAN` and `BMS_SEED_ANCHOR_DATE` are optional, for seed jobs only. `BMS_SEED_MANIFEST` is no longer read.
- Staging gets the demo on the next `scripts/seed-demo.sh staging --confirm`, after this is deployed to `development` (the seed jobs use the image the migrate jobs ran last).
- The booking, dispatch and completion apps must be running when their seed jobs run.
- At full fleet size the demo is about 6,000 bookings. The projection worker reads all bookings on every pass, so it does more work than before. Worth watching on staging.
