# 0083: Number coding check before assigning and starting a trip

**Status:** built and pushed, not yet in a pull request. Switched off by default. VMMMS has the endpoint since its PR #95, and the local checks in verify.md passed; the phone app and the deployed system are not checked. The Makati rule is still to be agreed.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms` (dispatch service), `welinc-web-bms` (assign window) and `docker-compose.bms.yml`. Implements BMS's side of the Flow A extension in [bms-vmms-integration.md](../../../integration/bms-vmms-integration.md) ([suite spec 0025](../../_root/0025-bms-trip-number-coding-eligibility/index.md), [vmms 0062](../../vmms/0062-trip-specific-number-coding-eligibility/index.md)).

## Problem

A truck can be assigned or driven on a trip while number coding bans it at that time.

## What it does

- BMS asks VMMMS `POST /vmms/fleet/vehicles/{id}/trip-eligibility` (token audience `VMMS`, scope `fleet.trip-eligibility.read`, through the gateway) with only the service date, dispatch time, driving minutes and `routeIncludesMakati`.
- Checked when assigning or updating a team, retrying a pending assignment, replacing a flagged truck, and starting a trip.
- A restricted trip is refused (409 `NUMBER_CODING`): "Unavailable for this trip — Number Coding (restricted …). Choose another truck or change the dispatch time."
- If eligibility cannot be confirmed (no answer, bad answer, no route time), it is refused (503 `ELIGIBILITY_UNVERIFIED`).
- The assign window shows a preview when the truck or dispatch time changes (`GET /scheduling/:id/trip-eligibility`): a red note beside the Vehicle title, with Confirm assignment (or Replace truck) disabled while restricted. The note is laid over the free space beside the title, so showing or hiding it moves nothing. The server checks again on save.
- Repair and maintenance refusals are checked first and keep their own reasons.
- Subcon trips have no VMMMS truck and are not checked.

## Switch

`BMS_VMMS_TRIP_ELIGIBILITY_ENABLED`, default `false`. While off, nothing is asked and nothing is blocked. Turn it on only when VMMMS has the endpoint deployed and the grant is applied; otherwise every Inhouse assignment and trip start is refused.

## Limits

- "Includes Makati" is read from the pickup and delivery addresses. A route that only passes through Makati is not detected.
- A trip start is checked against the planned dispatch time, not the moment the driver presses start.

## Testing

See [verify.md](verify.md).

## Unavailable filter on Vehicle Availability

- The Vehicles tab Status filter has "Unavailable": trucks number coding restricts at the current Manila time, as answered by VMMMS (one minute trip, no Makati route, answers kept for that minute). Their cards read Unavailable.
- Under "All Status" a coded truck that would read Available reads Unavailable, and the "Available" filter leaves it out. Assigned, Under Maintenance and Under Repair trucks keep those statuses there. Drivers and Helpers already had "Unavailable".
- With the switch off or a truck that cannot be checked, the "Unavailable" filter shows as not loaded. "All Status" and "Available" still load: switch off behaves as before, a failed check adds a notice that coding was not checked.

## Deploy notes

- Staging turns the switch on in `infra/env/staging.parameters.json`; it takes effect when the infrastructure deployment runs. The staging token path to VMMMS is not yet checked: if it fails, assigning and trip start are blocked until it is fixed or the switch is set back to off.

No migration. The variable also needs adding to the hosted dispatch app settings.
