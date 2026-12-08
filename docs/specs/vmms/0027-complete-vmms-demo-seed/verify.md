# Verify: Complete VMMS development seed

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

Steps derived from the acceptance criteria in [index.md](index.md). All
database checks below use the disposable local database
`welinc_vmms_verify_20261209b`; the normal development and staging databases
were not reset.

## Local database safety and reset

- [x] `scripts/verify-local-db.ps1` accepts only localhost and a database named
      `welinc_vmms_verify_*`. It points `dotenv/config` at an empty temporary
      file, so these commands do not load the repository `.env`.
- [x] `npm run migrate` equivalent: `.\scripts\verify-local-db.ps1 -Action
      migrate` applied all 84 migrations to a fresh disposable PostgreSQL
      database.
- [x] A full seed reset cleared all 44 public application tables in one Prisma
      transaction, retained `_prisma_migrations`, then rebuilt its fixtures.
- [x] Inserted a test-only manual vehicle and fuel-import draft, reseeded, and
      confirmed both stale records were removed. The result had 36 vehicles,
      zero import drafts, and 246 maintenance schedules.
- [x] Ran two consecutive full reseeds and compared stable per-table hashes for
      vehicles/statuses, work-order IDs/numbers/statuses, garages, providers,
      and fuel records; all five hashes matched.
- [x] Seeded garage IDs and sequence-only work-order numbers remain stable
      across complete local resets. All 246 work orders use `WO-######`.

## Seed data integrity

- [x] Local aggregate checks found zero trucks with multiple active work orders
      and zero vehicle/work-order status mismatches. Active includes
      `IN_PROGRESS`, `DONE`/awaiting review, and `OVERDUE` whose prior status is
      `IN_PROGRESS`.
- [x] Confirmed 36 vehicles, 3 garages, 6 providers, 246 work orders, zero
      fuel-import drafts, and zero manually seeded VRMS/BMS integration rows.
- [x] Scanned seeded user-visible vehicle, garage, provider, station,
      work-order, checklist, fuel, anomaly, and notification text; found zero
      “demo” or “synthetic” labels.
- [x] Seed regression tests cover status reconciliation and repair precedence,
      in-progress/awaiting-review/overdue blockers, and stable garage IDs.
- [x] Seed and database checks completed without foreign-key failures; all
      84 migrations apply from empty and two full resets match stable fixture
      hashes. A stale manual record/draft pair was removed by reset.
- [ ] Verify a manually uploaded receipt's blob object and attachment link are
      removed by the local reset. Receipt API tests cover upload behavior.
- [ ] Run the complete seeded Dashboard and maintenance-detail UI checks with
      local API/role fixtures; builds alone do not verify the rendered data.

## Commands and results

- [x] Backend production build passed after the seed changes.
- [x] Backend full suite passed after seed changes: 77 suites, 792 tests.
- [x] Seed-specific Node tests passed after changes: 3 tests.
- [x] Fresh local migration and repeated local seed checks passed.
