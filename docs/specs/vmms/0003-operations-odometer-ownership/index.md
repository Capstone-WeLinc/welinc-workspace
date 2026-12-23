# Module 2. Fleet records and availability

**Canonical module contract.** Source of truth: current VMMS repositories. The VMMS scope and earlier numbered slices are context and traceability, not proof of current behavior.

## Fleet records

Operations manages vehicles, garages, providers, and master odometers. Vehicle plates are unique; archived vehicles are excluded from active selections while history remains. Vehicle updates are audited. Vehicle/garage data is served by VMMS APIs; other systems do not read the VMMS database.

Operations owns master-odometer changes, including bulk updates. Submitted external readings can be reviewed before they become the master value. Work-order readings remain evidence and do not silently update the vehicle master. Schedule recalculation follows an accepted master-odometer update.

Providers used by schedules are Operations-managed. The web surface supports provider contact and active-state management, while referenced-provider identity is protected by the backend's reference rules.

## Status and ownership

VMMS vehicle states are `AVAILABLE`, `UNDER_MAINTENANCE`, and `UNDER_REPAIR`. Repair takes precedence over maintenance, which takes precedence over availability. Maintenance schedules/work orders provide VMMS maintenance state. VRMS owns repair tickets and repair costs; VMMS stores only the referral and integration history it owns.

## Integration surface

VMMS has fleet and availability APIs for BMS and repair referral/status APIs for VRMS. BMS trip state is read-only display context and must not overwrite VMMS status. Cross-system grants, partner-side behavior, and joint acceptance belong to their owning repositories and suite contracts.

## Current source areas

Core API: `vehicles`, `locations`, `fleet`, and `integrations` modules in `welinc-backend-vmms`. Web: `Vehicles`, `Garages`, and `OutsourcedProviders`. Mobile consumes VMMS vehicle/work-order data; master-odometer ownership remains with Operations.

## Acceptance boundary

Do not introduce cross-system database reads or duplicate VRMS repair storage. A local VMMS implementation does not establish Auth grants or partner acceptance.

This contract consolidates feature slices 0003, 0004, 0014, 0016, 0022–0028, 0032, 0034, 0044, 0045, and 0058. [Rationale](rationale.md) preserves the original master-odometer ownership decision.