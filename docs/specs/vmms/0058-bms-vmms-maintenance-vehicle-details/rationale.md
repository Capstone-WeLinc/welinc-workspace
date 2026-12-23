> Historical decision record. The current contract is [Module 2](../0003-operations-odometer-ownership/index.md), based on VMMS repository behavior.

# Rationale: BMS vehicle details from VMMS

## Context

BMS displays vehicle size and maintenance status details but VMMS's fleet API currently omits the source values. Flow B's BMS caller already requests `maintenance.schedule.read`, while the VMMS feed route still requires `fleet.read`.

## Decision

VMMS remains authoritative. Store physical dimensions with the vehicle record and project active maintenance work-order fields into the fleet API response. Use the existing `startedAt` and `workOrderProgress.maintenanceRemarks` data for status details. Keep Flow A on `fleet.read` and require `maintenance.schedule.read` for Flow B.

## Consequences

The VMMS vehicle schema and management UI gain a dimensions field. Fleet response shape is additive. BMS must map the new fields into its existing vehicle-detail response; its user interface already has the corresponding display fields. Flow B's Auth client grant must be updated and applied in the target environment before the consumer can run.
