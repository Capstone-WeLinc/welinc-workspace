# Verify: BMS gateway routes VRMS's service calls · spec 0028

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `/bms/integrations/vrms/vehicles/veh-1/schedule`, `/repair-updates` and `/expedite-answers` go to dispatch, public, without `/bms` (`routes.spec.ts`)
- [x] `/bms/integrations/vrms`, `/bms/integrations/vrms/` and `/bms/integrations/vrmsx/…` are refused (`routes.spec.ts`)
- [x] The VMMMS routing cases still pass (`routes.spec.ts`)

## Local stack

- [x] After restarting `welinc_bms_gateway`: `POST http://localhost:3020/bms/integrations/vrms/repair-updates` answers dispatch's 404 "Cannot POST /integrations/vrms/repair-updates" (it reaches dispatch; no endpoint there yet)
- [x] `POST http://localhost:3020/bms/integrations/vrmsx/repair-updates` still answers the gateway's 404 "No BMS API owner for this route"
- [x] Through the suite gateway too: `POST http://localhost:3000/bms/integrations/vrms/repair-updates` reaches dispatch (same 404 from dispatch)
- [ ] Once dispatch has routes 9, 10 and 12: a call from VRMS with its service token goes through, and one without a token answers 401

## Commands

- [x] `npx jest src/routes.spec.ts` in `bms-gateway`: 7 tests pass
- [x] `npx tsc --noEmit` and `npx eslint` on the two changed files: no errors
- [x] Before pushing: the backend CI sequence (`npm run typecheck`, `lint:ci`, `build`, `test`) passes for every service
