# Verify: realistic demo data · spec 0032 · updated 2026-11-30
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
