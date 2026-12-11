# 0045. VMMS maintenance schedule feed for BMS

**Status**: VMMS feed source is implemented using the existing BMS-to-VMMS `fleet.read` grant; no Auth change is required. Backend CI and feed runtime verification remain pending. The BMS consumer source is present but feature-flagged off; BMS must request the existing `fleet.read` scope, enable the consumer, and correct terminal-status mapping before joint runtime acceptance. The synchronous B1-B6 hold caller is superseded. This spec does not claim that the BMS integration is active or acceptance-verified.
**Scope**: VMMS schedule create, update, completion, and cancellation; a read-only, authenticated feed consumed by BMS.

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md). The current shared integration checklist is [BMS-VMMS integration](../../../integration/bms-vmms-integration.md#flow-b-versioned-maintenance-schedule-feed).

## Build contract

- VMMS is the source of truth for maintenance schedules. VMMS validation and authorization govern schedule changes. BMS availability, preview results, holds, and rejections must not delay, reject, or roll back a VMMS create, update, completion, or cancellation.
- VMMS exposes a read-only service endpoint: `GET /integrations/bms/maintenance-schedules?cursor=<scheduleId>&limit=<1..100>`.
- The endpoint requires a service token with `audience=VMMS`, `clientId=bms`, and the existing `fleet.read` scope. It returns a stable ID-ordered page of current schedule snapshots and `nextCursor`. Each item contains `scheduleId`, monotonically increasing per-schedule `version`, `workOrderNumber`, VMMS vehicle UUID and plate, `serviceDate`, schedule dates and `status`, `deletedAt`, and `updatedAt`. An active schedule must resolve to exactly one VMMS vehicle UUID using a case-insensitive plate match. If any active schedule on the page has no match or an ambiguous match, VMMS returns `503 VMMS_SCHEDULE_VEHICLE_UNRESOLVED` with the affected schedule IDs and no partial page. Terminal snapshots may have a null vehicle UUID because BMS releases them by `scheduleId`. It omits mechanic personal details, checklist contents, cost fields, booking data, and credentials. Cancelled, completed, and deleted schedule snapshots remain readable so BMS can release its local block.
- `serviceDate` is the schedule's planned service date: time-based `targetDueDate`, otherwise the odometer schedule's `expectedReturnDate`, otherwise `startDate`. BMS uses the one-day inclusive window `[serviceDate, serviceDate]`; it must not infer a hold from VMMS schedule creation date through a future due date.
- The per-schedule feed version increments whenever vehicle, planned service date, status, work order number, or deletion state changes. Consumers compare versions per `scheduleId`, ignore duplicate or older versions, and apply the newest version. BMS must traverse every page and repeat its read so it eventually sees updates made during pagination.
- When BMS reads a new or changed active schedule, it immediately creates or updates a **local provisional dispatch block** before exposing the vehicle for new trip assignment. The schedule remains pending BMS review, but the provisional block already prevents new assignments. Confirmation promotes that local block and starts BMS-owned handling of affected bookings: mark them for rescheduling, set related Job Orders pending with the maintenance work order as the reason, and notify Operations and Customer Support.
- BMS review or rejection is local to BMS. It cannot delete, change, or reject the VMMS schedule. A rejected/conflicting review remains visible in BMS and must retain the provisional dispatch block until VMMS publishes a newer version that changes/cancels/completes the schedule. An unavailable BMS feed consumer does not affect VMMS writes; BMS must retain its last applied blocks, show feed staleness, and reconcile before accepting new assignments for an affected vehicle.
- VMMS does not call BMS preview, hold, confirmation, release, or cancellation routes as part of schedule workflows. It does not display an awaiting-BMS-confirmation gate or require Operations to acknowledge BMS availability before saving.
- Feed access is read-only and reuses the existing `fleet.read` scope for the BMS service client. The endpoint additionally checks the client identity and returns only its limited schedule snapshot. It does not add a write from BMS into VMMS. BMS is responsible for its local block, review state, booking reassignment, notifications, and release after VMMS publishes a newer inactive version.

## Acceptance criteria

1. VMMS schedule creation, editing, completion, and cancellation succeed with BMS unavailable and make no synchronous BMS request.
2. VMMS publishes every relevant saved schedule state with a monotonically increasing per-schedule version, including updates and inactive/cancelled/deleted states.
3. Only the BMS service client with the approved VMMS-audience scope can read the feed; user tokens, other service clients, wrong audiences, and missing scopes are rejected.
4. Feed pages are deterministic, bounded, omit sensitive fields, and let BMS traverse all current schedules repeatedly without missing a version permanently.
5. BMS applies a provisional local dispatch block before a newly read active schedule can race with a new trip assignment; reviewing or rejecting the schedule never releases that block.
6. BMS confirmation promotes its local block, flags affected bookings and Job Orders, and notifies Operations and Customer Support under BMS-owned policy.
7. A newer cancelled, completed, deleted, or moved VMMS schedule version updates or releases the corresponding BMS local block without a VMMS-to-BMS write call.
8. A BMS outage or rejection never changes or prevents the VMMS schedule workflow.

## External gates

- BMS owners must update the consumer to request its existing `fleet.read` scope, enable and acceptance-verify the feed consumer, provisional local block, review, booking handling, and BMS-owned release behavior in BMS spec 0072. The BMS feature flag is currently off, and the shared integration checklist says `DONE` is still treated as active; BMS must map terminal VMMS statuses so completed schedules release their local block. No Auth change is needed. The suite-owned integration checklist now records the existing scope.
- During rollout, BMS owners must reconcile any active holds created under the superseded B1-B6 contract before disabling their legacy handling. VMMS no longer retries or releases those holds through the old write API.
- The versioned feed and BMS assignment race require joint API, gateway, and runtime acceptance before release.
