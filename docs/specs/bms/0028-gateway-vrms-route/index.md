# BMS gateway: route VRMS's service calls to dispatch

Status: pushed, not yet in a pull request. Backend branch: `BMS/gateway-vrms-route` in `welinc-backend-bms` (into `development`); workspace branch: `docs/bms-gateway-vrms-route` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches only `welinc-backend-bms/bms-gateway` (`src/routes.ts` and `src/routes.spec.ts`). No migration, no web or mobile change. This is the first item of the BMS checklist in [repair-integration.md](../../../integration/repair-integration.md#bms-checklist).

## Problem

VRMS calls three BMS routes for repairs (Flow 3, BMS Flow C):

| Route | Call |
|---|---|
| 9 | `GET /bms/integrations/vrms/vehicles/:vmmsVehicleId/schedule`, the truck's upcoming trips |
| 10 | `POST /bms/integrations/vrms/repair-updates` |
| 12 | `POST /bms/integrations/vrms/expedite-answers` |

The BMS gateway had no rule for `/bms/integrations/vrms/*`, so it answered 404 "No BMS API owner for this route" before any service could see the call.

## What it does

- The gateway sends everything under `/bms/integrations/vrms/<something>` to the **dispatch service**, with the `/bms` prefix removed, the same way it already sends `/bms/integrations/vmms/*` (spec 0025).
- The gateway's own check is for people (session cookies), so it's skipped for these routes. Dispatch must check the service token, its scope (`schedule.read` or `repair.update.write`) and that the client is `vrms` on every route under this prefix, like the VMMMS receivers do.
- `/bms/integrations/vrms` with nothing after it, and look-alikes such as `/bms/integrations/vrmsx/…`, are still refused by the gateway.
- `/bms/integrations/vmms/*` was already routed; it's unchanged.

## Not in this change

- The dispatch endpoints for routes 9, 10 and 12. Until they're built, these calls reach dispatch and get its 404 ("Cannot POST /integrations/vrms/…"). They are the next items on the BMS checklist.
- The suite gateway (`infra/gateway/`) already forwards all of `/bms/` to the BMS gateway, so nothing changes there.

## Testing

- `bms-gateway/src/routes.spec.ts`: the three VRMS routes go to dispatch, marked public, without `/bms`; the bare prefix, the prefix with a trailing slash and `vrmsx` are refused; the VMMMS cases still pass.

## Deploy notes

- No new settings. Restart or redeploy the BMS gateway. Deploy it before VRMS starts sending, and the dispatch endpoints with or after it.
