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

- [ ] Team Management lists 24 drivers and 42 helpers, with the VRMS licence numbers
- [ ] A new driver (for example `driver.domingo@welinc.com`) can sign in on mobile

## Commands

- [x] Backend CI (`npm run lint:ci`, `typecheck`, `build`, `test`) passes (before the licence change; `eslint` on `seed-crew.mjs` passes after it)
- [ ] `npm run test:live`: stopped at `/bms/data/booking` (500, analytics database is missing `bookings.discrepancy_note`; local drift, not part of this change), before reaching the crew check
