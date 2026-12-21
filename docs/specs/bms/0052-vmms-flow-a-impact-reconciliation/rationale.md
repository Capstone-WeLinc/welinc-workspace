# 0052. BMS reconciles VMMMS fleet changes: rationale

Decision record for [index.md](index.md). The integration contract is in [bms-vmms-integration.md](../../../integration/bms-vmms-integration.md).

## Decision 1: keep the implementation in BMS

VMMMS's single-truck route currently filters inactive vehicles, and its A2 sender has a known delivery failure. Fixing those would require changes to the VMMMS repository, which are explicitly out of scope. BMS instead records A3 lifecycle changes and reconciles the active fleet through route A1 every 30 seconds, on startup, and daily. No VMMMS or VRMS source is changed.

The A1 list omits inactive trucks and the single-truck route returns the same 404 for inactive, deleted, and unknown IDs. BMS can give a specific reason when an A3 lifecycle event was received; otherwise it safely refuses assignment with a generic “no longer available in VMMMS” message. A BMS-only change cannot always distinguish those 404 cases.

## Decision 2: own only the VMMMS impact state

The Booking `flagged` field represents a booking discrepancy, while the Job Order `needsUpdate` field is already used for edited booking details. Neither is safe to set and later clear for truck availability. Keep VMMMS cause, truck, and affected window in integration-owned state; derive the “Needs update” display from that state. Reassignment, rescheduling, or a return to Available clears only the VMMMS-owned impact.

## Decision 3: reconcile snapshots safely

Route A1 returns `availabilityVersion`. Reconciliation advances the stored version fence to the snapshot version when it applies a snapshot, preventing a delayed lower-version A2 message from replacing fresher state. Read A1 without cache or stale fallback. On an unsuccessful read, do not change status, flags, or notifications.

An advisory lock prevents concurrent pollers from reconciling the same fleet across dispatch replicas. The routine records its last result and corrected-truck count for BMS Admin. A1 polling also provides recovery from VMMMS A2 sender failures without making a VMMMS code change.

## Decision 4: keep the availability refresh lightweight

The existing page refreshes its current vehicle page once per minute. Change it to refresh every five seconds only while the page is visible and the vehicle tab is selected. This uses the existing authenticated API and avoids a new streaming path through the gateway.

## Not included

- Changes to `welinc-backend-vmms`, `welinc-web-vmms`, or any VRMS repository.
- Flow B maintenance holds, Flow C repair events, or changes to VMMMS senders.
- Clearing booking discrepancy flags or Job Order edit flags.
