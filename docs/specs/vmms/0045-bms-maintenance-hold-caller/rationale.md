# Rationale: VMMS maintenance schedule feed for BMS

## Context

The original 0045 contract made VMMS call BMS to preview bookings and reserve a short hold before saving a schedule. That made an external service part of a VMMS-owned write and created an approval prompt when BMS was unavailable. It also left a race between a saved VMMS schedule and BMS confirmation.

The user clarified that VMMS owns its schedule and must save it independently. BMS reads the schedule and owns its dispatch block, booking rescheduling, review, and notifications. Maintenance has priority over booking.

## Decision

Replace the request/hold/confirm/cancel caller with a read-only, versioned schedule feed from VMMS to BMS. VMMS publishes its current schedule state after its own database commit; no BMS call participates in a schedule transaction. A per-schedule version lets BMS deduplicate snapshots and recognize moves, status changes, completion, deletion, and cancellation.

BMS applies a local provisional dispatch block as soon as it ingests an active schedule, before its staff review it. This closes the ordinary dispatch race during review. Confirmation promotes the BMS block and triggers BMS-owned booking and Job Order handling. A rejection is recorded in BMS for review and cannot undo the VMMS schedule or release the provisional block. An outage leaves VMMS fully usable; BMS retains known blocks, surfaces stale feed state, and reconciles before new assignments to affected vehicles.

The feed uses bounded ID-ordered pages and exposes only the work-order, vehicle, service-date, status, deletion, update-time, and version data BMS needs. It remains read-only: no BMS write token or callback is introduced. To avoid changing shared Auth, the endpoint reuses the existing `fleet.read` grant for the BMS client and VMMS audience. The route still checks the exact BMS service client and returns only this feed's minimal snapshot. This broadens `fleet.read` from fleet records to these maintenance schedule fields; the dedicated schedule scope would be narrower but requires an Auth change that is unavailable for this release. BMS must request its already-granted `fleet.read` scope.

The legacy synchronous B1-B6 caller flow is not the active contract. Existing BMS-owned B1-B6 routes and the merged BMS 0072 implementation are outside VMMS ownership; BMS owners must update their own spec and implementation to consume the feed.

## Alternatives considered

- **Keep the B3 hold and offer a bypass:** rejected because it still makes BMS availability visible in and influential on VMMS schedule creation.
- **Save first, then write B3/B4 asynchronously:** rejected because this retains a second VMMS-to-BMS write workflow and still depends on BMS accepting a hold.
- **Let BMS block only after staff confirmation:** rejected because dispatch can assign the vehicle during review.
- **Shared database, shared lock, or BMS callback into VMMS:** rejected because the systems own separate databases and this workflow needs no BMS write into VMMS.
- **A new `maintenance.schedule.read` grant:** rejected for this release because the Auth owner cannot make grant changes; using the existing BMS `fleet.read` grant avoids that deployment dependency, with the route still restricted to BMS and a minimal response.
- **Single unversioned list:** rejected because BMS needs to distinguish newer schedule moves or cancellations from delayed duplicate reads.

## Security and scope

The feed is a BMS service-token read on the VMMS API through the suite gateway. It excludes costs, mechanic identities, checklist contents, booking/customer information, and credentials. VMMS does not change bookings or Job Orders. No shared-auth grants are changed. BMS-owned source still must switch its requested scope to the existing `fleet.read` grant and enable the consumer.
