> Historical decision record. The current contract is [Module 8](../0021-analytics-data-readiness-and-ai-evidence/index.md), based on VMMS repository behavior.

# Rationale: Display BMS In Transit vehicles in VMMS

## Context

BMS spec 0050 AC-22 provides a read-only list of vehicles on open trips. VMMS already has an In Transit badge and filter in its vehicle status UI, but that label is not connected to BMS. The shared integration contract places trip ownership in BMS and requires VMMS to display the result without changing VMMS vehicle availability.

## Decision

VMMS's backend obtains a BMS-audience service token with `fleet.in-transit.read`, polls the BMS gateway at a 30-second interval, validates the response, and exposes a transient vehicle-ID set to the authenticated VMMS Vehicles page. The value stays in process memory only and expires after 30 seconds. A failed or malformed poll clears it immediately.

The web page combines the read model with vehicle IDs for presentation and filtering only. `UNDER_REPAIR` and `UNDER_MAINTENANCE` continue to win. No persisted Vehicle status, availability version, maintenance schedule, work order, or BMS write is involved.

## Consequences and gates

- BMS remains unchanged and owns the read endpoint.
- Auth owns the `vmms` service grant. The grant merged in Auth PR #123; until the client seed runs in the target database, token issuance remains unverified and VMMS fails closed with no BMS-derived In Transit vehicles.
- Live trip start/completion behavior requires the BMS and Auth changes to be available in the same runtime environment; local VMMS checks cannot prove that joint acceptance.
