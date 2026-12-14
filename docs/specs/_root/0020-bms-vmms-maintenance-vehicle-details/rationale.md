# Rationale: BMS reads maintenance details from VMMS vehicles

## Context

BMS's vehicle details panel already has fields for physical size and status reason, since, expected return, and remarks. VMMS's fleet responses currently omit physical dimensions and maintenance status details, leaving the corresponding BMS values blank. Flow B's BMS consumer already requests `maintenance.schedule.read`, while the VMMS route and shared Auth grant still use `fleet.read`.

## Decision

Keep VMMS as the source for vehicle master data and maintenance work-order details. Store physical dimensions on the VMMS vehicle. Project the active work order's title, start timestamp, and maintenance remarks into the read-only VMMS fleet response so BMS can display details without maintaining a second copy. Keep the current expected-return calculation.

Separate the Flow B schedule-feed permission from the general fleet permission. BMS continues using `fleet.read` for Flow A and receives `maintenance.schedule.read` for the schedule feed. The VMMS feed route checks the dedicated permission and exact BMS client identity.

## Alternatives considered

- Keep the details only in BMS's dispatch profile: rejected because BMS cannot reliably populate current VMMS maintenance information from its own source.
- Return schedule-feed fields to the BMS UI from an independent BMS poll: rejected because it duplicates source selection and status mapping. The existing VMMS vehicle read is the details source for that vehicle.
- Continue using `fleet.read` for Flow B: rejected because the BMS schedule-feed client already requests a schedule-specific scope and a narrower permission limits the feed route.
- Store a second maintenance reason or remarks value on the vehicle row: rejected because the current active work order already owns its title, start time, and work remarks.

## Security and privacy

The fleet response adds vehicle dimensions and active maintenance details only. It does not expose costs, mechanic identity, checklist contents, customer data, or BMS booking data. Both APIs remain read-only and service-token protected.
