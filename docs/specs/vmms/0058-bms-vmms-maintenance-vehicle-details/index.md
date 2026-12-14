# 0058. BMS vehicle details from VMMS

**Status**: Implementation in progress. This VMMS slice implements [suite spec 0020](../../_root/0020-bms-vmms-maintenance-vehicle-details/index.md); build and runtime evidence are tracked in [verify.md](verify.md).

## Build contract

- Admin and Operations can maintain optional physical dimensions on a VMMS vehicle, formatted length × width × height with units.
- VMMS fleet list and detail responses include dimensions and the active maintenance work order's title, start time, and maintenance remarks, plus the existing expected-back estimate.
- Maintenance-specific response values are null when the vehicle has no active maintenance work order.
- Flow B's schedule-feed controller requires the service scope `maintenance.schedule.read` from client `bms`. Flow A fleet routes keep `fleet.read`.
- All service routes continue to reject user tokens and return `Cache-Control: no-store`.

## Acceptance criteria

1. Dimensions persist on create/edit and appear in both VMMS fleet read routes.
2. Active maintenance reason, since, expected back, and remarks appear in both fleet read routes.
3. Non-maintenance and inactive work-order state does not leak stale maintenance details.
4. Flow B requires the dedicated schedule-read scope and exact `bms` client.
5. Fleet fields contain no costs, mechanic identities, checklist contents, or customer data.

See [rationale](rationale.md) for the decision and [suite verification](../../_root/0020-bms-vmms-maintenance-vehicle-details/verify.md) for the cross-system checks.
