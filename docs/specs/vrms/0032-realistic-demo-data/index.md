# 0032. Realistic demo data across the suite

**Date**: 2026-11-30
**Status**: In Progress

## Summary

This spec makes the demo data on local and staging look like one real trucking company that has been running for a year. VRMS and welinc-auth get a full, repeatable reseed that you build. VMMS and BMS get a written proposal for their side, which they may take, change or skip. VMMS stays the owner of the trucks, so VRMS builds its history on whatever trucks VMMS seeds, and nothing in VRMS breaks if the proposal is never adopted. One workspace command runs every seed in the right order, shows a dry run (a preview that changes nothing) first, and only wipes data after you confirm.

## Requirements

**User stories**:
- As the lead, I want one command that reseeds the whole suite in the right order, so the staging demo is never left half seeded or seeded in the wrong order.
- As a defense panelist, I want every VRMS and portal screen to show a believable year of work (about one in ten trucks in the shop, real looking photos, real names, a real change trail), so the system reads as used, not as a mockup.
- As the lead, I want the same story after every reseed, so a defense script written after the last reseed keeps working.
- As the VMMS or BMS group, I want a clear proposal of trucks, ids and fixes, so we can line our seeds up with VRMS if we choose to.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):

*Run order and safety*

- **AC-1**: `scripts/seed-demo.sh <local|staging>` (workspace root, Git Bash and macOS) runs the seeds in this order: welinc-auth (`db:deploy`, `seed`, `seed:clients`), VMMS (`npm run seed`), VRMS `fleet:link` (a dry run first; it stops if the plan reports a clash), then `fleet:link -- --confirm`, VRMS `seed`, then BMS (AC-3a). The exact command and container per step are in the **Run steps** table below. A step that fails stops the run with that step's name and exit code, and later steps do not run. A step that fails partway leaves that system half seeded; running the script again fixes it (each seed starts from its own cleanup).
- **AC-2**: Without `--confirm`, the script changes nothing. It prints the environment and each step in order with what it will wipe. On `local` it also prints the current row counts of the main tables per system (auth `users`; VMMS `vehicles`, `maintenance_schedules`; VRMS `vehicles`, `repair_tickets`, `attachments`; BMS `bookings`). On `staging` it prints the plan without counts (there is no read only database role there). With `--confirm` on `staging`, it also asks you to type `staging` before the first step, and aborts on anything else.
- **AC-3**: On `staging`, each step runs as its Container Apps job, using the pattern in `docs/integration/deploy-templates/deploy-backend.yml`: `az containerapp job update` sets the image and command, `job start` returns the execution name, the script polls `job execution show` every 10 s until Succeeded, Failed, Stopped or Degraded, and prints `job logs show` on failure. The script waits at most 35 minutes per step. Because a job's command is stored on the job, running `fleet:link` and then `seed` in `vrms-seed-staging` is two updates in a row, and the script sets the job's command back to `npm run env:check` at the end, even after a failure. The script never runs `prod` and refuses an environment name other than `local` or `staging`.
- **AC-3a**: BMS is one command per service, the same contract as VMMS: the script runs `npm run seed` in each BMS service (booking, dispatch, completion, analytics), in that order, and nothing else. It never calls BMS's internal demo steps (`seed-demo.mjs plan`, `apply` and so on), since BMS doesn't support its current seeds. Today that gives catalogs, drivers and helpers and no bookings; when BMS makes `npm run seed` its supported demo (the AC-24 ask), the next reseed runs it with no change to the script. Staging BMS has never been seeded (only migrations ran), so the first staging reseed is also its first BMS seed.
- **AC-4**: `infra/env.bicep` gains, on non production environments only:
  - a manual job `vmms-seed-<env>` from VMMS's existing seed image (`images['vmms-seed-<env>']`), command `npm run seed`, the owner database role (its cleanup switches append only triggers off), `SEED_ALLOW=staging`, and VMMS's app settings and secrets;
  - manual jobs `bms-booking-seed-<env>`, `bms-dispatch-seed-<env>`, `bms-completion-seed-<env>` and `bms-analytics-seed-<env>` from BMS's existing seed images (`docs/context/bms/hosting-handoff.md`), command `npm run seed`, the database role each service's migrate job uses, `SEED_ALLOW=staging`, and each service's app settings and secrets (the names fit the 32 character limit, checked while building);
  - `auth-seed-<env>` moved from the app role to the owner role, with the same comment as `vrms-seed` (AC-22 switches triggers off);
  - `vrms-seed-<env>` with a 30 minute replica timeout (was 10), the storage settings `STORAGE_ACCOUNT_URL` and `STORAGE_CONTAINER`, `GEMINI_API_KEY` when set, and the VMMS client settings and service token secrets that `fleet:link` needs (checked against `prisma/fleet-link.ts`), with `SENTRY_ENVIRONMENT` not `production`;
  - the identity `vrms-seed-<env>` runs as holds Storage Blob Data Contributor on `vrms-attachments` and Storage Blob Delegator on the account, like the backend app.
  Nothing changes in the VMMS or BMS repos.

*The VRMS story*

- **AC-5**: The VRMS seed no longer creates, deletes or edits trucks and garages. Its cleanup deletes tickets and everything under them as today, but never `vehicles`, `garages` or the fleet sync's `vehicle_changes` rows (actor VMMS). Once, after the cleanup, it removes legacy trucks: no `vmmsVehicleId` and no tickets left. It requires linked active trucks with a garage. If none exist it exits 1 with "Run VMMS's seed and `fleet:link -- --confirm` first" and writes nothing. A linked truck with no garage is skipped with one log line. It builds history for every other linked active truck, whatever their number (6 today).
- **AC-5a**: The seed never writes a truck's `status`, `odometer`, `isActive` or `deletedAt` (the fleet sync owns them, and would undo them). A truck's history starts at its VMMS odometer minus the kilometres it drove over the window (from its km per day), so every ticket's odometer is below today's. "In the shop" shows through the truck's open ticket, not its status. The seed retires no truck (retirement is flow 4, which seeds itself when built).
- **AC-6**: The story covers one 12 month window ending at the run, counted in Manila time: the oldest ticket was opened on or after the same Manila date one year earlier, the newest today, and nothing is dated in the future except due dates. Shop hours stay 07:30 to 17:00 Manila, Monday to Saturday, as today.
- **AC-7**: The same story comes back on every reseed. With no `SEED` set, the seed uses the fixed default `SEED = 20261130` (in `seeds/random.ts`; every id the seed makes, attachment ids included, comes from the same seeded generator). Two runs on the same truck list and the same day make the same tickets, statuses, people and photos. A run on a later day shifts every date, so repair numbers (`REP-YYYYMMDD-XXXX`, dated like real ones) shift too. The defense script is written after the last reseed. Setting `SEED` gives a different story.
- **AC-8**: At the time of the run, at least 1 active truck is in the shop, and otherwise about 8 to 12% (an open ticket in OPEN, ASSIGNED, IN_PROGRESS, ON_HOLD or FOR_VERIFICATION). The rates behind it are reasoned, not even: more repairs in the rainy season (June to October: brakes, electrical, wipers), more on older and higher kilometre trucks, more at the busiest garage. With 6 trucks this gives 1, with 36 it gives 3 or 4.
- **AC-8a**: Truck facts come from the linked truck only: model, make, capacity, size class (`truckSizeCategory`), garage and odometer as the fleet sync wrote them. The repair mix follows the size class (small trucks lean to brakes, suspension and electrical; big ones to air brakes, clutch and tyres). A truck with no size class uses the "small truck" mix. The km per day comes from the size class (small 90 to 130 km, big 150 to 250 km), fixed per truck by the seed.
- **AC-9**: Ticket statuses are every status the app can reach today, each present at least once: OPEN, ASSIGNED, IN_PROGRESS, ON_HOLD, FOR_VERIFICATION, CLOSED and CANCELLED. An OPEN ticket has its opening audit row and no assignments. ON_HOLD is entered from IN_PROGRESS through move M7, with the audit row the API writes (the hold note lives in that row), and left through M8; a few closed tickets had one hold on the way, rarely two. OUTSOURCED and PENDING_APPROVAL are not seeded; features 36 to 39 add their own seed rows when built (the rule in `## Consequences`).
- **AC-10**: Drivers on VRMS tickets are exactly the people.json people who hold the BMS Driver role, read from VRMS's own copy of people.json, whatever their number. Each Driver row takes the person's name and a licence number in the LTO format (letter, two digits, dash, two digits, dash, six digits), derived from the person's fixed id, so it's the same on every reseed. The VRMS only drivers of today's seed are gone. A ticket from a referral has no driver, as today.
- **AC-11**: VRMS's copy of people.json matches welinc-auth's byte for byte (`seed:check` passes).
- **AC-12**: The bell has its recipients. After writing the history, the seed starts the backend's application context (as `fleet-link.ts` does) and runs one full directory sync (`DirectorySync.recover()`) before the notification seed, so `vrms_people` is filled and `verify_requested` and other recipient based items appear. If the sync fails, the seed fails.

*Trails, AI and cross system rows*

- **AC-13**: The settings history shows a believable trail: a handful of changes by named VRMS admins spread over the year (for example the due date rules and the email delay), each a real `setting_changes` row with its `before` and `after`. The values in force are the defaults unless the last change in the trail says otherwise, and the seed bumps `settings_state.version` so the cache reloads.
- **AC-14**: Lookup lists and trucks have history: a few lookup edits (a vehicle type renamed, a corporation added) as `lookup_value_changes` rows, and on trucks only changes the fleet sync won't undo (a note on a past odometer correction from a ticket, linked by `repairTicketId`). The seed never sets a truck's type: the sync derives it from the size class. Seeded `vehicle_changes` rows are deleted on a reseed; the sync's own rows (actor VMMS) stay.
- **AC-15**: Some tickets carry past AI diagnoses: about one in five tickets from the last 6 months. Each holds `input`, `similar` (issues from the seeded history) and a `result` drawn from the knowledge base entry the issue matches, with model name, confidence and latency, and about two thirds have mechanic feedback (helpful or not, some with a short note). No live AI call is made. After the rows, the seed builds embeddings by running the existing `prisma/ai-embed-all.ts` only when `GEMINI_API_KEY` is set, and otherwise skips them with one log line.
- **AC-16**: VMMS referrals and BMS expedite requests are seeded on VRMS's side with fixed ids from the proposal (AC-24): a few referrals spread over the year (most accepted into a ticket, one rejected, one waiting) on linked trucks, and a few expedite requests on open or recent tickets (granted, declined, one waiting). The **Value sourcing** table names every required field. `payloadHash` uses the integration's own `payloadHash()` (`src/modules/integrations/referrals/referral-intake.ts`) on the seeded body. Decided rows get one `deliveries` row already DELIVERED, so nothing is sent later, and waiting rows get none until someone decides. These rows are seeded whether or not VMMS and BMS hold the same ids: the ticket shows its source, and nothing calls VMMS or BMS for them. The bell then shows `referral.received` and `expedite.received`.

*Photos*

- **AC-17**: The seed ships with a library of about 30 to 40 photos in `welinc-backend-vrms/prisma/seeds/photos/`, each a free licence photo (CC0 or the Pexels licence) that looks like a phone shot in a working repair shop: no studio or product shots, no watermarks, no faces, no other company's logos, no readable plates. Each one is stored already processed: the file as `processImage` (`src/modules/attachments/image-pipeline.ts`) would store it, plus its WebP thumbnail, with metadata stripped. `photos/CREDITS.md` lists each file's source page, author and licence. A small script in the repo rebuilds the processed pairs from the originals.
- **AC-18**: Most closed tickets have one or two proof photos picked by the ticket's repair type, and some tickets also have a vehicle photo (Before). Each photo's `takenAt` falls after the work started, except one or two on purpose, so the "taken before work" check has something to show. The seed writes each pair with `BlobFileStore` at the keys `attachmentKeys(ticketId, attachmentId, ext, true)` builds (`src/modules/attachments/file-store.ts`), then writes the `attachments` row itself, with `sha256`, size, width and height of the stored bytes. It never calls `AttachmentsService.upload` (that needs a signed in user and an open ticket). The same story writes the same keys; blobs a changed story no longer uses are removed by the nightly sweep.

*welinc-auth*

- **AC-19**: The auth seed adds pending and finished account deletion requests (two pending, three decided over the year), temporary grants (two active, four ended or expired), and custom roles per system that match real job titles, each with members and permissions. Counts are reasoned from 147 staff (see `rationale.md`), not spread evenly.
- **AC-20**: The auth seed adds 12 months of sign in history and account and role events for the seed people, shaped by who they are: office staff sign in on most workdays from laptops, mechanics on shift days from phones, drivers and helpers from the BMS mobile app, bulk crew less often, a few people not signed in for over 30 days (so People shows its Inactive group). The locked account has the failed attempts that locked it. `last_signed_in_at` matches each person's newest sign in.
- **AC-21**: The auth seed adds a few live sessions (laptops for office staff, phones for mechanics): `lastActivityAt` within the last hours before the run, idle and absolute expiry in the future by the same rules the session service uses, no `ssoHandleHash`, and a refresh token whose hash comes from random bytes nobody holds, on an existing OAuth client. None can be used to sign in. They show as live in the portal until their idle expiry passes, then as ended, like any session.
- **AC-22**: Auth's seeded history can be replaced on every reseed without touching anything real. Seed rows have ids from a fixed seed id space (a UUID v5 from `welinc-auth-seed:<key>`) on every table that takes an explicit id (`account_events`, `role_events`, `account_deletion_requests`, `temporary_grants`, `sessions`, `refresh_tokens`, custom `system_roles`). The reseed computes that id set from the keys, and in one transaction: switches off `account_events_append_only`, `role_events_append_only` and the `permission_changes` append only trigger (`DISABLE TRIGGER` by name, never `ALL`), deletes only rows with those ids, switches them back on, and writes the new rows. Rows of real people or real actions stay. Locally, `--reset` keeps its current behaviour.
- **AC-23**: Custom roles, members and grants are created through the same code or SQL the portal uses, so the existing triggers write `directory_changes`, `role_events` and `permission_changes`; the seed never writes feed rows itself. A custom role's permissions are checked against the catalog tables, and the seed fails if a code is missing (so it needs `db:deploy` first, as AC-1's order does). VRMS's roster and permission syncs pick them up on their next run, through their normal cursor or their full read after a refused cursor.

*The proposal (layer 2)*

- **AC-24**: `docs/integration/demo-data.md` holds the proposal for VMMS and BMS, written for those groups: (a) a 36 truck fleet (Marikina 16, Sta. Rosa 12, Pulilan 8) with plate, make, model, size class (BMS's N1 to R2 classes), garage, start odometer, km per day and status, keeping today's 22 hand written plates, with the bigger trucks mostly at Sta. Rosa and the small ones mostly in Marikina; (b) the fixed ids, work order and job order numbers, and bodies of each referral and expedite in AC-16, so VMMS and BMS can seed the same rows; (c) BMS asks: bookings spread across trucks, drivers and helpers by size class and garage, real looking customer names and Philippine addresses, a 12 month window that moves with today instead of a frozen start date, driver licences matching AC-10, and making `npm run seed` in each service their supported seed (baseline plus demo), runnable as a Container Apps job, since the reseed calls only that; (d) VMMS asks: keep VRMS integration rows on its reseed (its seed wipes them today, and its spec 0027 `verify.md` says it doesn't), keep the same truck ids (`seedId`), match the 12 month window, seed the AC-16 referrals, and align its analytics mock rows; (e) the run order of AC-1. It says plainly that every item is a suggestion.
- **AC-25**: VRMS works the same whether or not the proposal is adopted: with VMMS's 6 trucks the seed, the dashboard, analytics and the bell still fill, only smaller.

*Production*

- **AC-26**: Production is unchanged: `seed -- --reference` and its guards behave exactly as in spec 0008 AC-15, `seed-demo.sh` refuses `prod`, and the new seed jobs and settings exist only on non production environments.

## Decision

**Chosen option**: Option 2: two layers, VMMS owns the fleet.

VRMS and welinc-auth get a full, repeatable reseed that you build, on top of whatever trucks VMMS seeds. VMMS and BMS get a proposal they may adopt, and one workspace script runs every seed in order behind a dry run.

**Implementation skills**: `prisma-client-api` (`.claude/skills/prisma-client-api/`) · `prisma-cli` (`.claude/skills/prisma-cli/`) · `nestjs-best-practices` (`.claude/skills/nestjs-best-practices/`) · `azure-container-apps` (ask first, for the jobs) · `azure-deployment-preflight` (ask first, before the Bicep apply)

## Rationale

See [rationale.md](rationale.md).

## Feature design

**Data model sketch**: no schema change in any repo. Everything fits the existing tables:

| Repo | Tables the seed now fills (new) | Tables it keeps filling |
|---|---|---|
| welinc-backend-vrms | `attachments` (+ blobs), `ai_diagnoses`, `ai_diagnosis_feedback`, `issue_embeddings` (only with `GEMINI_API_KEY`), `referrals`, `expedite_requests`, `deliveries` (decided rows only), `setting_changes` (+ the matching `app_settings`), `lookup_value_changes`, `vehicle_changes` (notes only), `vrms_people` (through the directory sync) | tickets and everything under them, `audit_logs`, `drivers` (now from people.json), mechanics, knowledge, notifications |
| welinc-auth | `account_deletion_requests`, `temporary_grants`, custom `system_roles` with their permissions and members, `sessions` and `refresh_tokens` (unusable), `account_events`, `role_events`; `directory_changes` and `permission_changes` only through the existing triggers | users, role assignments, OAuth clients |
| welinc-backend-vrms | stops writing and deleting `vehicles` and `garages` (they come from `fleet:link` and the fleet sync) | |

**State transitions**: none new. The seed writes tickets through each status's real moves (M1 onward, M7 and M8 for holds) with the audit rows the API writes, as today.

**API surface**: no new HTTP routes. The new surfaces are commands:

| Command | Where | Key inputs | Key outputs | Guard | Key errors |
|---|---|---|---|---|---|
| `scripts/seed-demo.sh <env> [--confirm]` | workspace | `local` or `staging`; `--confirm` | the plan (dry run) or each step's result | refuses `prod`; types `staging` | exit 1 on a failed step, naming it |
| `npm run seed` | welinc-backend-vrms | `SEED` (optional), `SEED_ALLOW` | the story | AC-5 linked trucks check; spec 0006 guard | exit 1, nothing written before the check |
| `npm run seed` | welinc-auth | as today | people, clients, history | spec 0006 guard; state people skipped on staging | exit 1 |
| `vmms-seed-<env>` job | infra | VMMS's `npm run seed` | VMMS's seed | non production only | failed execution |
| `bms-*-seed-<env>` jobs | infra | each BMS service's `npm run seed` | BMS's seed | non production only | failed execution |

**Run steps**:

| Step | Local (from the workspace root) | Staging job and command |
|---|---|---|
| Auth | `docker exec welinc_auth_service npm run db:deploy`, then `npm run seed`, then `npm run seed:clients` (as `scripts/setup.sh` does today) | `auth-seed-staging`: `npm run db:deploy && npm run seed && npm run seed:clients` |
| VMMS | `docker exec welinc_vmms_backend npm run seed` | `vmms-seed-staging`: `npm run seed` |
| Link (dry run) | `docker exec welinc_vrms_backend npm run fleet:link` | `vrms-seed-staging`: `npm run fleet:link` |
| Link | `docker exec welinc_vrms_backend npm run fleet:link -- --confirm` | `vrms-seed-staging`: `npm run fleet:link -- --confirm` |
| VRMS | `docker exec welinc_vrms_backend npm run seed` | `vrms-seed-staging`: `npm run seed` |
| BMS | `npm run seed` in each BMS service container (booking, dispatch, completion, analytics, via `docker compose -f docker-compose.bms.yml exec -T <service>`) | `bms-booking-seed-staging`, `bms-dispatch-seed-staging`, `bms-completion-seed-staging`, `bms-analytics-seed-staging`: `npm run seed` each, in that order |

Container names are checked against the compose files while building, and the table is updated if one differs.

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| VRMS seed | the truck list, plates, model, make, capacity, size class, garage, odometer | VRMS `vehicles` and `garages` after `fleet:link` and the fleet sync (VMMS's seed) |
| VRMS seed | history start odometer | the truck's VMMS odometer minus km per day × days in the window |
| VRMS seed | km per day, repair mix | the truck's size class (AC-8a) |
| VRMS seed | "today" and the 12 month window | the run's clock, in Manila time (`manilaDateKey`) |
| VRMS seed | which story | `SEED` env var, else `20261130` in `seeds/random.ts` |
| VRMS seed | in shop share, seasonal, age and garage rates | constants in the repair simulation, tuned to AC-8 |
| VRMS seed | repair numbers | `REP-` + the ticket's Manila open date + seeded suffix, as today |
| VRMS seed | driver names | VRMS's copy of people.json, people with a BMS DRIVER role |
| VRMS seed | driver licence numbers | derived from the person's fixed people.json id (deterministic, LTO format) |
| VRMS seed | hold notes | a short list in the seed (waiting for parts, waiting for the driver, waiting for approval of cost) |
| VRMS seed | referral `id`, `maintenanceScheduleId`, `workOrderNumber`, `findings` (`checklistItemId`, `label`, `note`), `odometerReading`, `chiefMechanicRemarks`, `receivedAt` | a table in the seed, the same values as `docs/integration/demo-data.md`; `vehicleId`, `vmmsVehicleId`, `vehiclePlate` from the linked truck; odometer from the truck's history at that date |
| VRMS seed | expedite `id`, `jobOrderNumber`, `reason`, `neededBy`, `newPriority`, `newDueAt`, decision fields | a table in the seed, the same values as the proposal; the decision by a seeded chief or admin |
| VRMS seed | `payloadHash` on both | `payloadHash()` in `referral-intake.ts`, over the seeded body |
| VRMS seed | photo bytes and thumbnails, which photo fits which repair type | `seeds/photos/` (processed pairs) and a map from repair type to file names |
| VRMS seed | photo storage keys | `attachmentKeys(ticketId, attachmentId, ext, true)`, with the seeded attachment id |
| VRMS seed | photo `uploadedBy` | the mechanic assigned to the ticket (people.json id and name) |
| VRMS seed | AI diagnosis `result`, `similar`, `model`, `confidence`, `latencyMs` | the matched knowledge entry; similar issues from the seeded history; model name from `GEMINI_MODEL`'s default; confidence and latency from seeded ranges |
| VRMS seed | whether to build embeddings | `GEMINI_API_KEY` set or not |
| VRMS seed | settings, lookup and note actors | seeded VRMS admins from people.json (`shared-ids.ts`) |
| Auth seed | sign in pattern per person | the person's group and roles in people.json |
| Auth seed | device and user agent per session and sign in | a short fixed list (Chrome on Windows laptops, Chrome on Android phones, the BMS mobile app) |
| Auth seed | session expiry values | the session service's idle and absolute lengths, from the run's clock |
| Auth seed | custom role names, permissions and members | a table in the auth seed (real job titles, see `rationale.md`), codes checked against the catalog tables |
| Auth seed | `last_signed_in_at` | the person's newest seeded sign in event |
| Auth seed | seed row ids | UUID v5 of `welinc-auth-seed:<key>` |
| `seed-demo.sh` | local row counts | one count query per system through `docker exec` |
| `seed-demo.sh` | job names and execution status | `infra/env.bicep` naming (`-staging`), `az containerapp job execution show` |

**Key invariants**:
- No seed creates people outside people.json (spec 0006), and the VRMS seed never creates, deletes or edits trucks or garages.
- No seeded session or token can be used to sign in.
- A reseed never deletes rows made by real people in welinc-auth (seed id space only). In VRMS it replaces the whole demo data set, as today, which staging accepts.
- Production gets none of this.

**Security model**: seed commands are run by the lead only (local shell, or Container Apps jobs started with your Azure login). Photos carry no personal data or metadata. Seeded sessions hold random hashes. The proposal doc holds no secrets. The seed job's blob roles match the backend app's, on `vrms-attachments` only.

**Configuration required**: none new in the apps. Infra settings on the seed jobs only (AC-4): `STORAGE_ACCOUNT_URL`, `STORAGE_CONTAINER`, `GEMINI_API_KEY` (optional) and the VMMS client settings on `vrms-seed`. `SEED` stays optional.

**Critical test scenarios**:
- Happy path: a fresh local stack, `seed-demo.sh local --confirm`, then the VRMS dashboard shows 1 truck in the shop on VMMS's 6 trucks, a closed ticket shows proof photos, People shows "last signed in" for most people, verifies **AC-1**, **AC-5**, **AC-8**, **AC-18**, **AC-20**
- Repeatable: two runs on the same day with no `SEED` produce the same repair numbers and statuses, verifies **AC-7**
- Fleet: after a reseed, the trucks' status and odometer equal VMMS's, and no truck was retired by the seed, verifies **AC-5a**
- Failure: the VRMS seed on a database with no linked trucks exits 1 and writes nothing, verifies **AC-5**
- Failure: a step fails in the middle, later steps don't run, and the job's command is reset, verifies **AC-1**, **AC-3**
- Safety: a dry run changes no row; `staging --confirm` with a wrong typed word aborts; `prod` is refused, verifies **AC-2**, **AC-3**, **AC-26**
- Auth reseed: a real person's account event survives a reseed; seeded history is replaced, not doubled, verifies **AC-22**
- Sessions: a seeded session's refresh token can't be redeemed, verifies **AC-21**

## Build plan

Tracer Bullet: the first milestone proves the whole order end to end on the trucks VMMS really has, then each later one thickens one strand. The proposal goes out in the first milestone so VMMS and BMS have the most time.

1. Thin thread, the order and the fleet
   1. `scripts/seed-demo.sh` for `local`: the step order and Run steps table, dry run with counts, `--confirm`, stop on failure, refuse `prod`, satisfies **AC-1**, **AC-2**, **AC-26**
   2. VRMS seed keeps trucks and garages, removes legacy trucks, checks for linked trucks with a garage, never writes truck state, builds history from the truck facts, satisfies **AC-5**, **AC-5a**, **AC-8a**, **AC-25**
   3. 12 month Manila window, `SEED = 20261130` default, in shop share with seasonal, age and garage rates, satisfies **AC-6**, **AC-7**, **AC-8**
   4. Drivers from people.json with LTO licences; refresh VRMS's people.json copy; the directory sync before the notification seed, satisfies **AC-10**, **AC-11**, **AC-12**
   5. `docs/integration/demo-data.md`, the proposal, and a pointer to it from `docs/integration/seed-accounts.md`, satisfies **AC-24**
2. VRMS states and trails
   1. OPEN and ON_HOLD tickets through M7 and M8, satisfies **AC-9**
   2. Settings, lookup and truck note trails, satisfies **AC-13**, **AC-14**
   3. AI diagnosis history and feedback, `ai-embed-all.ts` only with a key, satisfies **AC-15**
   4. Referrals and expedite requests with the proposal's fixed ids, their deliveries, satisfies **AC-16**
3. Photos
   1. Pick the 30 to 40 photos, process them into stored pairs with the rebuild script, write `CREDITS.md`, include the folder in the seed image, satisfies **AC-17**
   2. Blobs and `attachments` rows at fixed keys, `takenAt` rules, satisfies **AC-18**
4. welinc-auth history
   1. The seed id space and the replace only seed rows reset first, so every later step can run again, satisfies **AC-22**
   2. Deletion requests, temporary grants, custom roles through the portal's code paths, satisfies **AC-19**, **AC-23**
   3. Sign in history, account and role events, unusable live sessions, satisfies **AC-20**, **AC-21**
5. Staging
   1. The job changes in `infra/env.bicep` (what if first, `--domains`), satisfies **AC-4**
   2. `seed-demo.sh staging`: jobs, polling, the typed confirm, the command reset, the four BMS jobs per AC-3a, plus a RUNBOOK section, then one real staging reseed, satisfies **AC-3**, **AC-3a**

## Consequences

**Positive**:
- One command, one order, one story: the staging demo can be rebuilt the day before the defense with no guesswork.
- Every portal and VRMS screen used in the defense has data that reads as real: the Inactive group, deletion requests, temporary access, photos, AI history, the change trail.
- VRMS no longer fights VMMS over trucks, which closes the archived trucks problem from spec 0029.

**Negative / tradeoffs**:
- Until VMMS adopts the proposal, VRMS runs on 6 trucks: charts and lists are thin, and only 1 truck is in the shop.
- The VRMS seed now needs VMMS up and seeded first, locally too. A broken VMMS seed blocks the VRMS reseed (AC-5 makes that loud instead of silent).
- Repair numbers change when you reseed on another day, so the defense script has to follow the last reseed.
- Photos add a few megabytes to the backend repo and seed image, and every reseed writes a few hundred blobs.
- Auth's reseed switches three append only triggers off for a moment. It's scoped to seed rows inside one transaction, and it needs the owner role on the auth seed job.
- A reseed still wipes all VRMS demo data on staging, including anything QA made by hand.

**Neutral**:
- Rule for later features: every feature that adds a ticket status or a table a screen shows (features 31, 36 to 39, 30, 33 and the slice 2 integration flows, retirement included) adds its own seed rows when built, following this spec's story (the window, the fleet, the people).
- `scripts/setup.sh` keeps its "never reseed" behaviour; reseeding is `seed-demo.sh`'s job.
- The stale comment in `repairs.seed.ts` ("Due dates stay empty") goes with the rewrite.

## Follow-up

- [ ] Tell VMMS and BMS about `docs/integration/demo-data.md` once milestone 1 lands (through you; they decide what to adopt).
- [ ] Tell VMMS now, apart from the proposal: their seed's `cleanDatabase` wipes VRMS integration rows, and their spec 0027 `verify.md` says it doesn't.
- [ ] The defense script (which tickets and screens to open) is written after the last staging reseed, from the real repair numbers.
- [ ] Spec 0029's archived trucks note (feature 47 wording) points to this spec once built.

## Migration plan

**Strategy**: no schema migration. The data change is a reseed.
**Phases**:
1. Local: build and run milestone by milestone with `seed-demo.sh local`.
2. Staging: apply the job changes (`apply.sh staging --domains`, what if first), then `seed-demo.sh staging --confirm` once, at least a day before a defense and outside the 2 hour merge freeze.
**Rollback**: run the previous commit's seed images (the jobs take an image tag), or reseed again; the same day gives the same story.
**Risks**: a VMMS or BMS seed change on their side breaks the run close to a defense (mitigation: the dry run and the `fleet:link` dry run step, and reseeding a day early); a seed killed partway leaves that system half seeded until the next run.
