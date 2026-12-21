# BMS demo seed: 12 months that move with today, and customers' own emails

Status: merged. Branches: `BMS/moving-demo-window` in `welinc-backend-bms` (into `development`); workspace branch: `docs/bms-moving-demo-window` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms`:
- `scripts/demo-common.mjs` and its identical copies in booking, dispatch and completion;
- `bms-booking-service/scripts/seed-demo.mjs`;
- `bms-completion-service/scripts/seed-demo.mjs` (daily submissions, and who submitted each work record);
- **dispatch:** `src/dispatch/internal-dispatch.controller.ts`; new test `demo-edited.spec.ts`;
- **completion:** `src/internal-completion.controller.ts`; new test `src/demo-edited.spec.ts`;
- `test/demo-contract.test.mjs`, `.env.example`, `README.md`.

In the workspace, the seed paragraph of [hosting-handoff.md](../../../context/bms/hosting-handoff.md). No migration, no web or mobile change.

Covers asks C6 and C5 of [demo-data.md](../../../integration/demo-data.md#c-asks-for-bms), on top of specs [0030](../0030-year-of-demo-bookings/index.md) and [0040](../0040-demo-bookings-full-details/index.md).

## Part 1: the window moves with today (C6)

### Problem

Booking stored its plan and made a new one only when the bookable fleet changed. A reseed weeks later kept the old window: no bookings for today, and old "today" trips still Assigned.

Making a new plan each time wasn't enough by itself:
- A booking in both plans keeps its id, and the seeds never write an id again. One planned as Assigned would stay Assigned after its day.
- Booking could only see edits to its own row. If someone distributed the job order, recorded a payment or asked for a change, booking could remove the booking underneath. A trip without its booking makes the Job Order list answer 503, and a removed booking takes its change requests with it.

### What it does

**A new plan each day.** Booking plans again when the stored plan's date isn't today's, as well as when the fleet changes or `BMS_SEED_REPLAN=1` is set. Running again the same day adds nothing. If VMMMS can't be reached, the stored plan stays, as before.

**What changes is replaced, the rest stays (`rollPlan`).** A booking in both plans keeps its id while nothing the three seeds write for it changes. That includes its job order turning Distributed on its day, and an unpaid job that stops waiting for CS after two days. Otherwise it gets a new id, from a later second in the time it was made, so each service removes the old rows and writes the new ones. The result is the fresh plan for that day.

**What someone worked on is left alone.** Before a new plan, booking collects the demo bookings to keep:
- **booking:** edited, deleted, or with a change request;
- **dispatch:** `POST /internal/dispatch/demo-edited`: a trip or job order edited, made in the app, released or marked for update;
- **completion:** `POST /internal/completion/demo-edited`: a work record, payment, refund or payment decision made or edited in the app.

Both routes take up to 1,000 booking ids, need the BMS service key and only read.

A kept booking stays exactly as it is in all three services. If it is in the stored plan, it takes the place of the job planned for its truck type, garage and day, and its number is reserved, so it gets no twin. A deleted one isn't brought back, under any number.

If dispatch or completion can't answer, the seed stops and changes nothing.

**Daily submissions follow.** Completion's seed read the rows it owns before cleaning up, so a day's submission removed with its first booking was never written again (from spec 0030; it showed when a demo was replaced). It now reads them after, and gives a past day its submission once all the day's collections are verified, counting the bookings seeded earlier. A seeded submission goes when the new plan puts a pending collection on its day.

**One today for all three seeds.** `BMS_SEED_ANCHOR_DATE` now sets "today" in dispatch and completion too, not only in booking.

## Part 2: customers and addresses (C5)

All 733 local demo bookings were checked against the ask: names, barangay, city, province and ZIP, the seven cities it lists, email and phone formats. Two old "DEMO Client" bookings aside, which someone edited and the seed keeps, everything matched except one thing: 21 emails were shared by customers with different phone numbers, such as two people named Arnel Cruz.

Customers drawn with a name an earlier one has now get their own address (`arnel.cruz.2@example.com`). The first keeps the plain one. Emails stay on `example.com`.

## Part 3: no field left empty by mistake

Every column of the demo rows was checked. Three were empty on every row although the app fills them:
- the booking's `address`: the delivery address, as the web wizard saves it;
- the work record's `submitted_by`: the trip's driver, from dispatch's `GET /internal/dispatch/team-bookings`;
- its `last_edited_by`: Customer Service once finalized, else the driver.

Other empty fields are left as they are, because the real app leaves them empty too:
- **By share (spec 0040):** landmarks, instructions and notes, special handling, add-ons, down payment. `additional_services_availed` stays `[]`.
- **By state:** nothing to say until something happens, such as a discrepancy note, a rejection, a release, an error, an issue's details, or verification of a payment still pending.

**A one-time rewrite.** A stored plan from before this has no `PLAN_FORMAT`, so the next seed gives every demo booking nobody touched a new id and writes it again. Worked-on bookings are kept. Raise `PLAN_FORMAT` only when the seeds write something new.

## Spec 0040 is unchanged

The booking details, amounts, shares, collection amounts and methods, and the `bms-demo-v3` dataset key are as 0040 made them. Its helper code is the same byte for byte and its tests pass unchanged. The dispatch seeder is untouched, and no line of 0040's changed in the completion seeder: spec 0030's daily submissions changed, and two fields were added. Booking only plans with it on more days.

## Not in this change

- **C8** (Heavy Duty truck type) and **C9** (expedite requests).
- **`test/demo-seed.integration.cjs`:** it still reads the `bms-demo-v2` plan, from before 0040. It needs the prebuilt seed images and wasn't run.
- **A job without a free truck:** a booking edited by someone, or a real booking, can hold a planned job's only truck that day. That job then has no trip, as before.

## Testing

- `test/demo-contract.test.mjs`:
  - no email shared;
  - a moved plan equal to a fresh one, with most ids kept and a kept id never standing for something else;
  - the same day changing nothing;
  - a worked-on booking kept through several moves, with no twin and no number used twice.
- The two `demo-edited` specs: which bookings are named, the service key and the limits.

## Deploy notes

Deploy dispatch and completion before or with booking's seed job: booking's seed calls their new routes. The apps must be running when the seed jobs run, as before; booking's seed now needs dispatch and completion up as well, once there are demo bookings. No migration, no required settings. Analytics drops removed bookings on its next full run, within an hour.

The first reseed after this deploy rewrites the whole demo once (at the full fleet, about 6,000 bookings), keeping what someone worked on. After that a new day replaces about 20 of 750 bookings per day since the last one.
