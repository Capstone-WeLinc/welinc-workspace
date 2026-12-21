# Fleet API (VMMMS serves, BMS reads)

VMMMS owns the trucks and garages. BMS reads them from VMMMS through three read only routes instead of the old Capstone 1 database (`welinc_db`).

## Who calls it

Only BMS dispatch, as client `bms` with a service token. No person ever calls these routes, and they answer no person data.

1. BMS dispatch asks welinc-auth for a token: `POST /auth/token` with `grant_type=client_credentials`, `audience=VMMS`, `scope=fleet.read` and its client assertion. The answer is a token with `aud: VMMMS`, `token_use: service` and `scope: fleet.read`.
2. It calls VMMMS on the internal network (`VMMS_INTERNAL_URL`, `http://vmms-backend:3010` locally), not through the public gateway.

The copied `src/auth/verify/service-token-client.ts` does step 1 for you: it keeps the token until 60 s before its `exp` and shares one request between callers. Ask it for audience `VMMS` and scope `fleet.read`.

## Routes

| Route | Method | Answer |
|---|---|---|
| `/vmms/fleet/vehicles` | GET | `{ vehicles: FleetVehicle[] }`: every vehicle with `isActive` true and `deletedAt` null, ordered by `plateNumber`. `?garageId=<uuid>` keeps one garage's |
| `/vmms/fleet/vehicles/:id` | GET | one `FleetVehicle`; a soft deleted or unknown id answers 404 `VEHICLE_NOT_FOUND` |
| `/vmms/fleet/garages` | GET | `{ garages: { id, name }[] }`: active and not deleted, ordered by `name` |

```ts
type FleetVehicle = {
  id: string;            // uuid, VMMMS vehicles.id
  plateNumber: string;
  make: string | null;
  model: string;
  year: number | null;
  truckSizeCategory: string | null;
  dimensions: string | null; // VMMMS vehicle dimensions, length x width x height with units
  capacity: number;
  odometer: number;
  status: 'AVAILABLE' | 'UNDER_REPAIR' | 'UNDER_MAINTENANCE'; // VMMMS VehicleStatus
  statusReason: string | null; // active VMMMS maintenance work-order title/number
  statusSince: string | null;  // ISO 8601 work-order startedAt
  expectedBackAt: string | null;
  statusRemarks: string | null; // active work-order maintenanceRemarks
  garageId: string | null;
  updatedAt: string;     // ISO 8601
};
```

`dimensions` is stored on the VMMMS vehicle record. For an active maintenance work order, `statusReason` is its title (falling back to its work-order number), `statusSince` is its `startedAt`, `expectedBackAt` uses the existing estimate rule, and `statusRemarks` is its `workOrderProgress.maintenanceRemarks`. Those status fields are null without an active maintenance work order. `engineType` is not served. Every answer carries `Cache-Control: no-store`: the caller owns its cache.

## Auth answers

| Request | Answer |
|---|---|
| No token, or a bad one | 401 |
| An expired token | 401 `TOKEN_EXPIRED`: get a new token and retry once |
| A person's token (any system) | 403 `WRONG_TOKEN_USE` |
| A service token without `fleet.read` | 403 `FORBIDDEN` |
| A service token with `aud` other than `VMMS` | 401 `WRONG_AUDIENCE` |

**VMMMS side:** put `@ServiceRoute('fleet.read')` from the copied `src/auth/verify/guards.ts` on the controller. It refuses a person's token (`WRONG_TOKEN_USE`) and a missing scope (`FORBIDDEN`), and your user guard skips routes marked with it. The checker can't make a service token without the scope (that needs a client key), so prove the 403 `FORBIDDEN` with a VMMMS unit test using `src/auth/verify/testing/test-auth.ts`.

## BMS rules

| Rule | Why |
|---|---|
| The vehicle list is cached 30 s and shows every active vehicle with its VMMMS status | Dispatchers see what VMMMS sees, a few seconds late at most |
| At assignment, read the one vehicle fresh (`GET /vmms/fleet/vehicles/:id`, never the cache) and refuse anything but `AVAILABLE` with 409 `VEHICLE_UNAVAILABLE`; use the recorded A3 lifecycle reason for a known deactivation/deletion, or a generic safe reason if the VMMMS 404 is ambiguous | A truck VMMMS just sent for maintenance is never dispatched |
| VMMMS doesn't answer in 3 s, or answers 5xx: the list shows the last copy with "VMMMS offline, last updated …", and the assignment answers 503 `FLEET_UNAVAILABLE` | Showing an old copy is fine, acting on one isn't: nothing is assigned on a stale status |
| A 401 `TOKEN_EXPIRED`: one new token, one retry | Clock drift between containers |
| A vehicle VMMMS answers 404 shows as "Unavailable vehicle" and takes no new assignment | Old assignments keep their history; VMMMS's 404 does not distinguish deactivated, deleted, and unknown IDs |
| BMS reconciles the uncached A1 active fleet on startup, every 30 seconds, and daily at 02:00 Asia/Manila; it records changed statuses and missing assigned vehicles | Missed A2 events are corrected without a VMMMS code change |
| Two assignments racing for one truck keep dispatch's existing guard | Unchanged |

Dispatch-only fields (required helpers, truck type and the usual driver) live in BMS's own `vehicle_dispatch_profiles`, keyed by the VMMMS `vehicle_id` with no foreign key. VMMMS owns physical dimensions and active-maintenance reason, since and remarks. A vehicle with no profile row has `required_helpers` 0 and the rest null.

## Proving it

`node scripts/check-system.mjs bms --fleet` (or `vmms --fleet`) checks that every fleet route answers 401 with no token and 403 `WRONG_TOKEN_USE` with a user token, and that `GET /bms/config/vehicles` as `bms.ops@` lists the same plate numbers as `GET /vmms/vehicles` as `vmms.ops@`. That last check proves `fleet.read` end to end without the checker ever holding a client key.
