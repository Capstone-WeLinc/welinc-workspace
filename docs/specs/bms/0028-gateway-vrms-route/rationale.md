# 0028. BMS gateway routes VRMS's service calls: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

[repair-integration.md](../../../integration/repair-integration.md) lists the BMS work for repairs. The first item is routing `/bms/integrations/vrms/*` and `/bms/integrations/vmms/*` in the BMS gateway. The VMMMS prefix was already routed to dispatch by spec 0025, so only VRMS was missing.

## Decision 1: which service owns `/integrations/vrms/*`

### Option 1: booking

**Pros:** booking holds the notifications, and route 10 flags bookings as "Affected by repair".
**Cons:** routes 9, 10 and 12 are about a truck: its upcoming trips, its dispatch status (`VehicleDispatchProfile`) and the Job Orders it's on. All of that lives in dispatch.

### Option 2: split by route

**Pros:** each route goes to the service that holds most of its data.
**Cons:** more gateway rules to keep in sync, and the VRMS integration code ends up spread over two services.

### Option 3: dispatch, for the whole prefix (chosen)

**Pros:** matches the VMMMS prefix (spec 0025). One service checks VRMS's token for every call, and that service already owns the trucks, their status and the Job Orders.
**Cons:** when route 10 has to flag bookings, dispatch has to tell booking, as it already does for other changes.

## Decision 2: skip the gateway's check

VRMS calls with a service token, not a person's session. The gateway's check is for sessions, so it would refuse every VRMS call. Like the VMMMS prefix, the route is marked public at the gateway, and dispatch checks the service token, scope and client `vrms` itself. The rule needs at least one character after `vrms/`, so the bare prefix can't reach dispatch.

## Rationale

Dispatch owns the data all three VRMS routes touch, and doing it the same way as VMMMS keeps one rule for every service call into BMS.
