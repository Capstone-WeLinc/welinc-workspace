# Verification: VMMS maintenance schedule feed for BMS

Implementation status and verification evidence are separate. VMMS source implementation is present; VMMS CI and runtime acceptance remain pending. BMS consumer source is present but feature-flagged off, so integrated runtime acceptance remains pending. The user reported a backend CI failure; it has not been rerun, and no passing result is claimed here.

## VMMS source implementation

- [x] Read-only paginated route is implemented in `src/modules/vmms/integrations/bms/bms-maintenance-schedule-feed.controller.ts` and its feed service. It requires `fleet.read`, checks service client `bms`, disables caching, and caps pages at 100.
- [x] Feed snapshots select only the work order, vehicle, planned service date, status, deletion state, update time, and per-schedule version. No mechanic, checklist, cost, booking, customer, or credential fields are returned.
- [x] Migration `20261211000200_vmms_bms_schedule_feed` adds a per-schedule version and increments it when vehicle, work order, schedule dates, status, or deletion state changes. Follow-up migration `20261211000400_fix_maintenance_schedule_feed_vehicle_column` corrects the trigger to use the schema's physical `vehicleId` column.
- [x] VMMS schedule create/update/complete/cancel paths do not call BMS preview, hold, confirm, release, or cancellation routes; the schedule-create UI has no BMS availability gate.

## VMMS verification still required

- [ ] Verify schedule create, edit, completion, and cancellation succeed with BMS unavailable.
- [ ] Verify feed ordering, page limit, active and inactive snapshots, and sensitive-field omission against a database with the migration applied.
- [ ] Verify case-insensitive plate matching resolves the VMMS vehicle UUID; an active schedule with no match or multiple matches returns `503 VMMS_SCHEDULE_VEHICLE_UNRESOLVED` and no partial page, while terminal snapshots remain readable with a null vehicle UUID.
- [ ] Verify feed version changes for vehicle, planned date, status, work order, and deletion; verify unchanged fields do not increment it.
- [ ] Verify repeated pagination converges when a schedule changes during a multi-page read.
- [ ] Verify authorization rejects user tokens, other service clients, wrong audiences, and missing `fleet.read`; confirm the existing BMS-to-VMMS grant works in the target environment.
- [ ] Rerun backend CI and record its actual result. The prior backend CI failure was reported by the user and is unresolved in this checklist.

## BMS-owned consumer and joint acceptance

- BMS consumer source for paginated reads and provisional blocks exists, but its feature flag is off. BMS must request its existing `fleet.read` scope. The integration checklist reports that VMMS `DONE` is still treated as active; terminal-status mapping, activation, and runtime verification remain outstanding. No shared-auth grant is needed.
- [ ] BMS owners reconcile active holds created by the superseded B1-B6 contract during rollout before disabling legacy handling.
- [ ] BMS traverses the feed pages and records the highest applied version per VMMS schedule.
- [ ] BMS creates a local provisional block before dispatch can assign the vehicle after an active schedule is ingested.
- [ ] BMS review confirmation promotes the local block and handles affected Bookings, Job Orders, Operations and Customer Support notifications.
- [ ] BMS rejection, overlap, or feed outage leaves the VMMS schedule intact and does not release the provisional block; BMS shows the unresolved review or stale-feed state.
- [ ] A newer VMMS moved, cancelled, completed, or deleted version updates or releases the BMS block.
- [ ] BMS consumer requests the existing `fleet.read` grant, its feature flag is enabled by BMS owners, and joint runtime acceptance verifies the schedule-save/read/review/dispatch race. The suite-owned integration checklist now matches the chosen scope.

## Legacy implementation status

The legacy synchronous B1-B6 preview/hold implementation was present when this checklist was first revised. VMMS source changes now remove that schedule dependency and add the read-only feed, but no checklist item is marked complete until the corresponding behavior is verified. BMS spec 0072 and BMS-owned checklists remain with the BMS group.
