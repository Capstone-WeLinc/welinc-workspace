# 0027. Complete VMMS development seed

**Status**: Implemented; fuel seed runtime check passed; other full runtime checks pending
**Scope**: [Analytics, mobile synchronization, and release readiness](../../../scope/vmms/index.md#8-analytics-mobile-synchronization-and-release-readiness)

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## Summary

Provide a representative VMMS fleet baseline with linked vehicle, maintenance,
fuel, costing, and report records. The seed fully resets the VMMS application
tables before it creates this baseline.

## Superseding staging reseed decision (2026-12-09)

The seed now follows the VRMS clean-and-seed model for VMMS: it truncates every
application table in the VMMS database in one transaction, restarts generated
IDs, then inserts the complete fleet baseline. It preserves only
`_prisma_migrations`; it does not preserve manual rows, integration rows,
settings, audit history, upload metadata, or import drafts. The production
`SEED_ALLOW=staging` guard remains in force. Run it only when the configured
database is the intended staging target.

Seeded operational records use ordinary fleet language and plausible values;
they do not display “demo” or “synthetic” labels. Fuel import drafts are not
seeded, because they represent a user's in-progress manual upload. Each vehicle
has at most one work order in progress or awaiting review. Other due or overdue
orders remain queued, and the API rejects attempts to start another order until
the active order is completed and reviewed.

This decision supersedes the 2026-11-27 and 2026-12-02 preservation decisions
below wherever they conflict. The fixture source remains representative test
data; it is not a copy of live fleet records.

The 2026-12-09 staging reseed reduced the maintenance baseline from 494 to 246
work orders. It keeps one dated service visit and one preventive history entry
per vehicle, upcoming schedules, and the active/queued examples.

## Sources and decisions

- VMMS requirements for vehicle management, maintenance scheduling/work
  orders, fuel operations, maintenance costing, reports, and cross-cutting
  release readiness.
- Existing seed and data rules in [spec 0012](../0012-maintenance-scheduling-completion/index.md),
  append-only events in [spec 0010](../0010-append-only-business-audit/index.md),
  global settings in [spec 0009](../0009-settings-catalog/index.md),
  fuel receipt handling in [spec 0005](../0005-fuel-receipt-scanning/index.md),
  fuel import in [spec 0006](../0006-bulk-fuel-statement-import/index.md),
  costing in [spec 0018](../0018-maintenance-costing-exports-and-analysis/index.md),
  and the proposed cross-system boundary in
  [spec 0026](../0026-vmms-vrms-repair-referrals-and-bms-availability/index.md).
- Suite demonstration baseline in
  [demo-data.md](../../../integration/demo-data.md): the 36-truck roster,
  garage split, odometers, and moving twelve-month maintenance history.
- User decisions on 2026-11-27:
  - Cover the current VMMS model landscape with synthetic records and complete
    relationships where seeding is appropriate.
  - Refresh seed-owned synthetic fixtures and reset the two global demo
    thresholds on every development seed run; do not overwrite unrelated
    operational records or manually tested integration data.
  - Keep append-only audit rows immutable and preserve directory-sync state,
    other configuration, and manual-upload metadata.
  - Do not write attachment objects from the seed. Provide the
    [synthetic PNG receipt](synthetic-demo-fuel-receipt.png) for the user to
    upload manually through the application.
  - Exclude VRMS/BMS integration fixtures from the comprehensive seed; those
    are exercised manually. Do not delete existing integration test rows.
- User decision on 2026-12-02: follow `docs/integration/demo-data.md` for the
  VMMS demonstration baseline and keep integration fixtures and uploaded
  attachment metadata outside the automated seed.

## Coverage

The schema currently has 43 models. The seed provides linked representative
records for 29 models:

| Area                         | Models                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity and fleet           | `DirectorySyncState`, `VmmsPerson`, `Garage`, `Vehicle`, `Mechanic`, `OutsourcedProvider`, `VehicleAuditLog`                                                                                                                                                                                                                             |
| Maintenance                  | `ChecklistTemplate`, `ChecklistItem`, `VehicleMaintenanceDefault`, `MaintenanceSchedule`, `MaintenanceScheduleCancellation`, `MaintenanceScheduleExtension`, `MaintenanceScheduleExtensionAudit`, `MaintenanceScheduleRescheduleAudit`, `MaintenanceLogEditUnlock`, `MaintenanceLogEditAudit`, `MaintenanceNotification`, `Notification` |
| Fuel                         | `FuelStation`, `FuelAnomalySetting`, `FuelAnomalyThresholdAudit`, `FuelFillUp`, `FuelAnomaly`, `FuelAuditLog`                                                                                                                                                                                                                 |
| Costing and reports          | `MaintenanceCostingSetting`, `MaintenanceCostingThresholdAudit`, `MaintenanceCostingExportAudit`, `ScheduledFleetReport`                                                                                                                                                                                                                 |
| Excluded partner integrations (11) | `VrmsRepairIntegrationState`, `VrmsRepairEventReceipt`, `VrmsRepairOdometerReview`, `VmmsRepairReferral`, `VrmsRetirementRequest`, `VrmsRetirementDecisionOutbox`, `VrmsVehicleRegisterRequest`, `VrmsRepeatRepairAlert`, `VrmsRepairReferralEventReceipt`, `BmsVehicleAvailabilityEvent`, `BmsFleetChangeEvent` |
| Upload-owned metadata (2) | `FuelAnomalyAttachment`, `FuelReceiptAttachment` |

The eleven partner-integration models are covered through the existing manual test
workflow, not this seed. Attachment metadata is created only when the user
manually uploads the provided synthetic file through the fuel receipt and
anomaly attachment flows. Neither workflow should be replaced by synthetic
rows from this seed.

## Behavior and invariants

- `npm run seed` creates or refreshes mutable synthetic fixtures by their
  deterministic IDs. It does not delete fixture rows, unrelated operational
  rows, or manual-upload metadata.
- Generated work-order and log numbers remain stable when their seed-owned
  maintenance fixtures are refreshed. Work-order IDs are sequence-only
  (`WO-000001`); dates belong in maintenance-log numbers, not WO IDs.
- Insert append-only audit records once; never update or delete existing audit
  history.
- Write maintenance remarks and checklist notes in normal workshop language
  that matches the service performed. Keep seed provenance in deterministic
  fixture IDs and documentation, not as a prefix on user-facing service notes.
- Reset the global fuel anomaly threshold to 20% and maintenance costing
  threshold to PHP 4,000 on each development seed run. Append an audit record
  only when either value actually changes.
- Preserve directory-sync state and other singleton configuration. Surface
  unique-key conflicts rather than treating an unrelated record as
  seed-owned.
- If an existing pending maintenance schedule uses the same vehicle/title
  identity, keep the existing schedule and report the skipped fixture.
- Resolve foreign keys to the seeded or existing registered parent records.
  Also validate logical links that are not database foreign keys, including
  schedule plate-to-vehicle and schedule-garage-to-vehicle values, actor IDs,
  work-order progress, and recurrence successors.
- Seed user/person snapshots only from the repository's existing synthetic
  source. Do not query another system's database or create shared-auth
  accounts.
- Assign maintenance fixtures across all active in-house VMMS mechanics in
  that roster, including named and bulk mechanics; exclude inactive and
  deleted roster fixtures.
- Seed the proposed 36-truck fleet with stable plate-derived IDs, capacities,
  and garage assignments: 16 Marikina, 12 Sta. Rosa, and 8 Pulilan. Seed
  preventive-maintenance history across the year for every truck.
- Seed three monthly odometer audit readings within the preceding 90 days for
  demo-baseline vehicles that have no recent odometer audit history. Derive
  increments from each vehicle's expected working-day mileage, and preserve
  vehicles whose live odometer is above the demo baseline without inventing
  audit history for them.
- Seed completed maintenance history as verified so it appears in the
  approved maintenance-costing dataset.
- Add 34 staggered odometer-based engine tune-up records on the current
  36-truck roster for vehicles without an existing completed tune-up fixture.
  Seed each job with linked checklist completion, parts, labor, and
  service-odometer details; use the normal recurrence flow to provide the next
  service threshold when no unrelated pending schedule conflicts.
- Seed a clean-demo operations queue of 108 active work orders across the
  36-truck fleet. Balance in-progress, due, and overdue states, rotate service
  types and mechanics/providers, and include partial checklist progress on
  started jobs. Keep completed fixtures for maintenance history and costing.
- Seed a year of full-tank fuel history for every truck in the 36-vehicle demo
  fleet, with garage-local station snapshots, current cost and odometer values,
  and deterministic IDs. Include threshold-valid open and resolved anomaly
  history so fuel reports and triage screens have useful data.
- Use the persisted fuel anomaly threshold and the same efficiency helper as
  the fuel service when deciding whether a seeded fill-up is anomalous.
- Do not seed VRMS/BMS integration state, receipts, referrals, odometer
  reviews, registration/retirement requests, repeat-repair alerts, or outbox
  rows. The existing manual integration tests own those records.
- Keep fuel readings, totals, anomalies, and maintenance costs consistent with
  their source records and existing business rules. Do not lower a vehicle's
  master odometer.
- The seed remains development-only under the existing production guard.

## API, data, and security impact

- No schema migration or API contract change.
- Only `welinc-backend-vmms` seeding code and this VMMS-owned specification
  are in scope. No other repository or shared service is changed.
- Audit fixtures are synthetic test data; stable IDs and synthetic actor labels
  must make their origin clear without modifying real history.
- Private file storage is not written by seeding. The user uploads the
  supplied placeholder through existing authorized flows.

## Acceptance criteria

1. The seed inserts fixtures for all 30 seed-owned models. The eleven VRMS/BMS
   integration models remain covered by manual integration testing, and the
   two attachment models are populated only by authorized manual uploads.
2. Running the seed twice creates no duplicate fixture rows or relationship
   records, and refreshes mutable seed-owned fixtures to their defined values.
3. Running the seed against a populated database refreshes deterministic
   seed-owned mutable fixtures and the two demo thresholds; unrelated records,
   append-only audit rows, other configuration, and manual-upload metadata
   remain unchanged.
4. Every seeded foreign-key relation resolves, and every declared logical link
   (vehicle, garage, mechanic/person, checklist, schedule progress, recurrence,
   and fuel source) is consistent.
5. Maintenance schedules retain valid status, trigger, odometer, checklist,
   provider, recurrence, and pending-uniqueness semantics.
6. Every demo truck has a year of linked full-tank fuel history with
   chronological odometer readings and calculated totals. Seeded open and
   resolved anomalies link to the correct fill-up and cross the persisted fuel
   threshold.
7. Seeded audit records are inserted idempotently and are never updated or
   deleted. VRMS/BMS integration records are not created by this seed.
8. The supplied synthetic PNG can be manually uploaded as both a receipt and
   anomaly attachment through authorized application flows, creating valid
   metadata-to-blob links.
9. The demo threshold values appear in Settings; the fuel anomaly and verified
   routine maintenance cost fixtures demonstrate the thresholds' effects, and
   threshold changes are audited only when values change.
10. The fleet seed contains the 36 proposed plates with the defined garage
    distribution and capacities, and annual preventive-maintenance fixtures
    cover every truck.

## Verification plan and status

See [verify.md](verify.md). The backend build passes, and the local database
contains 864 fuel fill-ups across all 36 demo vehicles plus six linked anomalies.
Full-schema fixture-refresh/protected-data checks and manual attachment-upload
evidence remain pending.
