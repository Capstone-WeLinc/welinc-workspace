# 0032. Realistic demo data across the suite: rationale

## Context

The defenses run on staging, and staging runs on seed data. Today that data doesn't read like one company. VRMS simulates 22 months of repairs on 70 trucks of its own, but since spec 0029 VMMS owns the trucks: VMMS seeds only 6, and they disagree with VRMS's on garage, model and status. So after `fleet:link`, 64 VRMS trucks get archived and the truck picker holds 6. VRMS also puts about 55% of its trucks in the shop at once, which no working fleet could survive (healthy fleets keep about 90% available).

Large parts of every system are empty or filler. VRMS has no photos, AI history, referrals, expedites or change trail; its 18 drivers exist nowhere else; its copy of people.json has drifted. welinc-auth has people and states, but no sign in history, deletion requests, temporary grants or custom roles, so the portal's People, Administrators and launcher tiles show zeros. BMS sends all 141 demo jobs to one truck, one driver and one helper, with "DEMO Client" names, the same two addresses and a frozen start date. VMMS's seed wipes VRMS's integration rows on its side.

The forces: three groups own three seeds, and you may edit only VRMS, welinc-auth and the infra. The demo is days away (final by Dec 20, credit ends Dec 18). The seeds depend on each other's order (auth, then VMMS, then the link, then VRMS, then BMS), and today nothing enforces it. A reseed wipes data, and staging is the demo.

Not deciding means the defense shows thin, contradictory data, and every reseed risks the wrong order.

## Options considered

### Option 1: VRMS and auth only

Make VRMS and auth realistic on whatever VMMS has, and leave VMMS and BMS alone.

**Pros**:
- Fully in your hands, nothing to coordinate.
- Smallest piece of work.

**Cons**:
- VMMS and BMS screens keep their filler, and the panel sees the systems disagree.
- Nobody writes down what the other groups should fix, so they won't.

### Option 2: two layers, VMMS owns the fleet (chosen)

VRMS and auth get a full reseed that adapts to whatever trucks VMMS seeds. VMMS and BMS get a written proposal (fleet list, fixed ids, fixes) they may adopt. One script runs every seed in order.

**Pros**:
- VRMS is done on its own, and gets better for free if VMMS adopts the fleet.
- Respects ownership: VMMS creates trucks, BMS creates bookings, VRMS only proposes.
- Fixes the order problem for everyone with one command.

**Cons**:
- Until adoption, VRMS runs on 6 trucks.
- The VRMS seed now depends on VMMS being up and seeded.

### Option 3: a shared fleet manifest copied by every system

A `fleet.json` like people.json, copied byte for byte, that every system seeds from.

**Pros**:
- Each system could seed without the others running.

**Cons**:
- Duplicates VMMS's ownership of trucks in a second file to keep in sync.
- Locally and on staging VMMS always runs, so the independence buys nothing; you rejected it once it was explained.

### Option 4: all or nothing across the suite

Done only when all three systems seed the same story.

**Pros**:
- The most convincing demo.

**Cons**:
- "Done" waits on two other groups' timing, days before the defense.

## Rationale

Option 2 matches the ownership rules that already hold (spec 0029: VMMS owns trucks; spec 0006: welinc-auth owns people) and keeps the other groups off your critical path. VRMS reading the trucks live through `fleet:link` is what the code already does, so the change is to stop the VRMS seed from making trucks of its own, not to invent a new channel. The proposal turns the gaps the scans found into a concrete list the other groups can act on, without making your feature wait for them.

The choices inside it all come from "realistic" meaning "how a real Philippine trucking company with three yards works":
- **The fleet split** follows where the work is, not an even split. Marikina is closest to the city customers and gets the most trucks (16), mostly small Elfs and L300s. Sta. Rosa serves the south industrial parks with bigger trucks on longer runs (12). Pulilan covers the north and is the smallest yard (8).
- **About 1 in 10 in the shop, raised toward 5 but never above 15%** (updated 2026-11-30, see *Trucks in the shop versus status coverage* below). The rates rise in the rainy season, on older trucks and at the busiest yard.
- **One 12 month window that moves with today** gives a year of trends and seasonality and fits BMS's forecast (it reads up to 400 days), without BMS's frozen start date problem.
- **The same story every reseed** is what demo environments do, and it lets the defense script name real tickets.
- **Drivers from people.json** make one set of names across BMS dispatch and VRMS intake. VRMS takes whatever count people.json holds; AC-19a grows it to a crew that fits 36 trucks (below), and BMS adopts it when it refreshes its copy.
- **Fixed ids for cross system rows** reuse the people.json pattern. They work without anyone's private keys, and give history across the year, which a live replay can't. You'll make the live ones by hand at the demo.
- **Only statuses the app can reach** avoids showing an outsourced ticket with no shop, since the shop directory isn't built. Later features seed their own states.
- **Photos that look like phone shots** fit how VRMS is used (mechanics photograph on phones), and free licences keep it legal without a garage visit.
- **Auth's history** fills the portal screens the defense uses. The replace only seed rows reset keeps real people's rows safe on staging, and follows the trigger switch VRMS's seed already uses on `audit_logs`.
- **The dry run, then a typed confirm** guards the one command that can wipe the demo.

### Decisions made while writing (recommendations)

- **Custom roles** come from real job titles: VRMS "Parts clerk" (tickets and parts costs, no repair work) and "Garage supervisor" (assign and verify). The first draft also had VMMS "Fuel auditor" and BMS "Dispatcher trainee", but the build found that only VRMS uses WeLinc permissions, so welinc-auth refuses custom roles anywhere else (2026-11-30). Their members are 5 new people rather than existing ones, so no demo login loses its role (VRMS allows one role per person). Runner up: switching two admins or bulk mechanics to the new roles, rejected because it thins the demo logins. Runner up: one generic "Viewer" per system, rejected as unrealistic.
- **Deletion and grant counts**: two pending deletion requests and three finished over the year (two rejected, one cancelled); two live temporary grants and four ended. The first draft had an admin asking on behalf of someone who left, and grants held by a relief mechanic and an ops person. The build found that only the person can ask for deletion and that a grant is always a suite admin's own role for 1 to 8 hours, so every grant is the suite admin's (2026-11-30). No approval is seeded, since it would delete someone on the roster. Runner up for the live grants: a second suite admin in people.json, rejected to keep the roster and spec 0006's suite admin count as they are. Reasoned from about 129 staff (after AC-19a's roster) with ordinary turnover; the roster change doesn't move them, since field crew rarely hold grants.
- **The seed id space** in auth is a UUID v5 from `welinc-auth-seed:<key>`, the same idea as VMMS's `seedId`. Runner up: a flag column, rejected because it needs a schema change. `system_roles` has no id, so the seed's two custom roles are keyed by their fixed codes instead.
- **Photo storage** ships photos already processed (stored file plus thumbnail, as `processImage` makes them) and writes them with `BlobFileStore` at the keys `attachmentKeys` builds, so they match real uploads without running the image pipeline in the seed. Runner up: calling `AttachmentsService.upload`, rejected because it needs a signed in user and an open ticket (the cross check found this).
- **Trucks are left alone**: the seed never writes truck status, odometer or retirement, because the fleet sync copies them from VMMS and would undo them (the cross check found the old seed did this). History is fitted under VMMS's odometer instead.
- **BMS is one command per service** (`npm run seed` in each), your call after a check showed staging BMS has never been seeded and you said none of BMS's current seeds are supported. The script never calls BMS's internal demo steps, so when BMS replaces its seeds, the next reseed runs the new ones without breaking. Runner up: running BMS's documented six step hosted chain, rejected because it ties the script to seeds BMS doesn't stand behind.
- **Repair numbers stay dated** like real ones (`REP-YYYYMMDD-XXXX`), so a reseed on another day changes them. Runner up: numbers not tied to the date, rejected because they would look unlike every real ticket.
- **Embeddings** run only with an AI key, so the AI stays optional (as `AGENTS.md` requires).
- **The script's staging mode** starts Container Apps jobs and polls their executions, instead of connecting to staging databases from your laptop. Runner up: direct database connections, rejected because the databases are private.

### Decision table (industry check)

| Decision | What the industry does | Ours |
|---|---|---|
| Two layers | One demo account where every module tells the same story (Fleetio, Samsara) | Holds within the ownership rules |
| VMMS owns trucks, VRMS proposes 36 | The system that owns the fleet seeds it | Holds |
| One moving 12 month window | Demo data stays fresh relative to now | Holds |
| Statuses reachable today | Every column has work | Holds, with the later feature rule |
| Phone shot photos | Inspection photos on work orders (Fleetio, Shopmonkey) | Holds |
| Drivers from people.json | One person record across modules | Holds |
| Fixed ids for cross rows | Linked records across modules | Holds |
| Auth history and pending items | Admin consoles show real activity (Okta, Google Workspace) | Holds |
| Change trail, stored AI history | Change history on every record | Holds |
| Same story every reseed, dry run | Demo orgs reset to one known data set | Holds |
| About 1 in 10 in the shop, toward 5, at most 15% | About 95% availability targeted, 83 to 96% reported by class | Holds (was 55%); 14% on 36 trucks is the high end, for status coverage |
| Scale by volume, company at guide size | Demo data sized to the story, believable before big | Holds |

### Trucks in the shop versus status coverage (2026-11-30)

**The conflict.** The app allows one open repair per truck, so open tickets equal trucks in the shop. AC-8 (8 to 12%) gave 1 open ticket on VMMS's 6 trucks and 3 or 4 on 36, while AC-9 wanted all five open statuses at once, which needs at least 5. AC-9 failed even on the full fleet, and the milestone 1 seed picked the open status by the clock.

**Scale guide.** You shared figures from the real company about six months ago (35 trucks, 24 drivers, 42 helpers), as a guide for scale, not exact targets. The proposal keeps 36 trucks: one truck off reads the same, and the proposal already went out in that form.

**Options considered:**
- **Realism wins** (AC-8 as it was, open statuses in a fixed order): good, but the full fleet never shows all five open statuses.
- **Coverage everywhere** (always 5 in the shop): fine on 36 (14%), but 5 of 6 (83%) on today's fleet reads as a fleet in crisis.
- **Timing only** (the milestone 1 code): the defense script can't count on a status.
- **Fleet aware (chosen)**: about 1 in 10, raised toward 5 but capped at 15%. The real fleet shows every open status, and the small fleet stays believable. The cap is the honest ceiling from the availability figures below.

**Why 5 of 36 is believable.** The most quoted target is about 95% availability, but sources say no commercial benchmark exists and it depends on class; Toronto's fleet reports 83% for heavy duty units and 96% for others. A mixed fleet (16 Light, 10 Medium, 10 Heavy Duty) in the rainy season sits between. With about 0.7 drivers per truck (your guide; US for hire carriers run about 0.9), 5 in the shop still leaves 31 trucks for 24 drivers, so dispatch never runs short.

**The fixed open status order** follows how long real shops sit in each status: work in progress is the most common, waiting for parts is long, verification and assignment are short, and a fresh OPEN ticket is the easiest to create live.

**Ticket volume.** The share in the shop over the year is about tickets per truck × days in the shop ÷ 313 working days. 8 to 11 tickets a truck at 3 to 6 working days each keeps the history near today's share, so the dashboard's past charts don't contradict today.

**Crew (AC-19a).** Drivers at about 0.7 per truck give 24 for 36 trucks. Helpers (pahinante, a separate role with a non professional licence in Philippine job posts): 1 on a Light Duty van, 2 on a Medium or Heavy truck, which averages about 1.6 per crew; 24 × 1.6 ≈ 38, plus about 10% spare ≈ 42. No published Philippine helper ratio was found, so this is reasoned, not cited. Runner up: keep 12 and 20, rejected because 0.33 drivers per truck can't run 36 trucks believably. The counts are "about": you treat your figures as a guide, and the exact list is picked while building.

**Mechanics (AC-8b, AC-19a).** people.json held 69 VRMS mechanics (5 named, 60 bulk, 4 state accounts) and 8 VRMS chiefs, about two mechanics per truck, which no fleet runs. Research on staffing:
- No single ratio exists; published examples run from about 10 vehicles per technician (transit buses) to 55 to 75 (utilities), with heavy trucks at the low end. One trade answer gives about 12 trucks per technician as a rough, unsourced norm.
- The preferred method is workload: repair hours a year (one example: 40 hours per dump truck) divided by a technician's productive hours (about 1,350 to 1,600 a year). For 36 trucks that gives only 1 to 3.
- No Philippine ratio was found. Lower wages (one Marilao diesel mechanic post pays ₱800 a day), older trucks and rough roads mean more hands per truck than the US figures.

The roster is 15 mechanics and 3 chiefs: about one mechanic per 2 to 3 trucks, generous on purpose, because the same people do VMMS maintenance and VRMS repairs, local shops lean on labour, and leave needs cover. The split follows workload, not truck count: weighting Light Duty 1, Medium 1.5 and Heavy 2 (the vehicle equivalency idea) gives Marikina 17, Sta. Rosa 22, Pulilan 12, so 15 mechanics split 5, 6 and 4, which matches the split you suggested. The seed computes it from VMMS's trucks, so it follows whatever fleet VMMS seeds.

Options considered: keep all 69 and size the work (most of them with 0 to 2 jobs a year), rejected because you want the roster itself to be realistic; cut to about 9 (the strict workload figure), rejected as too thin for three garages with leave and VMMS work. Chiefs drop from 8 to one per garage; the multi and state accounts stay because spec 0006 keeps them for tests. Chiefs leave the crews, since a chief assigns and verifies. The old rule that every demo login gets two live jobs can't hold with one open repair per truck and 1 to 5 open tickets, so demo mechanics now go first on open tickets.

**Scale up by volume, not headcount.** A demo looks busy from records per day (charts, lists, paging, forecasts), not from truck count. A company bigger than the real one adds nothing a panel would notice, and costs longer staging seeds (35 minute cap per step) and more blobs before the credit ends. So the company stays at guide size, and volume grows: 290 to 400 VRMS tickets a year, and, as asks, about 15 to 25 BMS bookings a working day (from 150 over 90 days) and preventive maintenance on every VMMS truck.

## References

- [Automotive Fleet: how to track, measure and reduce fleet downtime](https://www.automotive-fleet.com/articles/how-to-track-measure-and-reduce-fleet-downtime)
- [GoFMX: fleet management metrics (95% availability, no single commercial benchmark)](https://www.gofmx.com/blog/fleet-management-metrics/)
- [City of Toronto fleet services availability report, 2024](https://www.toronto.ca/legdocs/mmis/2025/gg/bgrd/backgroundfile-253952.pdf)
- [Government Fleet: factors affecting fleet availability benchmarks](https://www.government-fleet.com/152980/10-factors-affecting-fleet-availability-benchmarks)
- [Fleet Maintenance: industry standard ratio for trucks to technicians](https://www.fleetmaintenance.com/tech-tips/article/10330286/what-is-the-actual-industry-standard-ratio-for-trucks-to-technicians)
- [Government Fleet: how to calculate technician to vehicle ratios](https://www.government-fleet.com/146908/how-to-calculate-technician-to-vehicle-ratios)
- [Government Fleet: rethinking the formula, how many technicians are needed](https://www.government-fleet.com/10224485/rethinking-the-formula-how-many-technicians-are-needed)
- [Collective Data: vehicle equivalency analysis for staffing](https://collectivedata.com/articles/vehicle-equivalency-analysis/)
- [Inquirer: outsourced maintenance at a small Manila trucking firm](https://business.inquirer.net/?p=279204)
- [foundit: diesel mechanic posting, Philippines](https://www.foundit.com.ph/job/mechanic-inventory-exchange-group-of-companies-taguig-40080367)
- [FleetOwner: trucking by the numbers, driver to truck ratio](https://www.fleetowner.com/operations/article/55417849/trucking-by-the-numbers-2026-for-hire-private-and-driver-stats)
- [Bossjob: truck driver and helper posting, licence split](https://bossjob.com/en-us/job/truck-driver-taguig-366582)

## Evidence: what the scans found (2026-11-30)

- **VRMS** (`welinc-backend-vrms/prisma/seed.ts`): wipes and rebuilds; 3 garages and 70 trucks of its own (22 hand written in `seeds/catalog.ts`, 48 generated), null `vmmsVehicleId`; 18 drivers not in people.json; 23 knowledge entries; 22 months of tickets from a seeded PRNG (random unless `SEED` is set); statuses ASSIGNED, IN_PROGRESS, FOR_VERIFICATION, CLOSED, CANCELLED only; about 55% of trucks in the shop; no attachments, AI rows, referrals, expedites, setting, lookup or truck changes; `vrms_people` filled only by the directory sync; people.json copy differs from auth's (suite admin's name).
- **welinc-auth**: 147 people in people.json, idempotent upsert, `--reset` local only, state people skipped on staging; no deletion requests, temporary grants, custom roles, sessions, account or role events. `account_events`, `role_events` and `permission_changes` are append only (triggers).
- **VMMS**: one transaction that wipes every table, VRMS integration rows included; 6 trucks from a fixed plate list in `prisma/seeds/vmms.seed.ts` (the seed fails if one is missing), with deterministic ids (`seedId`, sha1 of `welinc-vmms-seed:<key>`); 15 work orders plus successors; fuel on one truck; no referrals to VRMS; no staging seed job.
- **BMS**: baseline catalogs and 12 drivers and 20 helpers (licences `DEMO-1..12`; `bms-dispatch-service/scripts/seed-crew.mjs` throws unless its people.json copy holds exactly 12 and 20); a full demo of 150 bookings over 90 days, all on one truck (CAK 9043), one driver and one helper, "DEMO Client" names, one route, a frozen start date; reads VMMS's fleet live and refuses when VMMS is down; no Wix bookings; no staging seed job. BMS's forecast needs at least 14 to 28 days and reads up to 400.
- **Staging**: only `auth-seed` and `vrms-seed` jobs exist (`infra/env.bicep`); VMMS and BMS seeds were run by hand on Nov 22 inside their migrate jobs. `scripts/setup.sh` never runs `fleet:link`.
