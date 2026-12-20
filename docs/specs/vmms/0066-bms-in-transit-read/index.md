# 0066. Display BMS In Transit vehicles in VMMS

**Status**: VMMS source implementation complete; Auth database seed and joint runtime acceptance pending. The Auth client grant is merged in PR #123. This VMMS slice implements [suite spec 0026](../../_root/0026-bms-vmms-in-transit-read/index.md); source and runtime evidence are tracked in [verify.md](verify.md).

## Build contract

- BMS owns trip state and exposes `GET /bms/integrations/vmms/fleet/in-transit` through the gateway.
- VMMS reads with a service token for client `vmms`, audience `BMS`, scope `fleet.in-transit.read`.
- VMMS polls BMS no faster than every 30 seconds, matches items by `vmmsVehicleId`, and exposes only a transient read model to the vehicle page.
- The Vehicles page shows the existing In Transit badge and filter. Under Repair and Under Maintenance take display precedence.
- A failed, malformed, or timed-out BMS response clears the read model; an earlier successful response is never retained as a fallback.
- In Transit is display only. VMMS does not persist the value, change vehicle status or `availabilityVersion`, update maintenance or work orders, or write back to BMS.

## Acceptance criteria

1. An open BMS trip appears on the VMMS Vehicles page within 60 seconds and matches only the vehicle with the same ID.
2. The In Transit filter and badge use the BMS read model while repair and maintenance statuses remain visible and filterable with precedence.
3. The BMS route is not polled more frequently than once per 30 seconds per VMMS backend instance.
4. An error or invalid response removes all In Transit labels and filter matches until a later successful poll.
5. Completing or cancelling the BMS booking removes the label after the next successful poll.
6. No BMS-derived trip state is stored or sent back to BMS, and VMMS maintenance/work-order state is unchanged.

See [rationale](rationale.md) for the decision and [verification](verify.md) for evidence and remaining integration gates.
