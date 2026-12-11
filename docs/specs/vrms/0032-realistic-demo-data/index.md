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
  - `auth-seed-<env>` moved from the app role to the owner role, with the same comment as `vrms-seed` (AC-22 switches triggers off), and carrying the same `WEB_SESSION_IDLE_MINUTES`, `WEB_SESSION_MAX_HOURS` and `MOBILE_SESSION_IDLE_DAYS` as the auth app, since the seeded sessions' expiry is worked out from the seed's own environment (AC-21);
  - `vrms-seed-<env>` with a 30 minute replica timeout (was 10), the storage settings `STORAGE_ACCOUNT_URL` and `STORAGE_CONTAINER`, `GEMINI_API_KEY` when set, and the VMMS client settings and service token secrets that `fleet:link` needs (checked against `prisma/fleet-link.ts`), with `SENTRY_ENVIRONMENT` not `production`;
  - the identity `vrms-seed-<env>` runs as holds Storage Blob Data Contributor on `vrms-attachments` and Storage Blob Delegator on the account, like the backend app.
  Nothing changes in the VMMS or BMS repos.

*The VRMS story*

- **AC-5**: The VRMS seed no longer creates, deletes or edits trucks and garages. Its cleanup deletes tickets and everything under them as today, but never `vehicles`, `garages` or the fleet sync's `vehicle_changes` rows (actor VMMS). Once, after the cleanup, it removes legacy trucks: no `vmmsVehicleId` and no tickets left. It requires linked active trucks with a garage. If none exist it exits 1 with "Run VMMS's seed and `fleet:link -- --confirm` first" and writes nothing. A linked truck with no garage is skipped with one log line. It builds history for every other linked active truck, whatever their number (6 today).
- **AC-5a**: The seed never writes a truck's `status`, `odometer`, `isActive` or `deletedAt` (the fleet sync owns them, and would undo them). A truck's history starts at its VMMS odometer minus the kilometres it drove over the window (from its km per day), so every ticket's odometer is below today's. "In the shop" shows through the truck's open ticket, not its status. The seed retires no truck (retirement is flow 4, which seeds itself when built).
- **AC-6**: The story covers one 12 month window ending at the run, counted in Manila time: the oldest ticket was opened on or after the same Manila date one year earlier, the newest today, and nothing is dated in the future except due dates. Shop hours stay 07:30 to 17:00 Manila, Monday to Saturday, as today.
- **AC-7**: The same story comes back on every reseed. With no `SEED` set, the seed uses the fixed default `SEED = 20261130` (in `seeds/random.ts`; every id the seed makes, attachment ids included, comes from the same seeded generator). Two runs on the same truck list and the same day make the same tickets, statuses, people and photos. To keep it repeatable, the seed captures "now" once at the start and clamps it back to the last shop close (17:00 Manila, Monday to Saturday) when the run falls outside shop hours, so nothing lands in the future or outside shop hours. Every query the story reads is ordered explicitly (trucks by plate, people by id, garages by name), and the seed sets `createdAt` and `updatedAt` itself instead of using the database clock. The directory sync's own timestamps (AC-12) sit outside the story. A run on a later day shifts every date, so repair numbers (`REP-YYYYMMDD-XXXX`, dated like real ones) shift too. The defense script is written after the last reseed. Setting `SEED` gives a different story.
- **AC-8**: A truck is in the shop when it has an open ticket (OPEN, ASSIGNED, IN_PROGRESS, ON_HOLD or FOR_VERIFICATION). The app allows one open repair per truck (`repairs.service.ts`, "This truck already has an open repair"), so open tickets equal trucks in the shop. At the time of the run, with `n` linked active trucks, the number in the shop is `max(1, round(n × r), min(5, floor(n × 0.15)))`, where `r` is a seeded share between 8 and 12%: about 1 in 10, raised toward one truck per open status (5) but never above 15% of the fleet, except the floor of 1 on fleets under 7. `round` rounds half up. 6 trucks give 1, 20 give 3, 34 to 45 give 5 (36 give 5, 14%); above 45, `r` takes over. Which trucks: with 3 or more in the shop, one truck per garage that has linked trucks comes first (garages by name), then the rest by the existing visit factor weights (`visitFactor` in `seeds/fleet.ts`: kilometres and garage load), ties by plate. The busiest garage is the one with the most linked trucks, ties by name. Over the year each truck gets about 8 to 11 tickets (fewer on newer, lower kilometre trucks), so 36 trucks give about 290 to 400. The rates behind the history are reasoned, not even: more repairs in the rainy season (June to October: brakes, electrical, wipers), more on older trucks (age is the truck's odometer rank, since trucks carry no model year), more at the busiest garage. The rate constants are tuned until these outcomes hold.
- **AC-8a**: Truck facts come from the linked truck only: model, make, capacity, size class (`truckSizeCategory`, which VMMS writes as Light Duty, Medium Duty or Heavy Duty), garage and odometer as the fleet sync wrote them. Light Duty is a small truck; Medium and Heavy Duty are big. The repair mix follows the size class (small trucks lean to brakes, suspension and electrical; big ones to brakes, air brakes on Heavy Duty, clutch and transmission, and tyres). A truck with no size class or any other value uses the small truck mix. The km per day comes from the size class (small 90 to 130 km, big 150 to 250 km), fixed per truck by the seed, and capped at the truck's odometer ÷ the working days in the window, so a low kilometre (newer) truck's history never starts below 0 and it gets fewer tickets. BMS's truck types (N1 to R2) are not size classes and the seed never reads them.
- **AC-8b**: The crews come from whatever people.json and VMMS's trucks hold, never a fixed split. The mechanics are the active people.json people with the VRMS Mechanic role (15 after AC-19a: the 5 demo logins and 10 regulars); the state accounts get no work. Each garage with linked trucks gets a fixed crew sized by its workload: each linked truck counts 1 (Light Duty or no class), 1.5 (Medium Duty) or 2 (Heavy Duty), and the mechanics are split by each garage's share of the total, largest remainder first (ties by garage name), at least 2 per garage while mechanics last, and never fewer than the garage's demo logins. Demo logins stay at their home garage (`HOME_GARAGE` in `repairs.seed.ts`) and count in its crew; the other mechanics fill the remaining places in people.json id order, garages by name. A garage with no linked trucks gets no crew. On the 36 truck proposal this gives Marikina 5, Sta. Rosa 6, Pulilan 4. Each mechanic works only at their own garage, and the work spreads fairly evenly over the crew (a couple carry a bit more, as in real shops). Chiefs are not on crews: each garage's chief (AC-19a) assigns and verifies its tickets. Open tickets give crew places to the garage's demo mechanics first, by email, so a demo mechanic whose garage has an assigned open ticket has live work. With 1 open ticket only 1 or 2 demo mechanics have live work, and an OPEN ticket gives none. A `HOME_GARAGE` name that matches no linked garage logs one warning line, and that login fills places like the others.
- **AC-8c** (demo showcase, 2026-12-11; wins over AC-8, AC-8b and AC-9 where they differ): what the demo logins and chiefs see is built to show every screen while keeping about 1 truck in 3 in the shop. Each garage with demo mechanics holds a fixed list of open tickets (`seeds/showcase.ts`), one per truck, on its first trucks by plate: Sta. Rosa 4 (in progress, for verification, late, sent back), Pulilan 4 (in progress due today, for verification, late, on hold), Marikina 3 (in progress due later, for verification, late). A small garage keeps the first ones in that order and always leaves 2 trucks free (at least 1 showcase ticket). One more truck of the busiest garage waits Open (no mechanic). Garage moves add one more open ticket, the held Marikina to Pulilan move, and the outside shop seed adds one open outsourced job. This replaces AC-8's in shop count and pick, and AC-9's one status per truck order: on 36 trucks, 14 are open (11 showcase, 1 Open, 1 moved on hold, 1 at an outside shop). Every showcase ticket has a known fix and its checklist (partly ticked when in progress or on hold, all ticked when sent back, none before work starts), a hand set due date for the late, today and later ones, and an AI diagnosis with similar repairs. Each demo mechanic has live work (in progress or late), one waiting and one rejected transfer request, one approved handoff to them and one from them, a recent cancelled job and a job they were taken off, so their inbox holds those types. "Due today" is true only on the day of the reseed.
- **AC-9**: Every status the app can reach today appears at least once, as a ticket's current status or in its status trail: OPEN, ASSIGNED, IN_PROGRESS, ON_HOLD, FOR_VERIFICATION, CLOSED and CANCELLED. The open tickets (AC-8) take their current status in this fixed order, by how long real shops sit in each: IN_PROGRESS, ON_HOLD, FOR_VERIFICATION, ASSIGNED, OPEN. So 1 truck in the shop shows IN_PROGRESS, 3 show the first three, and 5 show all five; statuses go to the in shop trucks in AC-8's pick order. Each open ticket's timeline is built back from its status, not left to the clock, so the same day gives the same statuses (AC-7). Ages are in working shop hours before the run's "now":

  | Status | Opened | Audit chain |
  |---|---|---|
  | IN_PROGRESS | 1 to 3 working days ago | opened, assigned, started |
  | ON_HOLD | 3 to 8 working days ago | opened, assigned, started, held through M7 1 to 4 working days ago (hold note from the list) |
  | FOR_VERIFICATION | 2 to 5 working days ago | opened, assigned, started, sent for verification within the last working day |
  | ASSIGNED | within the last working day | opened, assigned, not started |
  | OPEN | within the last 4 shop hours | the opening row only, no assignments |

  Due dates come from the due date rules in settings, as today's seed sets them. Each truck's earlier tickets close before its open ticket opens.

  On a fleet with fewer than 5 in the shop, the missing open statuses still appear in closed tickets' trails, and you show them live in the defense. ON_HOLD is entered from IN_PROGRESS through move M7, with the audit row the API writes (the hold note lives in that row), and left through M8; a few closed tickets had one hold on the way, rarely two, and at least one closed ticket always had a hold. At least one ticket is always CANCELLED. OUTSOURCED and PENDING_APPROVAL are not seeded; features 36 to 39 add their own seed rows when built (the rule in `## Consequences`).
- **AC-10**: Drivers on VRMS tickets are exactly the people.json people who hold the BMS Driver role, read from VRMS's own copy of people.json, whatever their number (24 after AC-19a). Each Driver row takes the person's name and a licence number in the LTO format (letter, two digits, dash, two digits, dash, six digits), derived from the person's fixed id, so it's the same on every reseed. The VRMS only drivers of today's seed are gone. A ticket from a referral has no driver, as today.
- **AC-11**: VRMS's copy of people.json matches welinc-auth's byte for byte (`seed:check` passes).
- **AC-12**: The bell has its recipients. After writing the history, the seed starts the backend's application context (as `fleet-link.ts` does) and runs one full directory sync (`DirectorySync.recover()`) before the notification seed, so `vrms_people` is filled and `verify_requested` and other recipient based items appear. If the sync fails, the seed fails.

*Trails, AI and cross system rows*

- **AC-13**: The settings history shows a believable trail: a handful of changes by named VRMS admins spread over the year (for example the due date rules and the email delay), each a real `setting_changes` row with its `before` and `after`. The values in force are the defaults unless the last change in the trail says otherwise, and the seed bumps `settings_state.version` so the cache reloads.
- **AC-14**: Lookup lists and trucks have history: a few lookup edits (a vehicle type renamed, a corporation added) as `lookup_value_changes` rows, and on trucks only changes the fleet sync won't undo (a note on a past odometer correction from a ticket, linked by `repairTicketId`). The seed never sets a truck's type: the sync derives it from the size class. Seeded `vehicle_changes` rows are deleted on a reseed; the sync's own rows (actor VMMS) stay.
- **AC-15**: Some tickets carry past AI diagnoses: about one in five tickets from the last 6 months. Each holds `input`, `similar` (issues from the seeded history) and a `result` drawn from the knowledge base entry the issue matches, with model name, confidence and latency, and about two thirds have mechanic feedback (helpful or not, some with a short note). No live AI call is made. After the rows, the seed builds embeddings by running the existing `prisma/ai-embed-all.ts` only when `GEMINI_API_KEY` is set, and otherwise skips them with one log line.
- **AC-16**: VMMS referrals and BMS expedite requests are seeded on VRMS's side with fixed ids from the proposal (AC-24): referrals spread over the year on linked trucks: several accepted into a ticket, a couple rejected, and enough waiting (at least five, across every garage, some received over 24 hours ago) that the Referrals inbox looks real, and a few expedite requests (granted, declined, one waiting). The waiting expedite goes on an open ticket when one exists; the decided ones go on the most recent tickets, falling back to recently closed ones when there are fewer open tickets than expedites. The **Value sourcing** table names every required field. `payloadHash` uses the integration's own `payloadHash()` (`src/modules/integrations/referrals/referral-intake.ts`) on the seeded body. Decided rows get one `deliveries` row already DELIVERED, so nothing is sent later, and waiting rows get none until someone decides. These rows are seeded whether or not VMMS and BMS hold the same ids: the ticket shows its source, and nothing calls VMMS or BMS for them. The bell then shows `referral.received` and `expedite.received`.

*Photos*

- **AC-17**: The seed ships with a library of about 30 to 40 photos in `welinc-backend-vrms/prisma/seeds/photos/`, each a free licence photo (CC0 or the Pexels licence) that looks like a phone shot in a working repair shop: no studio or product shots, no watermarks, no faces, no other company's logos, no readable plates. Each one is stored already processed: the file as `processImage` (`src/modules/attachments/image-pipeline.ts`) would store it, plus its WebP thumbnail, with metadata stripped. `photos/sources.json` names each file's source page, author and licence, and the original it came from (no separate `CREDITS.md`: every photo is CC0, so credit is optional, and the list already holds the proof). A small script in the repo rebuilds the processed pairs from the originals in that list.
- **AC-18**: Most closed tickets have one or two proof photos picked by the ticket's repair type, and some tickets also have a vehicle photo (Before). Each photo's `takenAt` falls after the work started, except one or two on purpose, so the "taken before work" check has something to show. The seed writes each pair with `BlobFileStore` at the keys `attachmentKeys(ticketId, attachmentId, ext, true)` builds (`src/modules/attachments/file-store.ts`), then writes the `attachments` row itself, with `sha256`, size, width and height of the stored bytes. It never calls `AttachmentsService.upload` (that needs a signed in user and an open ticket). The same story writes the same keys; blobs a changed story no longer uses are removed by the nightly sweep.

*welinc-auth*

- **AC-19**: The auth seed adds account deletion requests, temporary grants and custom roles, within the rules welinc-auth's code enforces (settled during the milestone 4 build, 2026-11-30). Counts are reasoned from about 129 staff (after AC-19a, see `rationale.md`), not spread evenly.
  - **Deletion requests**: only the person can ask (`deletion.service.ts`), so all are self made: two pending (a helper moving away, a customer support person leaving), two rejected by their system's admin with a note, one cancelled by the person. No approval, since an approval deletes someone on the roster and the next reseed would bring them back.
  - **Temporary grants**: a grant is always a suite admin's own role in one system, 1 to 8 hours, one live per system (`temporary-grants.service.ts`). So all six are the seed suite admin's (`suite.admin@`): four ended over the year (two expired, two ended early), each with a real reason, and two live at the run (VRMS Admin and BMS Admin, started 55 and 20 minutes before, 8 hours long) with their `user_roles` rows. The live ones run out about 7 hours after the reseed, so the demo reseed runs that morning. A real live grant on the same system wins and the seed skips its own.
  - **Custom roles**: only VRMS uses WeLinc permissions, so only VRMS can have custom roles (`custom-roles.service.ts` refuses the others). The seed makes two: Parts clerk (copied from Mechanic: sees every ticket, encodes costs and receipts, no repair work) and Garage supervisor (copied from Chief Mechanic, without unlock, fix library editing and removing anyone's files). VRMS allows one role per person, so their members are 5 new office people in people.json (`vrms.parts`, `vrms.parts2`, `vrms.parts3`, `vrms.supervisor`, `vrms.supervisor2`, ids 1301 to 1305), which makes the roster 134. The members joined a few days after their role was made, with `CREATED` and `ROLE_CHANGED` events by the VRMS admin.
- **AC-19a**: people.json (welinc-auth, which you own) gets the field roster of a real company this size. The counts are reasoned from ratios, not copied, and are "about": the exact list is picked while building, as long as the ratios hold.
  - **Drivers**: about 24 (from 12), about 0.7 per truck, since some trucks sit parked on slow days.
  - **Helpers**: about 42 (from 20): 1 per Light Duty crew, 2 per Medium or Heavy Duty crew, plus about 10% spare for absences.
  - **VRMS mechanics**: 15, the 5 named demo logins plus 10 of today's bulk mechanics (ids 4201 to 4210, names and emails unchanged). The other 50 bulk mechanics (4211 to 4260) are removed. That's about one mechanic per 2 to 3 trucks: denser than the US norm of about 12 trucks each, because the same people do VMMS maintenance and VRMS repairs, local shops lean on labour, and leave needs cover.
  - **VRMS chiefs**: one per garage, `vrms.chief`, `vrms.chief2` and `vrms.chief3` (their garages fixed in the seed: Sta. Rosa, Marikina, Pulilan). `vrms.chief4` and `vrms.chief5` are removed. The 3 multi accounts and the 4 state accounts stay (spec 0006 keeps them for tests) and get no crew work.

  New people are shaped like today's (next free ids in the same block, checked for collisions; Filipino name; `@welinc.com` email; contact; state active; the role). That's about 129 people in all (147 + about 34 − 52), then 134 with AC-19's 5 custom role people. The removed seed people leave every database on the next reseed: the auth seed keeps a list of their retired fixed ids and deletes them with a copy of the portal's delete steps (`deleteUser`: soft delete, a `DELETED` event, every live session ended; `retired.seed.ts`), so `directory_changes` tells the other systems; it never deletes by pattern. Locally, `--reset` does it anyway. VMMS's own office accounts (`vmms.chief` to `vmms.chief5`, `vmms.mech`) are VMMS's and stay; the proposal suggests trimming them. This changes spec 0006's fixed totals (60 bulk mechanics, ids 4201 to 4260), so spec 0006 gets a "changed by VRMS spec 0032" note in the same change.

  VRMS's copy is refreshed (AC-11). Every other group's copy is theirs to refresh when they choose, and VRMS builds on whatever they decide. BMS's exact count check (`seed-crew.mjs` throws unless 12 and 20) fails only once BMS refreshes its copy, so the ask to drop it goes with the refresh (AC-24). Until BMS refreshes, the new drivers and helpers have accounts with a BMS role and no BMS crew row. While building, check that no BMS screen breaks on such a person; if one does, hold the new crew back until BMS adopts it. Checked 2026-11-30: VMMS's seed names only the 5 demo mechanics, BMS reads no mechanics, and no auth or VRMS code expects 60 bulk mechanics or a fixed total.
- **AC-20**: The auth seed adds 12 months of sign in history and account and role events for the seed people, shaped by who they are: office staff sign in on most workdays from laptops, mechanics on shift days from phones, drivers and helpers from the BMS mobile app, bulk crew less often, a few people not signed in for over 30 days (so People shows its Inactive group). The locked account has the failed attempts that locked it: four wrong passwords 35 seconds apart (4 to 1 tries left), then `LOCKED_OUT` at its lock time; the state accounts are not seeded on staging, so this exists only locally. `last_signed_in_at` matches each person's newest sign in, seeded or real, set with raw SQL so `updated_at` stays put; a person with no sign in event keeps the value they had.
- **AC-21**: The auth seed adds 8 live sessions: 4 office laptops (the suite admin, `vrms.admin@`, `bms.ops@`, `vmms.ops@`), 2 mechanics' phones in the browser (`mech.juan@`, `mech.pedro@`), and 2 drivers on the BMS app (`bms-mobile`, the first two drivers in id order; mobile, so a 7 day idle length and no absolute expiry). Each has one refresh token per system it opened, and a session whose OAuth client is missing is skipped with a log line. The web sessions stay live for only about 10 to 25 minutes after the run, so a Sessions demo needs a fresh reseed; the app sessions stay live for days. All sessions: `lastActivityAt` within the last hours before the run, idle and absolute expiry in the future by the same rules the session service uses, no `ssoHandleHash`, and a refresh token whose hash comes from random bytes nobody holds, on an existing OAuth client. None can be used to sign in. They show as live in the portal until their idle expiry passes, then as ended, like any session.
- **AC-22**: Auth's seeded history can be replaced on every reseed without touching anything real. Seed rows have ids from a fixed seed id space (a UUID v5 from `welinc-auth-seed:<key>`) on every table that takes an explicit id (`account_events`, `role_events`, `permission_changes`, `account_deletion_requests`, `temporary_grants`, the live grants' `user_roles`, `sessions`, `refresh_tokens`). `system_roles` has no id column, so the seed's custom roles are keyed by their fixed codes (`C_PARTS_CLERK`, `C_GARAGE_SUPERVISOR`) and upserted, never deleted; the seed refuses a code whose `CREATED` role event isn't its own, or a name another live custom role holds. Keys that vary with the run (account events) use a per person counter with a fixed cap, so the reset enumerates the whole range. The reseed computes that id set from the keys, and in one transaction: switches off `account_events_append_only`, `role_events_append_only` and the `permission_changes` append only trigger (`DISABLE TRIGGER` by name, never `ALL`), deletes only rows with those ids, switches them back on, and writes the new rows. Rows of real people or real actions stay. The caps are 1,500 account events per person (the seed fails above it), 20 each for live sessions, deletion requests and grants, and 4 refresh tokens per session; changing a key format or lowering a cap needs a one time cleanup of the old seed rows, or they stay forever. The two seed custom roles are the seed's: a reseed sets their name, description and cells back to the story and undoes a delete (the real `permission_changes` rows of such an edit stay). On staging, a reseed also undoes a demo approval of a seeded pending deletion request (the person comes back active), gives `suite.admin@` VRMS and BMS Admin through the two live grants for about 8 hours, and skips its own pending request or live grant where a real one already exists. Locally, `--reset` keeps its current behaviour.
- **AC-23**: Custom roles, members and grants write the same rows the portal does, so the existing triggers write `directory_changes`; the seed never writes `directory_changes` itself. `role_events` and `permission_changes` are written by welinc-auth's own code, not by triggers, so the seed writes them itself in the service's shape (the role's `CREATED` event, one cell row per key at the copy with the note "Created from …", then one row per cell the later edit changed, with its note) and with seed ids (AC-22), and raises `permission_matrices.version` once per role whose cells changed (by 2 on a first run, by 0 on a rerun with nothing changed). The copy writes a cell row for every catalog key, the false ones included. The actor of each role's history and its `created_by_id` is the seed suite admin; the members join 3 days after their role is made, 2 days apart. The custom roles exist before the people step, so people.json can name them. A custom role's permissions are checked against the catalog tables, and the seed fails if a code is missing (so it needs `db:deploy` first, as AC-1's order does). VRMS's roster and permission syncs pick them up on their next run, through their normal cursor or their full read after a refused cursor.

*The proposal (layer 2)*

- **AC-24**: `docs/integration/demo-data.md` holds the proposal for VMMS and BMS, written for those groups: (a) a 36 truck fleet (Marikina 16, Sta. Rosa 12, Pulilan 8) with plate, make, model, VMMS class (`truckSizeCategory`: Light Duty, Medium Duty or Heavy Duty), BMS truck type (from BMS's truck rates catalog, its own column, so bookings land on a truck that fits), capacity, garage, start odometer, km per day and status, keeping today's 22 hand written plates, with the bigger trucks mostly at Sta. Rosa and the small ones mostly in Marikina; (b) the fixed ids, work order and job order numbers, and bodies of each referral and expedite in AC-16, so VMMS and BMS can seed the same rows; (c) BMS asks: bookings spread across trucks, drivers and helpers by size class and garage, about one job per working truck per working day (roughly 15 to 25 bookings a day over the 12 months, so the demand forecast has a real history), real looking customer names and Philippine addresses, a 12 month window that moves with today instead of a frozen start date, the crew of AC-19a, about 24 drivers and 42 helpers (when they refresh their people.json copy, drop the exact 12 and 20 check in `seed-crew.mjs` in the same change), driver licences matching AC-10 for all 24 (listed in the proposal's driver table), and making `npm run seed` in each service their supported seed (baseline plus demo), runnable as a Container Apps job, since the reseed calls only that; (d) VMMS asks: seed the 36 trucks in place of today's fixed list of 6 plates, with preventive maintenance on every truck across the year, keep VRMS integration rows on its reseed (its seed wipes them today, and its spec 0027 `verify.md` says it doesn't), keep the same truck ids (`seedId`), match the 12 month window, seed the AC-16 referrals, align its analytics mock rows, know that its mechanics list shrinks from 70 to 20 with AC-19a (its seed uses only the 5 named mechanics, so it still runs), and consider trimming its own chiefs to one per garage; (e) the run order of AC-1. It says plainly that every item is a suggestion, and that VRMS builds on whatever each group decides.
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
| welinc-auth | `account_deletion_requests`, `temporary_grants` (with the live grants' `user_roles`), VRMS custom `system_roles` with their permissions and members, `sessions` and `refresh_tokens` (unusable), `account_events`, `role_events`, `permission_changes`; `directory_changes` only through the existing triggers | users, role assignments, OAuth clients |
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
| VRMS seed | how many trucks are in the shop | AC-8's formula over the linked active truck count; `r` from the seeded generator |
| VRMS seed | which open status each in shop truck shows | the fixed order in AC-9 (IN_PROGRESS, ON_HOLD, FOR_VERIFICATION, ASSIGNED, OPEN) |
| VRMS seed | tickets per truck per year, seasonal, age and garage rates | constants in the repair simulation, tuned to AC-8 (8 to 11 a year) |
| VRMS seed | each garage's crew | AC-8b: the active VRMS mechanics split by workload share (Light 1, Medium 1.5, Heavy 2), demo logins at `HOME_GARAGE`, the rest in people.json id order |
| VRMS seed | each garage's chief | a fixed map in the seed: `vrms.chief` Sta. Rosa, `vrms.chief2` Marikina, `vrms.chief3` Pulilan |
| VRMS seed | which trucks are in the shop | AC-8: one per garage first (from 3), then `visitFactor` weights, ties by plate |
| VRMS seed | an open ticket's age and audit chain | the status table in AC-9 |
| VRMS seed | a truck's age | its odometer rank among the linked trucks |
| VRMS seed | the run's "now" | the clock at the start, clamped to the last shop close (AC-7) |
| VRMS seed | which ticket each expedite sits on | AC-16: the waiting one on an open ticket, the rest on the most recent tickets |
| Auth seed | the roster (drivers, helpers, mechanics, chiefs) | AC-19a: people.json in welinc-auth, copied to VRMS |
| Auth seed | which seed people to remove | a list of retired fixed ids in the auth seed (bulk 4211 to 4260, `vrms.chief4`, `vrms.chief5`) |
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
| Auth seed | seed row ids | UUID v5 of `welinc-auth-seed:<key>`; account events keyed by person and a counter up to a fixed cap |
| Auth seed | custom role codes | fixed in the seed (`C_PARTS_CLERK`, `C_GARAGE_SUPERVISOR`), since `system_roles` has no id |
| Auth seed | which people hold grants and make deletion requests, with their reasons, notes, dates and lengths | the seed suite admin for every grant; the fixed tables in `prisma/seeds/history.plan.ts` (requests: two helpers by id order, `bms.cs4@`, a bulk mechanic, a driver; rejections by `vrms.admin@` and `bms.admin@`) |
| Auth seed | which story | `SEED` env var, else `20261130` (`seedNumber` in `prisma/seeds/seed-ids.ts`), the same default as the VRMS seed |
| Auth seed | IP addresses and networks | three fixed office lines and four Philippine mobile data blocks in `history.plan.ts`; places from the offline DB-IP files when present |
| Auth seed | the custom roles' history actor | the seed suite admin (`suite.admin@`) |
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
- Happy path: a fresh local stack, `seed-demo.sh local --confirm`, then the VRMS dashboard shows the showcase's first tickets on VMMS's 6 trucks (AC-8c), a closed ticket shows proof photos, People shows "last signed in" for most people, verifies **AC-1**, **AC-5**, **AC-8**, **AC-18**, **AC-20**
- Full fleet: on 36 linked trucks, 14 tickets are open (the AC-8c showcase, one Open, the held garage move and one outside shop job), and the year holds about 290 to 400 tickets; crews are Marikina 5, Sta. Rosa 6, Pulilan 4, each mechanic only at their garage, and no chief sits on a crew, verifies **AC-8**, **AC-8b**, **AC-9**
- Roster: after the reseed, auth holds no bulk mechanic above 4210 and no `vrms.chief4` or `vrms.chief5`, VRMS's mechanics list shows 15 active mechanics, and VMMS's seed still runs, verifies **AC-19a**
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
2. VRMS states, crew and trails
   1. The in shop formula, each garage covered from 3, the fixed open status order with timelines built back from it, OPEN and ON_HOLD through M7 and M8, 8 to 11 tickets per truck a year, the km per day cap, "now" clamped to shop hours with explicit ordering, satisfies **AC-5a**, **AC-7**, **AC-8**, **AC-9**
   2. Garage crews by workload share, chiefs off crews, demo logins first on open tickets, satisfies **AC-8b**
   3. The people.json roster in welinc-auth (about 24 drivers and 42 helpers, 15 mechanics, 3 chiefs, the retired id removal; its own branch and PR, checking BMS screens first), the spec 0006 note, refresh VRMS's copy, then update `docs/integration/demo-data.md`: the class column wording, the new licences, the crew, roster, volume and 36 truck asks, satisfies **AC-19a**, **AC-11**, **AC-24**. Early in the milestone so BMS and VMMS get the asks soon.
   4. Settings, lookup and truck note trails, satisfies **AC-13**, **AC-14**
   5. AI diagnosis history and feedback, `ai-embed-all.ts` only with a key, satisfies **AC-15**
   6. Referrals and expedite requests with the proposal's fixed ids, their deliveries, satisfies **AC-16**
3. Photos
   1. Pick the 30 to 40 photos, process them into stored pairs with the rebuild script, record each source in `sources.json`, include the folder in the seed image, satisfies **AC-17**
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
- Until VMMS adopts the proposal, VRMS runs on 6 trucks: charts and lists are thin, and only 1 truck is in the shop. Below 34 trucks, some open statuses exist only when you create them live in the defense.
- Until BMS adopts the crew ask, the new drivers and helpers have accounts with a BMS role but no BMS crew row.
- Removing 52 seed people changes spec 0006's suite roster and shrinks VMMS's mechanics list from 70 to 20; long lists of mechanics no longer page.
- About 14 of 36 trucks in the shop (AC-8c, the outside shop job included) is above a real fleet's share; accepted so every demo login shows every state. About 22 trucks stay free to create tickets live.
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
- [ ] Tell BMS, with the proposal: `seed-crew.mjs` requires exactly 12 drivers and 20 helpers, so the day they refresh their people.json copy to the grown one, their crew seed fails unless they drop the check in the same change.
- [ ] Tell VMMS, with the proposal: the people.json roster drops 50 bulk mechanics and 2 VRMS chiefs, so their mechanics list goes from 70 to 20 (their seed still runs on the 5 named mechanics).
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
