# 0030. BMS demo seed: a year of bookings on the real fleet: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

[demo-data.md](../../../integration/demo-data.md) asks BMS for three things:
- **C1:** make `npm run seed` in each service the supported demo seed, safe to run again and runnable as a staging job;
- **C2:** bookings that fit the trucks, drivers and helpers by size and garage;
- **C3:** the volume of a working company over 12 months.

The suite reseed and the staging jobs call only `npm run seed`, one service at a time. The old BMS demo needed a host script to pass a plan between the services, so it couldn't run there.

## Decision 1: how the services share the demo without a host script

### Option 1: keep one plan and pass it in a setting

**Pros:** close to the old design.
**Cons:** each job would need the plan as a setting, set by hand between jobs; the reseed script would have to change for BMS alone.

### Option 2: every service works the plan out from the same inputs

**Pros:** no hand-off at all.
**Cons:** every service would need the same fleet, crew and date at the same moment. A truck changing between two jobs, or a run across midnight, would make them disagree.

### Option 3: booking owns the plan; the others read booking's and dispatch's internal APIs (chosen)

**Pros:**
- Each service reads what the one before it actually wrote, through internal routes the analytics projection already uses.
- The demo bookings are recognisable from the row alone: the id is a hash of the booking number and the time it was made.
- No new endpoint, no migration, no change to the reseed script.

**Cons:** dispatch and completion need booking (and dispatch) running while they seed. That is already true for the staging jobs, since the apps are up.

## Decision 2: how the volume follows the fleet

### Option 1: a fixed number of bookings a day (15 to 25)

**Pros:** matches the numbers in demo-data.md.
**Cons:** with today's 3 bookable local trucks, dispatch couldn't place most of them. Trucks would be double booked or bookings left without a truck.

### Option 2: about 0.75 jobs per bookable truck per day, capped by the trucks of each type at each garage (chosen)

**Pros:**
- Dispatch can always place every booking.
- The demo grows by itself when VMMMS adds trucks. At the planned fleet it lands at about 18 a day, inside the 15 to 25 asked for.

**Cons:** small fleets get a quiet demo (about 2 bookings a day locally today).

## Decision 3: payment detail without passing the plan to completion

Booking already records whether a job is paid (`payment_hold`) and refunded (the booking version). Completion takes those two from the booking row. It splits paid into paid or partial, and unpaid into pending or unpaid, with a hash of the booking id. So both services agree without sharing anything else.

## Decision 4: what a rerun may change

### Option 1: compare each row with the fingerprint saved when it was inserted (the old way)

**Pros:** catches any change.
**Cons:** any migration that adds a column changes every fingerprint. Locally all 150 old bookings looked edited, and the old seed refused to run again.

### Option 2: insert only what the ledger has never inserted; remove only rows whose `updated_at` still equals `created_at` (chosen)

**Pros:**
- Edits through the app always move `updated_at`, so they are kept.
- Deleted rows aren't brought back, because the ledger remembers them.
- Schema changes don't matter.

**Cons:** a direct database edit that leaves `updated_at` alone would be treated as untouched when the plan changes.

## Decision 5: when booking plans again

The plan is stored and reused, so reruns are stable. Booking plans again only when the bookable fleet changes (ids, types, garages; not status) or when someone sets `BMS_SEED_REPLAN=1`. A replan uses today as its "today" and gives every booking a new id, so no old row is mistaken for a new one. That's how the demo picks up VMMMS's 36 trucks without anyone resetting BMS.

## Decision 6: realistic customers now

The new bookings needed names and addresses anyway. The team chose real looking ones now (ask C5) rather than placeholders. Emails use `example.com`, which never delivers mail, so nothing the app sends from a demo booking can reach a real person.

## Decision 7: helpers on a 10ft closed van

demo-data.md suggests 1 helper on Light Duty jobs. Every 10ft closed van rate in the BMS catalog includes 2 helpers ("(2 Helpers)"), so the seed follows the rate the customer paid for. The L300 van gets 1 helper unless the customer booked the 2 helper rate.

## Rationale

Each service seeding its own data from what the service before it wrote is the only shape that runs as separate staging jobs without a hand-off. Tying volume to the real fleet keeps every booking placeable and lets the demo grow with VMMMS.
