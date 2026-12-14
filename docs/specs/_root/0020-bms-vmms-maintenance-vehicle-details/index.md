# 0020. BMS reads maintenance details from VMMS vehicles

**Status**: Approved implementation slice. VMMS remains the source of vehicle dimensions and active maintenance status details. BMS reads these values through its existing read-only VMMS fleet API integration. Flow B schedule-feed access uses its dedicated `maintenance.schedule.read` service scope. Implementation and runtime acceptance are tracked separately in [verify.md](verify.md).

**Scope**: VMMS vehicle detail data, the VMMS fleet API fields read by BMS, and the Flow B schedule-feed authorization scope.

Decision history: [rationale.md](rationale.md).

## Build contract

- VMMS stores the vehicle's physical dimensions as an optional text field, formatted as length × width × height with units. Existing `truckSizeCategory` remains a separate category field.
- `GET /vmms/fleet/vehicles` and `GET /vmms/fleet/vehicles/:id` return `dimensions`, `statusReason`, `statusSince`, `expectedBackAt`, and `statusRemarks` in addition to the existing vehicle fields. The response remains read-only and includes no costs, mechanic identities, checklist details, or customer/booking data.
- For an active VMMS maintenance work order, the status fields describe that work order: `statusReason` comes from its title (falling back to its work-order number), `statusSince` comes from its `startedAt`, and `statusRemarks` comes from `workOrderProgress.maintenanceRemarks`. `expectedBackAt` keeps its existing estimate behavior. Without an active maintenance work order, those maintenance-specific values are null.
- BMS prefers the VMMS `dimensions` and status fields when building its vehicle detail response. Existing BMS-side vehicle profile values remain fallback data when VMMS has no value.
- BMS keeps `fleet.read` for Flow A fleet reads. BMS requests `maintenance.schedule.read` only for Flow B's versioned maintenance-schedule feed. Both scopes are granted to client `bms` for audience `VMMS`; the Flow B endpoint requires the narrower schedule scope and client identity `bms`.
- Both fleet APIs continue to require service tokens for audience `VMMS`, reject user tokens, return `Cache-Control: no-store`, and expose only the fields required by dispatch.

## Acceptance criteria

1. Operations can save and edit VMMS vehicle dimensions, and both VMMS fleet read routes return the saved value.
2. For a vehicle with an active maintenance work order, both fleet read routes return its reason, start timestamp, expected-back estimate, and maintenance remarks from VMMS records.
3. Vehicles without an active maintenance work order return null maintenance-specific status details.
4. BMS vehicle detail responses display VMMS dimensions and status details, with BMS profile fallback only when the VMMS field is null.
5. BMS can receive a `fleet.read` service token for Flow A and a separate `maintenance.schedule.read` service token for Flow B. The Flow B route refuses a token that has only `fleet.read`.
6. No BMS write participates in VMMS vehicle or schedule operations.

## Related contracts

- [VMMS Flow B schedule feed](../../vmms/0045-bms-maintenance-hold-caller/index.md)
- [VMMS implementation slice](../../vmms/0058-bms-vmms-maintenance-vehicle-details/index.md)
- [Shared VMMS fleet API](../../../integration/fleet-api.md)
