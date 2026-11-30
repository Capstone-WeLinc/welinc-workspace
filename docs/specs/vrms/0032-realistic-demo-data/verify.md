# Verify: realistic demo data · spec 0032 · updated 2026-11-30 (milestones 1 and 2)
_Steps derived from spec 0032 acceptance criteria (milestone 1). `/check verify` runs these; `/test` locks the durable ones._

Before you start: the shared, VRMS and VMMS stacks running locally, VMMS migrated (`docker exec welinc_vmms_backend npx prisma migrate deploy`). Until VMMS lets the `vrms` client read `/vmms/fleet/*` (first item of `docs/integration/demo-data.md`), the link steps answer 403; link the trucks by hand to test the VRMS seed.

## Commands
- [ ] `bash scripts/seed-demo.sh local` → prints the environment, the nine steps in order with what each wipes, and row counts for auth `users`, VMMS `vehicles` and `maintenance_schedules`, VRMS `vehicles`, `repair_tickets`, `attachments`, BMS `bookings`; every count is the same afterwards → AC-2
- [ ] `bash scripts/seed-demo.sh prod` and `... production` → "Refused", exit 1, nothing changed → AC-26
- [ ] `bash scripts/seed-demo.sh foo` and `... local --oops` → usage line, exit 1 → AC-1
- [ ] `bash scripts/seed-demo.sh local --confirm` with BMS stopped → steps 1 to 5 run in order, then "Stopped at step 6, BMS booking (exit N)", and no later step runs → AC-1
- [ ] `bash scripts/seed-demo.sh local --confirm` with every stack up and VMMS's fleet route fixed → "All 9 steps passed" → AC-1
- [ ] Save the linked trucks' `status`, `odometer`, `is_active`, `deleted_at`, `updated_at`, run `docker exec welinc_vrms_backend npm run seed`, compare → identical → AC-5a
- [ ] After a seed: `select count(*) from vehicles where vmms_vehicle_id is null` → 0 (trucks from before the link are gone); `vehicle_changes` rows with actor `VMMS` are still there → AC-5, AC-14
- [ ] Set every linked truck `is_active = false`, run the seed → "No linked trucks with a garage. Run VMMS's seed and `npm run fleet:link -- --confirm` first.", exit 1, and the ticket, driver, audit and notification counts are unchanged; set them back → AC-5
- [ ] Give one linked truck no garage, run the seed → one "Skipped <plate>: linked but has no garage" line, no tickets on that truck → AC-5
- [ ] Every ticket's `odometer` is below its truck's `odometer`, and rises ticket by ticket on each truck → AC-5a
- [ ] `min(created_at)` in Manila time is on or after the same Manila date one year back; `max(created_at)` is not after now; only `due_at` may be in the future → AC-6
- [ ] Run the seed twice on the same day with no `SEED`: the list of `repair_number, repair_status, odometer, driver` is identical, and the log says `SEED=20261130` → AC-7
- [ ] `SEED=7 npm run seed` → a different list of repair numbers → AC-7
- [ ] On VMMS's 6 trucks: exactly 1 ticket in OPEN, ASSIGNED, IN_PROGRESS, ON_HOLD or FOR_VERIFICATION, and it is IN_PROGRESS; on 36 trucks: 5, one in each of those statuses, each garage with at least one (milestone 2 changes the rule, AC-8 and AC-9 as updated 2026-11-30) → AC-8, AC-9
- [ ] Light Duty trucks show more Brakes, Suspension and Electrical issues; Medium and Heavy Duty more brakes, clutch, transmission and tyre issues; June to October more Brakes and lights → AC-8, AC-8a
- [ ] `select name, license_number from drivers` → the BMS Driver people of people.json (12 now, 24 after AC-19a), each licence like `A12-34-567890`, the same after another run → AC-10
- [ ] `npm --prefix welinc-auth run seed:check -- welinc-backend-vrms/prisma/seeds/people.json` → "Matches people.json" → AC-11
- [ ] The seed log shows "Reading the people directory from welinc-auth..." before "Notifications:"; with welinc-auth stopped the seed fails at that step → AC-12
- [ ] `docs/integration/demo-data.md` has the 36 trucks (Marikina 16, Sta. Rosa 12, Pulilan 8) with the 22 hand written plates, the referral and expedite ids and bodies, the BMS and VMMS asks, the run order, and says every item is a suggestion; `seed-accounts.md` links to it → AC-24

## Value sourcing
- [ ] Change a linked truck's `truck_size_category` to `Heavy Duty`, reseed → its history leans to clutch and tyres; set it empty → the small truck mix → value: repair mix and km per day from the size class
- [ ] Change a linked truck's VMMS odometer (then the fleet sync), reseed → its newest ticket's odometer stays below the new value → value: history start odometer
- [ ] Seed at 23:30 Manila and at 00:30 the next day → repair numbers carry the Manila date of each ticket, the window start moves by one day → value: today and the window in Manila time
- [ ] The VRMS dashboard on VMMS's 6 trucks fills (charts smaller, 1 truck in the shop) → AC-25

## Acceptance-criteria coverage
- AC-1: the usage, stop at step 6 and all nine steps passed steps · AC-2: the dry run step · AC-5: the legacy removal, refusal and skipped garage steps · AC-5a: the truck compare and odometer steps · AC-6: the window step · AC-7: the two runs and the `SEED=7` step · AC-8, AC-8a: the in shop and repair mix steps · AC-10: drivers · AC-11: `seed:check` · AC-12: directory sync · AC-14: the `vehicle_changes` part of the legacy step · AC-24: the proposal doc · AC-25: the dashboard step · AC-26: the prod refusal
- Not in milestone 1 (later milestones): AC-3, AC-3a, AC-4, AC-8b, AC-9, AC-13, AC-15 to AC-23 (AC-19a included); the AC-8 rule and the AC-24 class, crew and volume wording as updated 2026-11-30

## Milestone 2: states, crew and trails

Before you start: run the welinc-auth seed first (`docker exec welinc_auth_service npm run seed`), then the VRMS seed. For the 36 truck steps, add the proposal's other 30 trucks as linked trucks locally (any `vmms_vehicle_id`), reseed, and afterwards set their `vmms_vehicle_id` to null and reseed again: the seed's legacy cleanup removes them.

### Commands
- [ ] On VMMS's 6 trucks: exactly 1 open ticket, IN_PROGRESS, on the most worn truck (highest odometer, ties by plate) → AC-8, AC-9
- [ ] On 36 trucks: 5 open tickets, one each IN_PROGRESS, ON_HOLD, FOR_VERIFICATION, ASSIGNED, OPEN, at least one per garage, every open ticket at its truck's own garage; 290 to 400 tickets in the year, 7 to 11 per truck → AC-8, AC-9
- [ ] Open ticket ages in working hours before "now": IN_PROGRESS opened 1 to 3 working days ago; ON_HOLD opened 3 to 8 days ago with its M7 row 1 to 4 days ago and a hold note; FOR_VERIFICATION sent within the last working day; ASSIGNED opened within the last working day; OPEN within the last 4 shop hours with no assignment rows → AC-9
- [ ] `select count(*) from repair_tickets t join audit_logs a on a.repair_ticket_id = t.id where t.repair_status = 'CLOSED' and a.changes->0->>'after' = 'ON_HOLD'` → at least 1; at least one CANCELLED ticket; every history ticket has a MECHANIC_ASSIGNED row that moves OPEN to ASSIGNED → AC-9
- [ ] Every ticket's earlier tickets on the same truck closed before it opened (no two open tickets on one truck) → AC-9
- [ ] Run the seed outside shop hours (or check the log on a Sunday): no `created_at` or audit row after the last shop close → AC-7
- [ ] The seed log's Crews line: on 6 trucks Marikina 4, Pulilan 5, Sta. Rosa 6; on 36 trucks Marikina 5, Pulilan 4, Sta. Rosa 6 → AC-8b
- [ ] No mechanic has assignments at two garages; no chief (`vrms.chief*`, `multi.*`) has an assignment row; each garage's chief writes its MECHANIC_ASSIGNED, send back and CLOSED rows (`vrms.chief` Sta. Rosa, `vrms.chief2` Marikina, `vrms.chief3` Pulilan); closed tickets show that chief as `verified_by_name` → AC-8b
- [ ] Each open ticket with mechanics has a demo login (`mech.*`) of its garage on it → AC-8b
- [ ] welinc-auth seed log: "129 seed people applied, 52 who left the roster deleted" on the first run, no deleted count on the next; `select count(*) from users where deleted_at is null and id in (bulk 4211 to 4260, 1204, 1205)` → 0; each has one DELETED account event with reason "Left the seed roster (VRMS spec 0032)" → AC-19a
- [ ] After the VRMS seed: 15 active MECHANIC rows in `mechanics` with tickets (the 5 demo logins and 4201 to 4210), 24 drivers with LTO licences → AC-19a, AC-10
- [ ] `npm --prefix welinc-auth run seed:check -- welinc-backend-vrms/prisma/seeds/people.json` → "Matches people.json" → AC-11
- [ ] `select key, action, before, after, actor_name from setting_changes order by created_at` → 7 rows by named VRMS admins over the year; `app_settings` holds only `uploads.max_file_mb` 15, `tickets.odometer_jump_warn_km` 15000, `uploads.max_vehicle_photos` 7; `settings_state.version` moved → AC-13
- [ ] `lookup_value_changes` has the 3 seeded rows (ids `5eed0032-…-000000000501` to `503`); "Calamba Agri Traders Inc" is in the corporation list; a second reseed leaves exactly 3 seeded rows → AC-14
- [ ] `select field, note, repair_ticket_id is not null from vehicle_changes where actor_name <> 'VMMS'` → 2 `odometer` rows with a note, each linked to a closed ticket; Settings, Vehicles, History shows them as "Odometer" → AC-14
- [ ] `ai_diagnoses` only on tickets from the last 6 months, about one in five of them, each with `input`, `similar` (earlier issues with the same known fix), `result`, the `GEMINI_MODEL` name, a confidence, a latency; about two thirds with a feedback row → AC-15
- [ ] With `GEMINI_API_KEY` set, the log shows `ai:embed-all` and `issue_embeddings` equals the issue count; with it blank, "Embeddings skipped" and the seed still passes → AC-15
- [ ] `referrals` holds ids `…101` to `…105`: 101 to 103 OPENED_TICKET on a ticket with matching issues and no driver plus a REFERRAL_OPENED_TICKET row, 104 REJECTED with its audit row (no ticket), 105 WAITING; `deliveries` has one SENT row per decided referral and none for 105 → AC-16
- [ ] `expedite_requests` holds `…301` ACCEPTED (priority raised, due date moved, its TICKET_EDITED rows), `…302` DECLINED with the reason, `…303` WAITING on an open ticket; one SENT EXPEDITE_ANSWER per decided request; all received and decided in shop hours → AC-16
- [ ] Recompute `payload_hash` with `payloadHash()` over each referral's and expedite's body (as in `docs/integration/demo-data.md`) → equal → AC-16
- [ ] The bell seed log says 12 types; `referral.received` and `expedite.received` items exist → AC-16, spec 0031 AC-29
- [ ] Two runs on the same day: the list of `repair_number, repair_status, priority, odometer, driver, audit row count` is identical → AC-7

### Value sourcing
- [ ] Rename a garage in `HOME_GARAGE` to one with no linked trucks, reseed → one warning line, that login fills places like the others → value: each garage's crew
- [ ] Unlink NRE 471 (set its `vmms_vehicle_id` to null), reseed → referral 101 moves to the next unused linked truck, still with matching issues → value: referral truck
- [ ] Set `GEMINI_MODEL=some-model` for one seed run → every new `ai_diagnoses.model` is `some-model` → value: AI model name
- [ ] Open the app as `mech.juan@welinc.com`: his open ticket is in My work; as `vrms.chief@welinc.com`: the For verification list and the bell carry Sta. Rosa's tickets → AC-8b, AC-12

### Acceptance-criteria coverage (milestone 2)
- AC-7: the shop hours and two runs steps · AC-8, AC-9: the 6 and 36 truck, ages, holds and one open ticket steps · AC-8b: the crews, chiefs and demo login steps · AC-10, AC-11, AC-19a: the roster and `seed:check` steps · AC-13: settings · AC-14: lookups and truck notes · AC-15: AI history and embeddings · AC-16: referrals, expedites, hashes and the bell
- Not in milestones 1 and 2 (later milestones): AC-3, AC-3a, AC-4, AC-17, AC-18, AC-19 to AC-23

## Milestone 3: photos (added 2026-11-30)

### UI / manual
- [ ] As `vrms.chief@welinc.com`, open a recent closed ticket: the photo strip shows Before and After thumbnails, each opens full size, file names look like `IMG_20261126_150746.jpg`, the uploader is the ticket's mechanic → AC-18
- [ ] As a verifier, open one of the two closed tickets with an early After photo: that photo carries the "taken before work" flag; no other photo does → AC-18
- [ ] Look through every file in `welinc-backend-vrms/prisma/seeds/photos/`: shop or truck photos only, no faces, no watermark, no readable plate or phone number, no other company's name or livery → AC-17

### Commands
- [ ] `ls welinc-backend-vrms/prisma/seeds/photos/*.jpg | wc -l` → 32 (30 to 40), each with a `.webp` beside it; `sources.json` names every file's source page, author and CC0 1.0 (no `CREDITS.md`, your call on 2026-11-30) → AC-17
- [ ] `exiftool welinc-backend-vrms/prisma/seeds/photos/brakes-01.jpg` (or `sharp(...).metadata()`) → no EXIF, GPS or camera tags; longest edge at most 1280 → AC-17
- [ ] `npm run seed:photos -- vehicle-03` in welinc-backend-vrms rebuilds that pair from its original with its crop, and `git diff --stat` shows only that pair (or no change) → AC-17
- [ ] After `npm run seed`: per status, `select t.repair_status, count(distinct a.repair_ticket_id), sum((a.kind='PROOF')::int), sum((a.kind='VEHICLE_PHOTO')::int) from repair_tickets t left join attachments a on a.repair_ticket_id = t.id group by 1` → no photos on OPEN or CANCELLED; every ASSIGNED, IN_PROGRESS and ON_HOLD ticket has a Before photo; FOR_VERIFICATION has Before and After; most CLOSED tickets have After photos → AC-18
- [ ] `PROOF` with `taken_at < work_started_at - 5 min` → exactly 2; `VEHICLE_PHOTO` uploaded at or after `work_started_at` → 0; `PROOF` uploaded before `work_started_at` → 0; any `taken_at` or `created_at` after now → 0 → AC-18
- [ ] Every `taken_at` falls 07:30 to 17:00 Manila, Monday to Saturday; about 8% of photos have no `taken_at` → AC-18
- [ ] Each attachment's `storage_key` is `tickets/<ticket id>/<attachment id>/file.jpg` and its `thumbnail_key` `…/thumb.webp`; both blobs exist in Azurite with `image/jpeg` and `image/webp`; `size_bytes`, `width`, `height` and `sha256` equal those of the library file → AC-18
- [ ] `select count(*) from audit_logs where action = 'ATTACHMENT_ADDED'` equals the attachment count, each by the uploader with the MECHANIC role → AC-18
- [ ] Two runs on the same day: `md5(string_agg(storage_key || kind || sha256 || uploaded_by_name order by storage_key))` is the same, so the same blob keys are written again → AC-7, AC-18
- [ ] Run the seed with `STORAGE_CONNECTION_STRING` and `STORAGE_ACCOUNT_URL` blank → "Skipping seed photos" and the seed still passes → AC-18

### Value sourcing
- [ ] Change a ticket's first issue to Cooling and reseed with a different `SEED`: its After photos come from `cooling-*` or `engine-*` only → value: which photo fits which repair type
- [ ] An attachment's `uploaded_by_user_id` equals the `auth_user_id` of the ticket's first assigned mechanic → value: photo `uploadedBy`

### Acceptance-criteria coverage (milestone 3)
- AC-17: the library, metadata, rebuild and look through steps · AC-18: the per status, takenAt, keys, audit, skip and two runs steps · AC-7: the two runs step
- Not yet: AC-3, AC-3a, AC-4, AC-19 to AC-23 (milestones 4 and 5)
