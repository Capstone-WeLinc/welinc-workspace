# BMS crew seed: follow the grown people.json (24 drivers, 42 helpers)

Status: merged. Backend: `BMS/grown-crew-manifest` into `development` (welinc-backend-bms PR #84). Spec: `docs/bms-grown-crew-manifest` into `main` (welinc-workspace PR #178).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches only `welinc-backend-bms`: the three `prisma/seeds/people.json` copies (booking, completion, dispatch), `bms-dispatch-service/scripts/seed-crew.mjs`, `bms-dispatch-service/README.md`, `scripts/check-live.mjs` and `test/demo-seed.integration.cjs`. No migration, no service code, no web or mobile change. This covers asks C4 (the grown crew) and C7 (driver licences matching VRMS) in [demo-data.md](../../../integration/demo-data.md#c-asks-for-bms).

## Problem

The suite manifest (`welinc-auth/prisma/seeds/people.json`) grew for the demo baseline: 24 drivers and 42 helpers instead of 12 and 20. It also has fewer bulk mechanics (10 instead of 60) and 3 more office accounts. The BMS copies were still the old version.

`seed-crew.mjs` threw unless the manifest held exactly 12 drivers and 20 helpers, so refreshing the copy without changing the script would break the crew seed (`npm run seed` in dispatch). The live check and the seed integration test also expected exactly 12 and 20.

## What it does

- **Refreshed copies.** The three BMS copies of `people.json` are now byte for byte the auth file (the same file VRMS already uses).
- **No fixed crew size in the seed.** `seed-crew.mjs` links every driver and helper in the manifest. It only fails when the manifest has no driver or no helper at all. The success message prints the real counts.
- **Checks follow the manifest.** `check-live.mjs` and `demo-seed.integration.cjs` count the drivers and helpers in `people.json` and expect that number, instead of 12 and 20.
- **README.** The dispatch README no longer says "12 drivers and 20 helpers".
- **Licences match VRMS.** Each driver's licence is an LTO style number (for example `H64-46-086388`) worked out from the person's fixed id with the same formula VRMS uses (VRMS spec 0032, AC-10). BMS and VRMS show the same licence for the same driver, on every reseed, without calling each other. The 24 numbers are listed in [demo-data.md](../../../integration/demo-data.md#c-asks-for-bms).
  - A new driver row gets that licence.
  - An existing row gets it only when its licence is empty or an old `DEMO-<n>` placeholder. A licence someone typed in Team Management is never overwritten.

## Removed

- The exact 12 / 20 check in `seed-crew.mjs`, and the hard coded 12 / 20 in the live check and the integration test.
- The `DEMO-<n>` placeholder licences.

## Local data fix (not in the code)

Our local dispatch database had 12 drivers with licences like `N01-15-102341`. No BMS code makes these, so the seed treats them as typed in and keeps them. We replaced them once, by hand, with the VRMS numbers. If your database has them too and you want them to match, set them to empty and run `npm run seed` in dispatch.

## Not in this change

- **Bookings and trips (asks C1 to C3, C5, C6, C8, C9).** Not touched here.

## Testing

- `npm run seed:crew` in the dispatch container: "Crew seed complete (24 drivers, 42 helpers)". Run twice, same result, nothing duplicated.
- Dispatch database: 24 active drivers and 42 active helpers.
- All 24 licences match the table in demo-data.md. A typed-in licence survives a reseed; a `DEMO-1` placeholder is replaced.
- After the auth seed (`npm run seed` in welinc-auth), `npm run test:live` passes, including "dispatch returns the 24 drivers and 42 helpers".
- By hand: Team Management shows the grown crew with the VRMS licences, and a new driver can sign in.
- Backend CI: `lint:ci`, `typecheck`, `build` and `test` pass.

## Deploy notes

- No new settings. Run the auth seed first: until welinc-auth is reseeded, the 12 new drivers and 22 new helpers have no account, and BMS doesn't list them. Then run `npm run seed` in dispatch (or its seed job on staging) after the auth seed, as in the run order of [demo-data.md](../../../integration/demo-data.md#the-run-order). Without a reseed, `linkedCrew()` still creates the missing rows the first time an admin opens Team Management.
