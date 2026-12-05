# Verify: BMS–VMMS operational handoffs · spec 0031

Steps derived from [spec 0031 acceptance criteria](index.md). VMMS intake and persistence code has been added; browser and partner runtime acceptance have not been performed.

## Contract and authorization

- [ ] Confirm BMS service tokens require audience `VMMS`, client ID `bms`, and only the approved flow-specific scopes.
- [ ] Verify user tokens, wrong clients/audiences/scopes, unknown or inactive vehicles, malformed IDs, and oversized payloads are rejected with explicit errors.
- [ ] Verify no cross-system database access, caller-selected VMMS user identity, customer/route data, or arbitrary attachment URL is accepted.
- [ ] Verify an identical retry returns the existing intake result; the same idempotency ID with changed content returns a conflict.
- [ ] For Flow D, confirm positive whole-kilometre readings, the approved BMS trip identifier, and the authoritative trip-completion timestamp are validated. Keep CS finalization time distinct from completion time.
- [ ] For Flow D, submit the same trip with a second event ID and verify it cannot create a duplicate review; a correction after acceptance must use the agreed version/correction path.
- [ ] Verify BMS retries transient failures using the approved schedule and does not retry other 4xx responses indefinitely.

## Flow D: trip odometer evidence

- [x] Source review: BMS Mobile has a closing-odometer field and saves the value with the post-service record in local SQLite.
- [x] Source review: BMS Mobile sync includes `odometerKm` in its upload to BMS's `/bms/post-service/mine/:bookingUuid` endpoint; this is mobile-to-BMS sync, not Flow D delivery to VMMS.
- [x] Source review: BMS backend validates and persists the reported value, and the BMS Customer Service page displays it for review.
- [ ] On a device, enter a reading, save offline, sync to BMS, reopen the record, and confirm the value remains visible to Customer Service. Source review is not runtime verification.
- [ ] Verify Customer Service can return the reading for driver correction and that only a verified, final reading can be queued for VMMS.
- [ ] Implement and verify BMS's outbound Flow D sender and durable outbox after the route, service identity, scope, response, and correction contract are approved. Confirm retries and delivery failures are visible in BMS.
- [ ] Deliver a completed trip reading and verify it appears pending with BMS trip/source metadata while `Vehicle.odometer` and schedules remain unchanged.
- [ ] Confirm as Operations and verify master odometer audit and eligible schedule-state refresh use existing code paths.
- [ ] Dismiss as Operations and verify the master odometer remains unchanged with a review reason recorded.
- [ ] Verify stale/lower readings cannot overwrite a newer master; test equal readings, repeated deliveries, conflicting event IDs, and concurrent confirmations.

## Flow E: utilization

- [ ] Verify period bounds, trip count, distance, revision/idempotency, and vehicle ownership are validated.
- [ ] Verify the active VMMS-approved policy produces explainable suggestions with the period and evidence shown.
- [ ] Verify suggestions remain review-only and leave vehicle odometer, schedules, and work orders unchanged until an Operations user acts through existing maintenance workflows.
- [ ] Verify no scored/prioritized suggestion is produced while the policy is absent or disabled.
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
- [ ] Verify Operations-only screens, audit trail, notification/report behavior, and stale-data recovery in browser acceptance.
- [ ] Do not apply migrations, add auth grants, deploy, or contact partner groups without explicit authorization.

## Status

Implemented in VMMS: service-only D/E/F intake routes, exact BMS client and proposed per-flow scope checks, active-vehicle validation, transactional event-id deduplication, changed-body conflict handling, summary revision storage, pending Operations review records, D confirmation through the canonical odometer audit/schedule-refresh path, and web review/decision surfaces.

Local CI-equivalent workflows passed on 2026-12-05: VMMS backend Prisma generation/build and all 771 Jest tests; VMMS web build and both CI test jobs (27 tests). These were local runs, not GitHub-hosted Actions. The handoff migration has not been applied. BMS Mobile capture, local persistence, sync to BMS, backend persistence, and Customer Service display are confirmed by source review only; device/runtime verification remains pending. BMS outbound Flow D delivery, the approved contract and shared-auth grants, utilization policy/suggestion generation, critical-failure dispatch policy, and joint runtime acceptance remain pending. The three flows are independently testable; none establishes suite-wide acceptance by itself.
