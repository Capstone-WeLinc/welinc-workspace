# 0026. VMMS reads the trucks BMS has In Transit

**Date**: 2026-12-20  
**Status**: Source implementation complete; Auth database seeding and joint runtime acceptance pending. The Auth grant merged in PR #123.
**Owners**: BMS owns the In Transit state and serves the list; VMMS reads it and shows a label; Auth holds the grant

## Purpose

BMS knows a truck is on a trip when its driver starts the trip in the mobile app. VMMS already has an "In transit" label and filter on its vehicle screens but nothing feeds it. This adds one read-only BMS route that VMMS calls, and the service scope that lets it.

## Ownership and contract boundary

- BMS decides In Transit (a started trip, not yet Completed or Cancelled, within 24 hours). VMMS never sets it and takes no action on it.
- VMMS stays the source of Available, Under Repair and Under Maintenance. In Transit is display only: not a stored truck status, no `availabilityVersion` change, no maintenance or work-order effect, nothing sent back to BMS.
- No shared database access and no status event.

## The contract

```http
GET /bms/integrations/vmms/fleet/in-transit
Authorization: Bearer <service token, client vmms, audience BMS, scope fleet.in-transit.read>
```

```ts
{ items: Array<{ vmmsVehicleId: string; bookingNo: string | null; startedAt: string }>; generatedAt: string }
```

BMS answers 401 without a token, and 403 for a person's token, a token from another client, or one without the scope. The BMS side is built (BMS spec 0050, AC-22). Full detail and the VMMS checklist are in [bms-vmms-integration.md](../../../integration/bms-vmms-integration.md#in-transit-bms-provides-it-vmmms-only-shows-it).

## Auth change (this spec)

- **AC-1:** the `vmms` client's service scopes for audience `BMS` gain `fleet.in-transit.read`, next to `fleet.availability.write` and `fleet.change.write`. No other client, audience or scope changes. BMS's own grants are untouched.
- **AC-2:** the client seed test expects the new scope, and nothing else in the seed changes.
- **AC-3:** after the seed runs, a `vmms` service token for audience BMS carries the scope. Staging and runtime verification are open.

## Not in scope

VMMS's source consumer is tracked in [VMMS spec 0066](../../vmms/0066-bms-in-transit-read/index.md). The BMS route is built; database seeding and joint runtime acceptance remain pending. No additional BMS change is part of this Auth grant.
