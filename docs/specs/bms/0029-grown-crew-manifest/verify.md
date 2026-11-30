# Verify: BMS crew seed follows the grown people.json · spec 0029

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] The three BMS `people.json` copies match `welinc-auth/prisma/seeds/people.json` (24 drivers, 42 helpers)
- [x] `seed-crew.mjs`, `check-live.mjs` and `demo-seed.integration.cjs` pass `node --check`
- [ ] `npm run test:seed:integration` (needs a test Postgres; not run)

## Database

- [x] `npm run seed:crew` in `welinc_bms_dispatch`: "Crew seed complete (24 drivers, 42 helpers); existing profiles preserved."
- [x] Run again: same message, no duplicate rows
- [x] Dispatch database: 24 active drivers, 42 active helpers
- [x] All 24 driver licences match the table in demo-data.md (after the one-off local fix of the 12 `N01-…` rows)
- [x] A licence set to `HAND-TYPED` is kept after `npm run seed:crew`
- [x] A licence set to `DEMO-1` is replaced with the VRMS number (`H64-46-086388` for Ramon Dela Cruz)

## Web / manual

- [x] Team Management lists 24 drivers and 42 helpers, with the VRMS licence numbers (checked by hand, after the auth seed)
- [x] A new driver (for example `driver.domingo@welinc.com`) can sign in (checked by hand)
- [x] A licence edited in Team Management is kept after `npm run seed:crew` (checked by hand)

## Commands

- [x] Backend CI (`npm run lint:ci`, `typecheck`, `build`, `test`) passes on the pushed branch
- [x] `npm run test:live` passes end to end, including "ok dispatch returns the 24 drivers and 42 helpers". It needed two local fixes first, neither part of this change:
  - the auth seed (`npm run db:deploy`, `seed`, `seed:clients` in welinc-auth), so the new crew have accounts;
  - our local analytics database was missing 16 `bookings` columns (including `discrepancy_note`), because `analytics_read_model` had been marked applied without running. We added the columns by hand; nothing was dropped.
