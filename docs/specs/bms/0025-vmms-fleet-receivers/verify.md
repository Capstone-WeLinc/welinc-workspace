# Verify: BMS receives VMMMS's truck status and fleet change messages · spec 0025

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] A service token from `vmms` with the right scope gets in on both routes; one from `vrms` with the same scope gets 403 `FORBIDDEN`; a `vmms` token without the scope gets 403 `FORBIDDEN`; a person's token gets 403 `WRONG_TOKEN_USE` (`vmms-events.spec.ts`, real guards and signed tokens)
- [x] Every route under `integrations/vmms` carries `@ServiceRoute` with its scope (`vmms-events.spec.ts`)
- [x] `@ServiceRoute(scope, client)` lets the named client in and refuses another with 403 `FORBIDDEN` (`guards.spec.ts`)
- [x] Route A2 accepts VMMMS's body and refuses a bad id, version (0 or a fraction), vehicle id, empty plate, unknown status or bad time; route A3 accepts any change type and refuses a bad entity type, id or empty change type; an unknown field is refused (`vmms-events.spec.ts`)
- [x] A new message keeps a receipt and drops the cached lists; the same message again answers `duplicate: true` and changes nothing; the same id with another body, or on the other route, answers 409 `EVENT_ID_REUSED`; two copies at once answer `duplicate: true` (`vmms-events.spec.ts`)
- [x] Route A2's status write is one `INSERT … ON CONFLICT … WHERE event_version < EXCLUDED.event_version` statement (`vmms-events.spec.ts`)
- [x] The gateway sends `/bms/integrations/vmms/<route>` to dispatch without the person check, and `/bms/integrations/vmms`, `…/vmms/`, `…/vmmsx/…` and `…/vrms/…` answer 404 (`routes.spec.ts`)

## Database

- [x] `prisma migrate deploy` applies `20261129120000_vmms_fleet_receivers` on the local dispatch database (2026-11-29)
- [x] An older `eventVersion` after a newer one leaves `vmms_vehicle_statuses` on the newer status: version 5 Under Repair, then version 4 Available, stayed on version 5 (real database, 2026-11-29)

## Live, with VMMMS running (2026-11-29)

VMMMS had no messages waiting, so one of each was queued in VMMMS's local outbox for truck CAK 9043, and the test rows were removed afterwards.

- [x] **A3:** VMMMS's own sender delivered a `VEHICLE_UPDATED` with its real token through the suite and BMS gateways on the first try; BMS kept the receipt and VMMMS marked it sent
- [x] **A2, through the gateways with a real VMMMS token** (sent from inside VMMMS's container with VMMMS's own token code, because VMMMS's sender is broken, see below): new message 202 `duplicate: false`; the same again 202 `duplicate: true`; same id with another status 409 `EVENT_ID_REUSED`; an older version 202 and nothing changed; a bad status 400; no token 401
- [ ] **A2 from VMMMS's own sender:** blocked in VMMMS. Every run fails before sending, at `bms-availability.service.ts:149`: `$queryRaw` on `SELECT pg_advisory_xact_lock(...)` gets a `void` column, which Prisma can't read ("Failed to deserialize column of type 'void'"). VMMMS's fix: `$executeRaw` there. Retest once VMMMS fixes it
- [ ] Change a truck's status in VMMMS and see it in `vmms_vehicle_statuses` within a minute (after VMMMS's fix)
- [ ] Add a truck in VMMMS: it appears in BMS's list on the next load
- [ ] Stop BMS dispatch, change a truck's status, start it again: the message arrives (VMMMS retries)

## Commands

- [x] `npm run typecheck` (whole backend), after `prisma generate` in each service
- [x] `npm run lint:ci`
- [x] `npm run build`
- [x] `npm test`: every suite passes
- [x] Restart the local dispatch and gateway containers and see them start, with both new routes mapped. Docker Desktop's file sharing first failed (`EIO` on files that read fine on Windows); a Docker Desktop restart fixed it
