# 0075. BMS utilization summaries and VMMMS maintenance suggestions

**Status**: BMS local implementation is present for manually triggered bounded summary generation, per-trip route-distance snapshots, revision/outbox persistence, default-off sender/retry tracking, and Flow E APIs. Operations generates summaries and retries failed deliveries; Admin has read-only outbox visibility. No scheduled summary job exists. BMS proposes monthly Asia/Manila periods based on Driver-submitted completion time and a route-estimated distance metric. Observed in staging (2026-12-20): a manually generated December summary for one vehicle was delivered (outbox `DELIVERED`, 1 attempt, 202) and VMMMS showed it with a review-only projection; the staging service already had delivery enabled while the staging parameters file still said off, and a pull request aligns the file. VMMMS contract approval, revision behavior, and full joint acceptance remain pending. VMMMS suggestion policy and presentation remain pending.
**Scope**: BMS-side implementation plan for proposed Flow E utilization summaries sent to VMMMS.

Decision history: [rationale.md](rationale.md). Review and implementation checklist: [verify.md](verify.md). Related proposal: [BMS–VMMMS operational handoffs](../../../integration/bms-vmms-operational-handoffs.md), Flow E, and [VMMMS spec 0031](../../vmms/0031-bms-vmms-operational-handoffs/index.md).

## Summary

Implement Flow E only as a bounded, review-only aggregation handoff from BMS to VMMMS. BMS will calculate completed-trip utilization for an assigned VMMMS vehicle and an agreed calendar period, retain a stable summary identity and revision history, and send a minimal summary through a durable outbox.

VMMMS will validate, store, and optionally use the summary under a separately approved utilization policy. Receiving a summary or displaying a suggestion must not update the VMMMS master odometer, create or change a maintenance schedule, create a work order, or change vehicle status.

This spec describes BMS implementation work and the delivery boundary. It does not grant shared-auth access, activate the proposed route or scope, or claim that VMMMS suggestion behavior is implemented.

## Flow E boundaries

- BMS owns completed trips, booking-to-trip relationships, vehicle assignments, trip completion state, route data, and utilization aggregation.
- VMMMS owns the vehicle master, odometer, maintenance schedules, work orders, and utilization policy.
- The summary contains only the vehicle ID, period, completed-trip count, total distance, summary identity/revision, event identity, and generation time.
- The summary excludes customer, booking, route, address, driver identity, individual-trip records, and pre-trip or closing odometer evidence.
- Dismissing or snoozing a VMMMS suggestion, if later implemented, does not change VMMMS or BMS operational state.
- Flow D remains responsible for closing odometer evidence. Flow E never adds distance or utilization to the VMMMS master odometer.

## Proposed end-to-end flow

1. BMS selects finalized completed trips whose Driver-submitted `submittedAt` falls within a full Asia/Manila calendar month and whose submitted VMMMS vehicle ID matches the summary vehicle.
2. BMS calculates a bounded aggregate containing completed-trip count and route-estimated distance. The first successful distance calculation for each trip/vehicle is stored in BMS and reused for later summaries; it is a route estimate, not measured distance driven.
3. BMS writes a stable summary identity for the vehicle and period and a revision number in a durable outbox.
4. Revision 1 is the first summary. A later recomputation or correction for the same vehicle and period increments the revision only through an approved revision rule.
5. When `BMS_VMMS_FLOW_E_ENABLED=true` after approval, BMS sends the summary to VMMMS through the candidate service route.
6. VMMMS durably accepts the revision and retains idempotency/source metadata. It may apply a separately approved utilization policy to present a suggestion, but no schedule or vehicle state changes occur automatically.
7. A successful 2xx response means VMMMS durably accepted the summary. It does not mean that VMMMS approved or applied a maintenance recommendation.

## Proposed contract

The integration document proposes:

- Route: `POST /vmms/integrations/bms/utilization-summaries`
- Candidate scope: `maintenance.utilization.write`
- Candidate success response: `202 Accepted`

Both require approval by BMS, VMMMS, shared-auth, and gateway owners. The route and scope are not active grants until separately configured.

```ts
{
  eventId: string;          // UUID, stable delivery id
  summaryId: string;        // stable BMS identity for vehicle + period
  revision: number;         // higher revision corrects the same period
  vmmsVehicleId: string;    // UUID of the assigned VMMMS vehicle
  periodStart: string;      // YYYY-MM-DD, Asia/Manila
  periodEnd: string;        // YYYY-MM-DD, inclusive, Asia/Manila
  completedTripCount: number;
  totalDistanceKm: number;
  generatedAt: string;      // UTC ISO-8601
}
```

The following BMS-side choices are implemented as proposals and still require joint approval before delivery is enabled:

- Whether route-estimated distance is acceptable as a utilization metric rather than measured distance.
- Whether the Driver-submitted `submittedAt` is the accepted period timestamp. It is the driver's reported completion time and may be earlier than server receipt.
- Revision ordering and the meaning of skipped revisions on the VMMMS receiver.
- Retention and maximum retention period.
- Payload bounds and numeric precision.
- Idempotency and conflict response details.
- The VMMMS suggestion thresholds and lifecycle.

## Distance definition

BMS proposes route-estimated distance from the existing BMS route service. At the first summary generation that needs a trip's distance, BMS resolves the trip's current pickup/delivery route, captures the estimate in a BMS-owned per-trip/vehicle snapshot, and reuses that snapshot for later revisions. Missing addresses, unavailable route calculation, or invalid results block the summary; BMS does not substitute zero or a different distance source.

This value is explicitly a route estimate and not actual distance driven. It is not derived from Flow D readings or written to VMMMS odometer/audit records. Because the first summary generation can occur after the trip, the estimate may use the booking's current addresses rather than a route frozen at dispatch; capturing a route at assignment/trip start would be a separate future enhancement if VMMMS requires that stronger meaning.

## Proposed BMS data model

Add a BMS-owned utilization outbox model near the service that owns completed-trip state. The implementation should contain at least:

- `eventId`: stable delivery UUID.
- `summaryId`: stable UUID for the vehicle-plus-period summary.
- `revision`: positive integer.
- `vmmsVehicleId`: assigned VMMMS vehicle UUID.
- `periodStart` and `periodEnd`: inclusive Manila-calendar dates.
- `completedTripCount`: non-negative whole number.
- `totalDistanceKm`: non-negative route-estimated distance in kilometres, rounded to three decimal places.
- `payload`: exact immutable JSON sent to VMMMS.
- `status`: `BLOCKED`, `PENDING`, `DELIVERED`, or `FAILED`.
- `blockReason`: explicit local validation or configuration failure.
- attempt, retry, lock, HTTP status, error, and delivery timestamps.

One summary revision must be stored immutably. Recomputing or correcting a period creates a higher revision and a new delivery event, with the same `summaryId`.

## Producer behavior

The producer should:

- Query only completed trips that BMS can positively associate with the selected VMMMS vehicle and reporting period.
- Exclude cancelled, pending, returned, and uncompleted records.
- Define one completed-trip rule shared across BMS and VMMMS contract documentation.
- Deduplicate repeated attempts for the same booking/trip identity.
- Compute the same aggregate deterministically for a given source snapshot.
- Exclude customer, booking, route, address, and driver fields from the handoff payload.
- Record an explicit block reason instead of sending invalid data.
- Make summary generation idempotent for the same vehicle, period, and source revision.

The BMS proposal defines one eligible trip as one finalized BMS work outcome with `COMPLETED` status, a matching submitted VMMMS vehicle ID, and a valid Driver-submitted `submittedAt` in the requested period. Period dates must be a complete calendar month in Asia/Manila; BMS converts the inclusive local dates to a half-open UTC timestamp range for querying. Late Customer Support finalization remains assigned to the Driver-submitted completion month and causes a higher summary revision when its aggregate differs. Empty periods may produce a zero-count, zero-distance summary; VMMMS should not create a suggestion from an empty period. BMS bounds one generation to 1,000 eligible trips and rejects larger periods rather than silently truncating them.

The implementation must not backfill or send historical summaries without an authorized migration and operator approval.

## Revision and correction behavior

For an accepted VMMMS summary:

- The same `eventId` and identical body is an idempotent retry.
- The same `eventId` with changed body is a conflict and must not mutate the original event.
- A correction uses the same `summaryId`, a higher `revision`, and a new event ID unless a later joint contract defines a different rule.
- BMS proposes strictly increasing revisions per summary; VMMMS should accept a higher revision as current and reject or safely ignore a lower/out-of-order revision. Exact response semantics require VMMMS approval.

Before VMMMS acceptance, BMS may replace or supersede a pending local revision through an explicitly approved local workflow. After VMMMS acceptance, BMS must not silently rewrite an accepted revision.

## Sender and retry behavior

Use the shared operational handoff retry policy:

- 2xx: mark `DELIVERED` and retain the VMMMS result.
- 401, 403, 408, 429, 5xx, network error, or 5-second timeout: retry after 30 seconds, with exponential backoff capped at one hour, stopping after 24 hours.
- Other 4xx: mark `FAILED`; surface the HTTP status/error to BMS Operations and Admin; do not retry indefinitely.
- Retry by Operations restarts the 24-hour window.

The sender requires `BMS_VMMS_FLOW_E_ENABLED=true`. The flag defaults to `false`. `BLOCKED` due to disabled delivery, invalid period, invalid vehicle, invalid aggregate, or payload validation must not trigger outbound delivery.

No new sender behavior should be enabled merely because VMMMS local receiver code exists.

## Operations workflow and Admin visibility

The local implementation provides a web screen backed by role-protected APIs. Operations can manually generate summaries and retry failed deliveries. Admin can view summary and delivery status, but cannot generate or retry. Operations can open the screen from its navigation item or from **Vehicle & Team Availability → Vehicles → Vehicle details → Utilization Summary**; the selected vehicle is carried into the screen without exposing its identifier. The screen shows:

- Summary revision without exposing internal identifiers.
- Vehicle name or plate number, selected through a searchable vehicle list.
- Reporting period.
- Completed-trip count and total distance.
- Outbox status and block reason.
- Attempt count, next attempt time, last HTTP status/error, and delivered time.

Neither role's surface may expose primary keys or UUIDs, or customer, route, booking, or driver data that is not part of the delivery payload. Operations may retry only a `FAILED` event while Flow E delivery is enabled. Admin is read-only. Blocked events are not retry candidates.

The existing post-service or pre-trip screens need no Flow E status unless they are intentionally extended by a later approved change.

## Acceptance criteria

- **AC-1 — Completed-trip aggregation:** BMS calculates a summary only from completed trips positively associated with one VMMMS vehicle and one explicit period.
- **AC-2 — No sensitive operational detail:** The handoff payload contains no customer, booking, route, address, or driver data.
- **AC-3 — Stable identity:** One vehicle-period has a stable `summaryId`; revisions use positive higher revision numbers.
- **AC-4 — Monthly period:** Period boundaries are full Manila calendar months and use inclusive `periodEnd` semantics; completed-trip inclusion uses the proposed Driver-submitted completion time.
- **AC-5 — Distance estimate:** The implementation persists and reuses a per-trip route estimate and records missing/invalid route data explicitly. The estimate is not represented as measured distance driven.
- **AC-6 — Payload bounds:** BMS rejects malformed UUIDs, invalid periods, negative trip counts, invalid distance values, unexpected fields, more than 1,000 trips per generated period, distance totals above `2,147,483,647` km (the current VMMMS receiver DTO maximum), excessive precision, or unsafe limits.
- **AC-7 — Durable outbox:** The producer and outbox write are transactional or otherwise guaranteed not to lose a generated summary revision.
- **AC-8 — Delivery gate:** No VMMMS request is made when the feature flag is off or the summary is blocked.
- **AC-9 — Idempotency:** Same-ID/same-body retries are safe; same-ID/changed-body delivery conflicts and does not mutate the accepted event.
- **AC-10 — Revision correction:** Corrections use the agreed summary revision flow rather than changing an already accepted revision.
- **AC-11 — Delivery semantics:** BMS records 2xx as accepted only, not as Operations approval or schedule/vehicle change.
- **AC-12 — Operations handling and Admin visibility:** Operations can generate summaries and retry only eligible `FAILED` events; Admin can view summary and delivery state but cannot generate or retry.
- **AC-13 — Review-only VMMMS state:** Delivery or a later suggestion display never updates the master odometer, schedules, work orders, or vehicle status automatically.
- **AC-14 — API boundary:** BMS and VMMMS communicate only through the approved authenticated route/gateway; no shared-database access or user-JWT impersonation is allowed.
- **AC-15 — No automatic backfill:** Existing completed trips are not automatically sent without the approved producer activation and operator/migration decision.

## Implementation sequence

1. Present the BMS proposal for monthly periods, `submittedAt`, route-estimated distance, distance snapshots, and revisions to VMMMS and shared-auth owners for approval.
2. Apply the Flow E outbox and distance-snapshot migrations in local/staging BMS environments.
3. Verify deterministic summary computation, Manila-month boundaries, and snapshot reuse with local tests.
4. The BMS web screen supports Operations generation and retry, with Admin read-only monitoring; assess optional scheduled month-close generation separately if operational automation is required.
5. Finalize revision/retention/payload bounds, VMMMS suggestion lifecycle, and response semantics with VMMMS.
6. Deploy both sides and the approved grant/route in an authorized environment; run joint acceptance.
7. Enable `BMS_VMMS_FLOW_E_ENABLED=true` only after all implementation gates pass.

## Implementation gates

- BMS and VMMMS owners approve the exact payload and field meanings.
- Shared-auth and gateway owners approve route, service identity, audience `VMMS`, exact client `bms`, and scope `maintenance.utilization.write`.
- Owners approve completed-trip, period, distance, revision, retention, and suggestion-policy rules.
- VMMMS defines whether lower/out-of-order revisions are retained or rejected and how conflict states are surfaced.
- VMMMS defines the suggestion thresholds, evidence presentation, and Operations lifecycle before implementation is exposed.
- BMS migration, deployment, sender flag, Operations actions, and Admin read-only access are independently verified.
- Joint runtime acceptance confirms idempotency, corrections, privacy boundaries, and no automatic state changes.

## Not in this change

- VMMMS utilization thresholds or maintenance-suggestion UI.
- Automatic maintenance-schedule creation or changes.
- Automatic work-order creation or vehicle-status changes.
- Master odometer updates or odometer audit entries from utilization.
- Customer, booking, route, address, or driver data transfer.
- Flow D odometer evidence or Flow F defect evidence changes.
- Shared-database access, attachment access, or arbitrary file URLs.
- Activation of shared-auth grants or gateway routes.
