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
- **8 to 12% in the shop** follows the fleet uptime figure fleet software uses (about 90% available). The rates rise in the rainy season, on older trucks and at the busiest yard.
- **One 12 month window that moves with today** gives a year of trends and seasonality and fits BMS's forecast (it reads up to 400 days), without BMS's frozen start date problem.
- **The same story every reseed** is what demo environments do, and it lets the defense script name real tickets.
- **Drivers from people.json** make one set of names across BMS dispatch and VRMS intake. The count follows BMS, since BMS owns its drivers.
- **Fixed ids for cross system rows** reuse the people.json pattern. They work without anyone's private keys, and give history across the year, which a live replay can't. You'll make the live ones by hand at the demo.
- **Only statuses the app can reach** avoids showing an outsourced ticket with no shop, since the shop directory isn't built. Later features seed their own states.
- **Photos that look like phone shots** fit how VRMS is used (mechanics photograph on phones), and free licences keep it legal without a garage visit.
- **Auth's history** fills the portal screens the defense uses. The replace only seed rows reset keeps real people's rows safe on staging, and follows the trigger switch VRMS's seed already uses on `audit_logs`.
- **The dry run, then a typed confirm** guards the one command that can wipe the demo.

### Decisions made while writing (recommendations)

- **Custom roles** come from real job titles, one to three per system where a real company would have them: VRMS "Parts clerk" (tickets and parts costs, read only) and "Garage supervisor" (assign and verify at one garage); VMMS "Fuel auditor" (fuel logs and anomalies); BMS "Dispatcher trainee" (bookings read only, dispatch with approval). Runner up: one generic "Viewer" per system, rejected as unrealistic.
- **Deletion and grant counts**: two pending deletion requests (one asked by the person, one by an admin for someone who left), three decided over the year; two active temporary grants (a relief mechanic covering Pulilan, an ops person covering leave) and four ended. Reasoned from 147 staff with ordinary turnover.
- **The seed id space** in auth is a UUID v5 from `welinc-auth-seed:<key>`, the same idea as VMMS's `seedId`. Runner up: a flag column, rejected because it needs a schema change.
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
| 8 to 12% in the shop | About 90% fleet uptime | Holds (was 55%) |

## Evidence: what the scans found (2026-11-30)

- **VRMS** (`welinc-backend-vrms/prisma/seed.ts`): wipes and rebuilds; 3 garages and 70 trucks of its own (22 hand written in `seeds/catalog.ts`, 48 generated), null `vmmsVehicleId`; 18 drivers not in people.json; 23 knowledge entries; 22 months of tickets from a seeded PRNG (random unless `SEED` is set); statuses ASSIGNED, IN_PROGRESS, FOR_VERIFICATION, CLOSED, CANCELLED only; about 55% of trucks in the shop; no attachments, AI rows, referrals, expedites, setting, lookup or truck changes; `vrms_people` filled only by the directory sync; people.json copy differs from auth's (suite admin's name).
- **welinc-auth**: 147 people in people.json, idempotent upsert, `--reset` local only, state people skipped on staging; no deletion requests, temporary grants, custom roles, sessions, account or role events. `account_events`, `role_events` and `permission_changes` are append only (triggers).
- **VMMS**: one transaction that wipes every table, VRMS integration rows included; 6 trucks with deterministic ids (`seedId`, sha1 of `welinc-vmms-seed:<key>`); 15 work orders plus successors; fuel on one truck; no referrals to VRMS; no staging seed job.
- **BMS**: baseline catalogs and 12 drivers and 20 helpers (licences `DEMO-1..12`); a full demo of 150 bookings over 90 days, all on one truck (CAK 9043), one driver and one helper, "DEMO Client" names, one route, a frozen start date; reads VMMS's fleet live and refuses when VMMS is down; no Wix bookings; no staging seed job. BMS's forecast needs at least 14 to 28 days and reads up to 400.
- **Staging**: only `auth-seed` and `vrms-seed` jobs exist (`infra/env.bicep`); VMMS and BMS seeds were run by hand on Nov 22 inside their migrate jobs. `scripts/setup.sh` never runs `fleet:link`.
