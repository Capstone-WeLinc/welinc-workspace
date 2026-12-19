# Verify: BMS–VMMS operational handoffs · spec 0031

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

Steps derived from [spec 0031 acceptance criteria](index.md). VMMS D/E/F intake, persistence, and review code is present. Partner delivery is still default-off; current partner contract, shared-auth grants, and joint runtime acceptance are pending. The D/F receiver hardening recorded below has not been runtime-verified.

## Contract and authorization

- [ ] Confirm BMS service tokens require audience `VMMS`, client ID `bms`, and only the approved flow-specific scopes.
- [ ] Verify user tokens, wrong clients/audiences/scopes, unknown or inactive vehicles, malformed IDs, and oversized payloads are rejected with explicit errors.
- [ ] Verify no cross-system database access, caller-selected VMMS user identity, customer/route data, or arbitrary attachment URL is accepted.
- [ ] Verify an identical retry returns the existing intake result; the same idempotency ID with changed content returns a conflict.
- [ ] For Flow D, confirm positive whole-kilometre readings, the approved BMS trip identifier, and the authoritative trip-completion timestamp are validated. Keep CS finalization time distinct from completion time.
- [ ] For Flow D, confirm the contract accepts the existing pre-trip inspection `tripId`, linked through `PreTripStart`, and the vehicle snapshot taken at trip start. The submitted mobile vehicle ID is compared with that snapshot, not substituted for it in the event.
- [ ] For Flow D, submit the same trip with a second event ID and verify it cannot create a duplicate review; a correction after acceptance must use the agreed version/correction path.
- [ ] Verify BMS retries transient failures using the approved schedule and does not retry other 4xx responses indefinitely.

## Flow D: trip odometer evidence

- [x] Source review: BMS Mobile has a closing-odometer field and saves the value with the post-service record in local SQLite.
- [x] Source review: BMS Mobile sync includes `odometerKm` in its upload to BMS's `/bms/post-service/mine/:bookingUuid` endpoint; this is mobile-to-BMS sync, not Flow D delivery to VMMS.
- [x] Source review: Mobile captures and persists the submission-time VMMS vehicle ID for offline sync; BMS preserves it when supplied, keeps a server receipt timestamp, and compares it to the trip-start snapshot. Older clients omitting the field retain the current-assignment fallback.
- [x] Source review: BMS backend validates and persists the reported value, and the BMS Customer Service page displays it for review.
- [ ] Use a device and BMS API fixture to submit with vehicle A while offline, change the booking assignment to B before sync, then confirm the record retains A and the backend compares A with the trip-start snapshot. Source review and unit tests alone are not runtime verification.
- [ ] Use local mobile cache and BMS API fixtures to enter a reading offline,
      sync, reopen, and confirm it remains visible in the Customer Service
      response. Source review alone is not runtime verification.
- [ ] Verify Customer Service can return the reading for driver correction and that only a verified, final reading can be queued for VMMS.
- [ ] After route, service identity, scope, response, and correction contract approval, deploy and verify BMS's existing outbound Flow D sender and durable outbox. Confirm retries and delivery failures are visible in BMS.
- [x] Deliver a completed trip reading and verify it appears pending with BMS trip/source metadata while `Vehicle.odometer` and schedules remain unchanged. `bms-operational-handoffs.service.spec.ts` covers pending persistence without master mutation.
- [x] Confirm as Operations and verify master odometer audit and eligible schedule-state refresh use existing code paths. The same service suite covers canonical odometer update in the review transaction.
- [ ] Dismiss as Operations and verify the master odometer remains unchanged with a review reason recorded.
- [ ] Verify stale/lower readings cannot overwrite a newer master; test equal readings, repeated deliveries, conflicting event IDs, and concurrent confirmations.

## Flow E: utilization

- [ ] Verify period bounds, trip count, distance, revision/idempotency, and vehicle ownership are validated.
- [ ] Verify the review-only projection shows period distance, inclusive day count, current odometer, each future open odometer threshold, and the estimated days remaining.
- [ ] Verify the projection leaves vehicle odometer, schedules, and work orders unchanged until an Operations user acts through existing maintenance workflows.
- [ ] Verify time-based/manual schedules and summaries without usable distance/current odometer do not produce an odometer projection.
- [ ] Verify duplicate, corrected, late, empty, and out-of-order period summaries follow the agreed version rule.

## Flow F: pre-trip inspection defects

- [ ] Verify the assigned BMS driver completes the versioned checklist before dispatch and BMS retains the full answers, actor identity, and attachments.
- [ ] Verify a passing inspection remains in BMS and produces no VMMS defect event.
- [ ] Submit a failed inspection and verify the event contains only the agreed failed-item evidence and identifiers; no customer, booking, route, driver identity, or attachment content is copied to VMMS.
- [ ] Verify non-empty inspection/trip/checklist identifiers, UTC completion time, unique item codes, and item-code/severity membership in the approved checklist version.
- [ ] Verify VMMS authenticates the exact BMS service identity, validates the vehicle and payload, and stores the report as pending Operations review.
- [ ] Retry the same event and verify idempotent acceptance; reuse the event ID with changed content and verify conflict.
- [ ] Reuse the same inspection ID with a second event ID and verify VMMS prevents a duplicate review; verify the approved correction/supersession path separately.
- [ ] Confirm and dismiss defects as Operations; verify decision actor/reason are audited and confirmation does not automatically create a schedule/work order or change vehicle status.
- [ ] Verify a pre-trip odometer is not applied to `Vehicle.odometer`; completed-trip evidence still follows Flow D.
- [ ] After BMS/VMMS owners approve criticality rules, verify critical-failure dispatch blocking and any authorized override are enforced and audited by BMS.
- [ ] Verify delivery and VMMS review state cannot release or block BMS dispatch; BMS applies its own approved policy.
- [ ] Verify BMS attachments remain in BMS and VMMS never follows arbitrary URLs or reads BMS storage.

## Integration runtime

- [ ] Run BMS and VMMS with the shared auth/gateway services in an authorized test environment and exercise transient failures, retry/backoff, duplicate delivery, receiver restart, and operator retry.
- [ ] Verify Operations-only screens, audit trail, notification/report behavior,
      and stale-data recovery with local web component/API fixtures.
- Local verification must not change shared-auth grants, deploy, or contact
  partner groups; verify the VMMS contract with local auth/BMS stubs instead.

## Status

For the vehicle-identity update, the BMS mobile snapshot serializer tests (3 tests), BMS `team-submission.spec.ts` (40 tests), and BMS/mobile TypeScript checks passed. These local checks do not replace device-level or joint runtime verification.

Implemented locally in VMMS: service-only D/E/F intake routes, exact BMS client and candidate per-flow scope checks, active-vehicle validation, event-id idempotency and changed-body conflicts, summary revision storage, pending Operations review records, D confirmation through the canonical odometer audit/schedule-refresh path, and web review/decision surfaces. Current D/F source validates UTC instants and enforces one review per trip/inspection across different event IDs; F checks failed items against the `bms-pretrip-v1` code/severity mapping. E has a review-only projection using period-average distance against current VMMS odometer and future open odometer-based schedule thresholds. Flow B has B1/B2 preview, B3-before-write, B4/B5/B6 outbox, issue retry/review controls, and schedule-create/move/cancellation callers in local code. These latest implementation changes have not been verified in this batch; shared grants, owner acceptance, and integrated runtime acceptance remain outstanding.

Local suite baseline passed on 2026-12-09: VMMS backend 77 suites / 792 tests and build; web 10 Vitest files / 72 tests, build, and lint; mobile 65 suites / 446 tests, TypeScript check, and lint. All 84 VMMS migrations applied to a fresh disposable local database. Focused VMMS BMS tests cover completed-trip evidence persistence, idempotent retry/conflict, canonical odometer confirmation, availability outbox ordering, retries, and terminal 400 handling. This baseline predates the current D/F validation, E projection, and Flow B caller/UI changes; those changes are unverified. It does not verify BMS-owned device flows, partner grants, shared contract approval, or joint runtime acceptance.
