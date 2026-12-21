# Demo data across the suite: a proposal for VMMMS and BMS

This page suggests how VMMMS and BMS can line their seeds up with VRMS, so the defense demo shows one trucking company that has run for a year: the same trucks, garages, drivers and cross system records in all three systems. **Every item here is a suggestion.** Take it, change it or skip it; VRMS works either way. VRMS builds its own history on whatever trucks VMMMS seeds, so with today's 6 trucks the VRMS screens still fill, only smaller.

The design behind it is VRMS spec [0032](../specs/vrms/0032-realistic-demo-data/index.md). If something here doesn't fit your system, tell the lead and we change the page.

## One fix needed first (VMMMS)

**VRMS can't read the fleet today.** Since commit `ce80317` (Nov 27), `GET /vmms/fleet/vehicles`, `/vmms/fleet/vehicles/:id` and `/vmms/fleet/garages` carry `@ServiceRoute('fleet.read', 'bms')`, which binds them to the `bms` client only. VRMS's token (client `vrms`, scope `fleet.read`, as in [repair-integration.md](repair-integration.md#routes)) now gets 403, so `fleet:link` and the fleet sync stop, locally and on staging. The fix we suggest: let both clients in (drop the client argument, or allow `vrms` and `bms`). This one is not optional for the integration to work.

## The run order

One workspace command reseeds everything, in this order: `bash scripts/seed-demo.sh local` shows the plan and changes nothing; add `--confirm` to run it.

1. **welinc-auth**: `npm run db:deploy`, `npm run seed`, `npm run seed:clients` (the people and clients every system uses)
2. **VMMMS**: `npm run seed` (trucks and garages come from here)
3. **VRMS**: `npm run fleet:link` (a dry run), then `npm run fleet:link -- --confirm` (links VRMS to VMMMS's trucks)
4. **VRMS**: `npm run seed` (the repair history on those trucks)
5. **BMS**: `npm run seed` in booking, dispatch, completion and analytics, in that order

The script only ever calls `npm run seed` in your services. Whatever your seed does inside is up to you; on staging the same command runs as a Container Apps job (`vmms-seed-staging`, `bms-booking-seed-staging` and so on).

## A. The fleet (for VMMMS)

36 trucks across the three garages: Marikina 16, Sta. Rosa 12, Pulilan 8. It keeps today's 22 hand written plates, including VMMMS's 6 (marked "in VMMMS today"), which keep their garage, make and model. Small trucks sit mostly in Marikina (city deliveries), the big ones mostly at Sta. Rosa (long hauls to the south).

- **VMMMS class** is your `truckSizeCategory`. VRMS reads it for its repair mix (Light Duty trucks lean to brakes, suspension and electrical; Medium and Heavy Duty to brakes, clutch and tyres).
- **BMS truck type** is the type in BMS's truck rates catalog a customer books, so bookings land on a truck that fits.
- **Odometer at the window start** is the reading 12 months before the run; **odometer today** is that plus the km per working day over about 313 working days. A changed odometer on PXW 382 and WOB 2947 is suggested so neither looks new; keeping yours works too.
- **Status** is the status at the run. Two trucks are in maintenance on your side. Trucks in repair are not listed here: VRMS's open tickets set Under repair through the integration.

| # | Plate | Make | Model | VMMMS class | BMS truck type | Capacity (kg) | Garage | Odometer at the window start | Km per working day | Odometer today | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | NDG 5821 (in VMMMS today) | Isuzu | Isuzu Elf NKR | Light Duty | 10ft. Closed Van | 3,000 | Marikina | 9,005 | 115 | 45,000 | Available |
| 2 | PXW 382 (in VMMMS today) | Toyota | Toyota Hilux | Light Duty | 4W L300 FB Van | 1,000 | Marikina | 5,700 | 95 | 35,435 | Available |
| 3 | NCX 3359 | Isuzu | Isuzu Elf NKR | Light Duty | 10ft. Closed Van | 3,000 | Marikina | 18,270 | 110 | 52,700 | Available |
| 4 | NFH 8814 | Mitsubishi | Mitsubishi Fuso Canter FE71 | Medium Duty | 6W 14ft. with Lifter | 3,500 | Marikina | 11,200 | 160 | 61,280 | Available |
| 5 | DCR 5096 | Isuzu | Isuzu Elf NLR | Light Duty | 10ft. Closed Van | 3,500 | Marikina | 78,100 | 100 | 109,400 | Under maintenance |
| 6 | NGT 2731 | Hyundai | Hyundai H100 | Light Duty | 4W L300 FB Van | 1,000 | Marikina | 7,700 | 125 | 46,825 | Available |
| 7 | NJA 9468 | Toyota | Toyota Hiace Commuter | Light Duty | 4W L300 FB Van | 1,200 | Marikina | 10,400 | 130 | 51,090 | Available |
| 8 | NEB 7306 | Isuzu | Isuzu Elf NLR | Light Duty | 10ft. Closed Van | 3,500 | Marikina | 11,040 | 120 | 48,600 | Available |
| 9 | NBQ 1175 | Toyota | Toyota Hiace Commuter | Light Duty | 4W L300 FB Van | 1,200 | Marikina | 19,275 | 125 | 58,400 | Available |
| 10 | NAG 6152 | Isuzu | Isuzu Elf NKR | Light Duty | 10ft. Closed Van | 3,000 | Marikina | 9,600 | 105 | 42,465 | Available |
| 11 | NBH 3927 | Toyota | Toyota Hiace Commuter | Light Duty | 4W L300 FB Van | 1,200 | Marikina | 30,510 | 130 | 71,200 | Available |
| 12 | NCL 7084 | Mitsubishi | Mitsubishi L300 FB | Light Duty | 4W L300 FB Van | 1,000 | Marikina | 57,200 | 100 | 88,500 | Available |
| 13 | NDQ 2468 | Hyundai | Hyundai H100 | Light Duty | 4W L300 FB Van | 1,000 | Marikina | 3,705 | 115 | 39,700 | Available |
| 14 | NEV 5531 | Isuzu | Isuzu Elf NLR | Light Duty | 10ft. Closed Van | 3,500 | Marikina | 27,970 | 110 | 62,400 | Available |
| 15 | NFX 9306 | Mitsubishi | Mitsubishi Fuso Canter FE71 | Medium Duty | 6W 14ft. with Lifter | 3,500 | Marikina | 6,155 | 165 | 57,800 | Available |
| 16 | NGB 1749 | Toyota | Toyota Hilux | Light Duty | 4W L300 FB Van | 1,000 | Marikina | 13,930 | 90 | 42,100 | Available |
| 17 | CAK 9043 (in VMMMS today) | Mitsubishi | Mitsubishi Fuso FE | Medium Duty | 6W 14ft. with Lifter | 4,000 | Sta. Rosa | 15,660 | 180 | 72,000 | Available |
| 18 | TGD 908 (in VMMMS today) | Foton | Foton Tornado | Heavy Duty | (none yet, see ask B6) | 5,000 | Sta. Rosa | 29,400 | 200 | 92,000 | Available |
| 19 | DAK 2917 | Isuzu | Isuzu Elf NPR | Medium Duty | 6W 14ft. with Lifter | 4,000 | Sta. Rosa | 43,090 | 170 | 96,300 | Available |
| 20 | NIE 4482 | Mitsubishi | Mitsubishi Fuso Canter FE71 | Medium Duty | 6W 14ft. with Lifter | 3,500 | Sta. Rosa | 9,025 | 175 | 63,800 | Available |
| 21 | NAU 6620 | Isuzu | Isuzu Forward FRR | Heavy Duty | (none yet, see ask B6) | 7,000 | Sta. Rosa | 19,240 | 220 | 88,100 | Available |
| 22 | NKP 4027 | Isuzu | Isuzu Forward FRR | Heavy Duty | (none yet, see ask B6) | 7,000 | Sta. Rosa | 6,500 | 210 | 72,230 | Available |
| 23 | NOV 1652 | Hino | Hino 500 FC | Heavy Duty | (none yet, see ask B6) | 6,500 | Sta. Rosa | 9,610 | 230 | 81,600 | Under maintenance |
| 24 | NHC 8820 | Isuzu | Isuzu Forward FTR | Heavy Duty | (none yet, see ask B6) | 9,000 | Sta. Rosa | 101,280 | 240 | 176,400 | Available |
| 25 | NJF 4173 | Hino | Hino 500 FG Wing Van | Heavy Duty | (none yet, see ask B6) | 9,000 | Sta. Rosa | 138,215 | 245 | 214,900 | Available |
| 26 | NKM 6395 | Isuzu | Isuzu Giga FVR | Heavy Duty | (none yet, see ask B6) | 10,000 | Sta. Rosa | 190,050 | 250 | 268,300 | Available |
| 27 | NLT 2054 | Mitsubishi | Mitsubishi Fuso Fighter FK | Heavy Duty | (none yet, see ask B6) | 8,000 | Sta. Rosa | 64,405 | 215 | 131,700 | Available |
| 28 | NMW 7618 | Hino | Hino 300 Dutro | Medium Duty | 6W 14ft. with Lifter | 4,000 | Sta. Rosa | 9,120 | 160 | 59,200 | Available |
| 29 | WOB 2947 (in VMMMS today) | Hino | Hino 300 Series | Light Duty | 10ft. Closed Van | 3,500 | Pulilan | 7,600 | 120 | 45,160 | Available |
| 30 | NRE 471 (in VMMMS today) | Isuzu | Isuzu Giga | Heavy Duty | (none yet, see ask B6) | 9,000 | Pulilan | 71,445 | 235 | 145,000 | Available |
| 31 | NMS 3384 | Isuzu | Isuzu Elf NPR | Medium Duty | 6W 14ft. with Lifter | 4,000 | Pulilan | 6,555 | 165 | 58,200 | Available |
| 32 | DFL 7790 | Mitsubishi | Mitsubishi Fuso Canter FE85 | Medium Duty | 6W 14ft. with Lifter | 4,500 | Pulilan | 48,490 | 170 | 101,700 | Available |
| 33 | NPW 5213 | Isuzu | Isuzu Elf NKR | Light Duty | 10ft. Closed Van | 3,000 | Pulilan | 8,470 | 110 | 42,900 | Available |
| 34 | NQZ 8045 | Hino | Hino 300 Dutro | Medium Duty | 6W 14ft. with Lifter | 4,000 | Pulilan | 3,300 | 155 | 51,815 | Available |
| 35 | NNA 3402 | Isuzu | Isuzu Elf NPR | Medium Duty | 6W 14ft. with Lifter | 4,000 | Pulilan | 23,520 | 160 | 73,600 | Available |
| 36 | NPC 5967 | Isuzu | Isuzu Forward FRR | Heavy Duty | (none yet, see ask B6) | 7,000 | Pulilan | 49,375 | 225 | 119,800 | Available |

## B. Referrals and expedites with fixed ids

VRMS seeds these rows on its side with the ids below, whether or not your seed has them. If VMMMS and BMS seed the same ids, a referral or an expedite shows the same in every system. Dates count back from the day of the run (Manila time), so they move with the reseed. Work order and job order numbers use your own formats with a 9000 or 0900 range, so they can't clash with numbers your seed makes.

### Referrals (VMMMS to VRMS)

| Referral id | Schedule id (`maintenanceScheduleId`) | Work order | Truck | Received | Outcome in VRMS |
|---|---|---|---|---|---|
| `5eed0032-0000-4000-8000-000000000101` | `5eed0032-0000-4000-8000-000000000201` | `WO-<date>-9001` | NRE 471 | about 300 days before the run | accepted, opened a ticket |
| `5eed0032-0000-4000-8000-000000000102` | `5eed0032-0000-4000-8000-000000000202` | `WO-<date>-9002` | CAK 9043 | about 190 days before | accepted, opened a ticket |
| `5eed0032-0000-4000-8000-000000000103` | `5eed0032-0000-4000-8000-000000000203` | `WO-<date>-9003` | TGD 908 | about 95 days before | accepted, opened a ticket |
| `5eed0032-0000-4000-8000-000000000104` | `5eed0032-0000-4000-8000-000000000204` | `WO-<date>-9004` | NDG 5821 | about 40 days before | rejected: "Refrigerant was topped up during the PMS; no repair needed" |
| `5eed0032-0000-4000-8000-000000000105` | `5eed0032-0000-4000-8000-000000000205` | `WO-<date>-9005` | WOB 2947 | the day before | waiting for a decision |
| `5eed0032-0000-4000-8000-000000000106` | none (`source: 'FUEL_ANOMALY'`, `fuelTransactionId` `5eed0032-0000-4000-8000-000000000306`) | none | PXW 382 | the day of the run | waiting for a decision (VRMS spec 0029 child 0005, AC-30) |

`<date>` is the Manila date the referral was received, as `YYYYMMDD`. The findings, one or two each (in each `checklistItemId` the last group is `00000004`, then the referral's last two digits, then the finding's number as two digits, so `5eed0032-0000-4000-8000-000000040101` is referral 101's first finding):

| Referral | Findings (`label`: `note`) | Chief mechanic remarks |
|---|---|---|
| 101 | Air brake chamber: "Leaking at the left rear chamber, audible hiss with the engine off"; Brake lining: "Rear lining at 3 mm" | "Refer to repair before the next long haul." |
| 102 | Clutch: "Slips in 4th gear under load going up the SLEX ramp" | "Driver reports it got worse this week." |
| 103 | Front leaf spring: "Second leaf cracked near the center bolt" | null |
| 104 | Aircon: "Blowing warm at idle" | "Check if it needs more than a refill." |
| 105 | Headlights: "Left low beam out"; Wiper blades: "Torn, streaking the windshield" | null |
| 106 | Fuel use 38% above its 90 day average: "212 L at Petron Calamba for a 410 km run; check for a leak at the injector lines or the return hose" | null |

`odometerReading` is whatever reading your seed has for that truck on that date (VRMS uses the one from its own history, below today's). One body, as VRMS receives it:

```json
{
  "referralId": "5eed0032-0000-4000-8000-000000000101",
  "vmmsVehicleId": "<your id for NRE 471>",
  "vehiclePlate": "NRE 471",
  "maintenanceScheduleId": "5eed0032-0000-4000-8000-000000000201",
  "workOrderNumber": "WO-<date>-9001",
  "odometerReading": 79210,
  "findings": [
    { "checklistItemId": "5eed0032-0000-4000-8000-000000040101", "label": "Air brake chamber", "note": "Leaking at the left rear chamber, audible hiss with the engine off" },
    { "checklistItemId": "5eed0032-0000-4000-8000-000000040102", "label": "Brake lining", "note": "Rear lining at 3 mm" }
  ],
  "chiefMechanicRemarks": "Refer to repair before the next long haul."
}
```

### Expedite requests (BMS to VRMS)

| Request id | Job order | On which repair | Received | Reason | Outcome in VRMS |
|---|---|---|---|---|---|
| `5eed0032-0000-4000-8000-000000000301` | `JO-<year>-0901` | the newest ticket after the waiting one's (an open one first, else the most recently closed) | while that ticket was open | "Customer moved the delivery to Friday; the truck is booked for it" | granted: priority raised to High (Critical when it was High already), due date moved earlier |
| `5eed0032-0000-4000-8000-000000000302` | `JO-<year>-0902` | the next newest ticket | while that ticket was open | "Two bookings this weekend need this truck" | declined: "Parts arrive Thursday; it can't be finished sooner" |
| `5eed0032-0000-4000-8000-000000000303` | `JO-<year>-0903` | a ticket open on the day of the run (the first in the shop) | while it is open, in the last few days | "Booked for a Monday morning move in Sta. Rosa" | waiting for a decision |

`<year>` is the Manila year the request was received. With few trucks in the shop the decided requests sit on recently closed tickets, so their dates follow those tickets (VRMS spec 0032, AC-16). `neededBy` is a date a few days after it was received. The body follows the expedite route in [repair-integration.md](repair-integration.md): `requestId`, `vmmsVehicleId`, `jobOrderNumber`, `reason`, `neededBy`.

## C. Asks for BMS

1. **Make `npm run seed` your supported demo seed**, in each service (booking, dispatch, completion, analytics): the baseline (catalogs, drivers, helpers) plus the demo (bookings and trips), safe to run again, and runnable as a Container Apps job with `SEED_ALLOW=staging`. The reseed calls only that command, so once it seeds bookings, the next reseed shows them with no change on VRMS's side.
2. **Spread bookings across the trucks, drivers and helpers by size and garage**: a booking for a `4W L300 FB Van` goes to a Light Duty van, and drivers mostly take trucks from their own garage. One helper rides on a Light Duty job, two on a Medium or Heavy Duty one.
3. **Volume like a working company**: about one job per working truck per working day, so roughly 15 to 25 bookings a day over the 12 months (fewer on Sundays and in the rains, more before Christmas). That gives your demand forecast a real history to learn from.
4. **The grown crew**: people.json now holds about 24 drivers and 42 helpers (from 12 and 20), about 0.7 drivers per truck plus spare helpers for absences. When you refresh your copy of people.json, drop the exact count check in `bms-dispatch-service/scripts/seed-crew.mjs` (it throws unless there are 12 drivers and 20 helpers) in the same change. Until you refresh, nothing breaks: `linkedCrew()` in `crew-roster.ts` makes the missing driver and helper rows the first time an admin opens Team Management. Before that, a new driver signing in on mobile simply sees no jobs.
5. **Real looking customers and Philippine addresses**: names like a small business or a family moving house, addresses with a barangay, city and province (Marikina, Pasig, Sta. Rosa, Biñan, Calamba, Malolos, Pulilan), no "Test Customer 1".
6. **A 12 month window that moves with today**, instead of a fixed start date, so the dashboards look live after every reseed.
7. **Driver licences matching VRMS**: the 24 drivers below are the people.json people with your Driver role; VRMS shows these licence numbers on its tickets.
8. **Heavy trucks**: your truck rates have no type for the Heavy Duty trucks (Forward, Giga, Hino 500, Tornado). Add one (for example a 10 wheeler wing van) if you want them bookable; otherwise BMS simply never books them.
9. **The expedites in B** with the same ids, if you seed expedite requests.

| Driver | Email | People id | Licence |
|---|---|---|---|
| Ramon Dela Cruz | driver.ramon@welinc.com | `00000000-0000-4000-8000-000000003401` | H64-46-086388 |
| Danilo Ramos | driver.danilo@welinc.com | `00000000-0000-4000-8000-000000003402` | D17-36-876735 |
| Edgardo Santos | driver.edgardo@welinc.com | `00000000-0000-4000-8000-000000003403` | J30-28-955779 |
| Eduardo Bautista | driver.eduardo@welinc.com | `00000000-0000-4000-8000-000000003404` | B15-20-974257 |
| Rogelio Mendoza | driver.rogelio@welinc.com | `00000000-0000-4000-8000-000000003405` | D67-69-504541 |
| Ernesto Villanueva | driver.ernesto@welinc.com | `00000000-0000-4000-8000-000000003406` | A46-07-044805 |
| Alberto Garcia | driver.alberto@welinc.com | `00000000-0000-4000-8000-000000003407` | C47-51-357050 |
| Ricardo Aquino | driver.ricardo@welinc.com | `00000000-0000-4000-8000-000000003408` | J52-15-021155 |
| Fernando Castillo | driver.fernando@welinc.com | `00000000-0000-4000-8000-000000003409` | G64-00-743675 |
| Manuel Reyes | driver.manuel@welinc.com | `00000000-0000-4000-8000-000000003410` | A62-54-808172 |
| Jose Navarro | driver.jose@welinc.com | `00000000-0000-4000-8000-000000003411` | F68-23-102868 |
| Antonio Flores | driver.antonio@welinc.com | `00000000-0000-4000-8000-000000003412` | P64-54-039484 |
| Rolando Pangilinan | driver.rolando@welinc.com | `00000000-0000-4000-8000-000000003413` | J50-11-471069 |
| Wilfredo Dizon | driver.wilfredo@welinc.com | `00000000-0000-4000-8000-000000003414` | F66-18-216449 |
| Romeo Lagman | driver.romeo@welinc.com | `00000000-0000-4000-8000-000000003415` | J00-93-198687 |
| Alfredo Sison | driver.alfredo@welinc.com | `00000000-0000-4000-8000-000000003416` | W37-74-944925 |
| Leonardo Macaraeg | driver.leonardo@welinc.com | `00000000-0000-4000-8000-000000003417` | C78-61-362722 |
| Gregorio Tolentino | driver.gregorio@welinc.com | `00000000-0000-4000-8000-000000003418` | Z20-64-231065 |
| Nestor Bernardo | driver.nestor@welinc.com | `00000000-0000-4000-8000-000000003419` | D06-42-364292 |
| Arturo Cabrera | driver.arturo@welinc.com | `00000000-0000-4000-8000-000000003420` | Z35-49-870849 |
| Virgilio Dimaculangan | driver.virgilio@welinc.com | `00000000-0000-4000-8000-000000003421` | V39-07-819304 |
| Rodrigo Samson | driver.rodrigo@welinc.com | `00000000-0000-4000-8000-000000003422` | P79-20-054328 |
| Reynaldo Valdez | driver.reynaldo@welinc.com | `00000000-0000-4000-8000-000000003423` | W01-26-642379 |
| Domingo Ilagan | driver.domingo@welinc.com | `00000000-0000-4000-8000-000000003424` | G96-49-861382 |

## D. Asks for VMMMS

1. **Let VRMS read the fleet** (the fix at the top).
2. **Keep VRMS's integration rows on a reseed.** Your seed's `cleanDatabase` deletes them today, while your spec 0027 `verify.md` says it doesn't. Keeping them means a reseed never leaves a referral or a repair event pointing at nothing.
3. **Keep the truck ids stable**: `seedId('vehicle:<plate>')` already does this; keep it for the new trucks too, so VRMS's link survives every reseed.
4. **Seed the 36 trucks in A** in place of today's fixed list of 6 plates, with their capacity (today every truck has capacity 0), and preventive maintenance on every truck across the year.
5. **Match the 12 month window**, moving with today, for schedules and work orders.
6. **Seed the referrals in B** with the same ids, if you seed referrals.
7. **Align the analytics mock rows** in `welinc-backend-vmms-analytics-ai` with the same trucks and window.
8. **Your mechanics list shrinks from 70 to 20.** people.json keeps the 5 named mechanics and 10 bulk mechanics (ids 4201 to 4210) and removes the other 50 (4211 to 4260), plus `vrms.chief4@` and `vrms.chief5@`: about one mechanic per 2 to 3 trucks, since the same people do your maintenance and VRMS's repairs. The auth seed deletes the removed people like a portal delete, so your directory sync hears of it. Your seed names only the 5 named mechanics, so it still runs.
9. **Consider one chief per garage**: VRMS now has one chief per garage (`vrms.chief@` Sta. Rosa, `vrms.chief2@` Marikina, `vrms.chief3@` Pulilan). Your own office accounts (`vmms.chief@` to `vmms.chief5@`) are yours; trimming them to three would match.
