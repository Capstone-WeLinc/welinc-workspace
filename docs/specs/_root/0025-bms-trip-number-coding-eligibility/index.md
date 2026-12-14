# 0025. VMMS trip-specific number-coding eligibility for BMS

**Date**: 2026-12-15  
**Status**: Proposed  
**Owners**: VMMS owns vehicle restrictions and eligibility policy; BMS owns trip assignment and enforcement

## Purpose

Prevent a BMS trip from being assigned or started when its selected truck's plate is restricted at the planned date/time. VMMS owns vehicle data and availability rules, so VMMS evaluates the number-coding restriction. BMS supplies the selected trip context and blocks the operation based on VMMS's response.

Number-coding eligibility is currently needed only by BMS. Consumer count does not change domain ownership: vehicle restrictions and their policy remain VMMS-owned. The result is trip-specific, not a persistent fleet status.

## Ownership and contract boundary

- VMMS owns vehicle identity, plate, number-coding rules, policy version, and the official suspension calendar. It is the source of the trip-specific number-coding decision.
- BMS owns booking date/time, route, assignment, and trip start. It sends the minimum trip context needed for VMMS to evaluate eligibility and enforces the returned decision.
- Flow A remains the source for master vehicle availability and existing repair/maintenance statuses. Number coding must not replace or mutate those statuses.
- A restricted result means **Unavailable for this trip — Number Coding** in BMS. It is not a persistent VMMS or BMS fleet status.
- This adds one authenticated read-only VMMS endpoint and a dedicated service scope. It does not add shared database access, write-back, or a status event.
- Do not change VRMS referrals, VMMS maintenance schedules, work orders, maintenance blocks, repair state, or maintenance availability.

## Proposed API contract

```http
POST /vmms/fleet/vehicles/{vehicleId}/trip-eligibility
Authorization: Bearer <service token: aud=VMMS, client_id=bms>
Scope: fleet.trip-eligibility.read
Content-Type: application/json
```

Request:

```json
{
  "serviceDate": "2026-12-16",
  "dispatchTime": "08:30",
  "estimatedDrivingMinutes": 75,
  "routeIncludesMakati": false
}
```

`serviceDate` is an Asia/Manila calendar date. `dispatchTime` is 24-hour local time in Asia/Manila. `estimatedDrivingMinutes` is the BMS route service's estimated driving duration for this booking; `routeIncludesMakati` is the boolean route fact needed for the Makati rule. BMS sends no customer information or street addresses. VMMS derives the plate and coding day from its own vehicle record. BMS must not request/accept an eligible result if it cannot establish a valid route duration.

Eligible response:

```json
{
  "vehicleId": "<vmms-vehicle-uuid>",
  "eligible": true,
  "reasonCode": null,
  "restrictedWindow": null,
  "policyVersion": "number-coding-v1",
  "evaluatedAt": "2026-12-15T04:30:00.000Z"
}
```

Restricted response:

```json
{
  "vehicleId": "<vmms-vehicle-uuid>",
  "eligible": false,
  "reasonCode": "NUMBER_CODING",
  "restrictedWindow": { "start": "07:00", "end": "10:00", "timeZone": "Asia/Manila" },
  "policyVersion": "number-coding-v1",
  "evaluatedAt": "2026-12-15T04:30:00.000Z"
}
```

The response describes eligibility for the supplied trip only. VMMS compares the complete estimated driving interval against the restriction windows. Invalid input returns 400; an unknown/inactive vehicle returns the existing VMMS not-found/unassignable response; a policy or route-duration evaluation failure returns a non-success response. BMS must fail closed for assignment and trip start when it cannot verify eligibility. Exact status codes and response DTO are subject to VMMS/BMS owner review before implementation.

## Number-coding policy

The requested product scope is all BMS trips, including trips outside Metro Manila. The plate-ending schedule and restriction windows are based on the [MyLTOTracker coding-hours guide](https://myltotracker.ph/coding-hours/), as a reference only:

| Weekday | Plate endings | Standard restricted windows |
|---|---|---|
| Monday | 1, 2 | 7:00–10:00 AM and 5:00–8:00 PM |
| Tuesday | 3, 4 | 7:00–10:00 AM and 5:00–8:00 PM |
| Wednesday | 5, 6 | 7:00–10:00 AM and 5:00–8:00 PM |
| Thursday | 7, 8 | 7:00–10:00 AM and 5:00–8:00 PM |
| Friday | 9, 0 | 7:00–10:00 AM and 5:00–8:00 PM |
| Saturday/Sunday | None | No weekday restriction |

When `routeIncludesMakati` is true, use the continuous 7:00 AM–7:00 PM restriction. Evaluate date and time in Asia/Manila. Weekend, public-holiday, and official suspension exceptions must be confirmed against an authoritative government notice. VMMS owns the reviewed calendar and policy version; MyLTOTracker is not an authoritative live feed. Approve current windows and exception handling with the relevant authority before production use.

The restriction applies when any part of the estimated driving interval overlaps a coding window. BMS supplies its estimated duration from the existing route service; no addresses or route geometry are shared. If route duration cannot be established, BMS must block assignment/start and ask Operations to correct or resolve the route data.

## Selected-trip behavior

1. Operations opens one booking to assign or edit its team. That booking, date, dispatch time, estimated driving duration, route's Makati flag, and candidate truck define the selected-trip context.
2. BMS reads current vehicle status and identity through Flow A. A Flow A unavailable result keeps its existing status and repair/maintenance reason; BMS does not relabel it as number coding.
3. For a vehicle Flow A reports available, BMS requests VMMS trip eligibility for that vehicle and selected-trip context. VMMS evaluates its own vehicle plate, policy, and suspension calendar.
4. If VMMS returns a coding restriction, BMS shows `Unavailable for this trip — Number Coding`, the returned restricted window, and a next action. The vehicle remains available for other trips that do not conflict.
5. BMS repeats the eligibility request on the server when saving or updating the assignment and before trip start. The UI preview is not an enforcement boundary.
6. If VMMS cannot verify eligibility, BMS blocks assignment/trip start and asks the user to retry. It must not assume the truck is eligible.
7. Number-coding evaluation does not change a booking date, create/cancel a trip, or write any state to VMMS.

## Acceptance criteria

- VMMS owns and evaluates number-coding policy using its vehicle plate and maintained policy/exception data.
- BMS sends only a VMMS vehicle ID and the minimum selected-trip context (date, time, estimated driving minutes, and Makati route flag); no customer names or addresses are sent for this check.
- BMS uses the VMMS result to block assignment and trip start for a conflict or unverifiable result.
- Existing Flow A status and reasons remain intact; number coding is not a persisted fleet status.
- A vehicle may be eligible for one selected trip and restricted for another on the same date.
- No number-coding outcome changes repair/maintenance state, schedules, work orders, or vehicle records.
- Both owners approve the API scope, request/response shape, policy, exception-calendar process, and runtime acceptance cases before activation.

## Out of scope

- Changing Flow A master vehicle-status values or maintenance/repair behavior.
- Sending BMS trip or number-coding decisions back to VMMS as events or commands.
- Sharing BMS database records or customer/address data with VMMS.
- Automatically fetching holiday or suspension notices from a third-party source.
- Route geocoding and route-duration estimation by VMMS. BMS supplies the estimated driving minutes from its existing route service; VMMS evaluates that interval against its restriction policy.
