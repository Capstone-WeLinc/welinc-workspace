# 0031. BMS–VMMS operational handoffs

**Status**: VMMS local D/E/F receivers and review surfaces are implemented; BMS senders exist locally behind disabled flags. Shared-auth grants, owner acceptance, deployment, and joint runtime verification remain pending.
**Scope**: Completed-trip odometer evidence, utilization summaries, and pre-trip inspection defect intake from BMS to VMMS

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md). Detailed flow: [BMS–VMMS operational handoffs](../../../integration/bms-vmms-operational-handoffs.md).

## Summary

Define three one-way BMS-to-VMMS handoffs while retaining VMMS ownership of vehicle master readings and maintenance schedules. BMS messages are evidence or input to VMMS workflows, not permission for BMS to mutate VMMS data directly.

## Sources and current decisions

- Handoffs tracked here: completed-trip odometer evidence, utilization-based maintenance planning, and failed-item reports from a pre-trip checklist.
- Existing decisions: odometer readings remain pending until Operations confirms them; utilization informs review-only suggestions under a VMMS-approved policy.
- Flow F: BMS owns the versioned checklist and dispatch-readiness decision. Its local rule holds a trip for any failed item and requires a passing reinspection plus authorized review to clear; the VMMS handoff does not control dispatch readiness. Joint contract approval and runtime acceptance remain pending.
- Related VMMS requirements: FR-05.1 (Operations-owned master odometer), FR-07.* (maintenance scheduling), and FR-10.* (maintenance work-order checklists), as reconciled in the [VMMS scope](../../../scope/vmms/index.md). FR-10.* does not define a per-trip inspection; this flow is a scope extension.
- Related VMMS decision: [vehicle odometer ownership](../0003-operations-odometer-ownership/index.md).
- System-to-system APIs are the only permitted integration boundary. No cross-system database access is in scope.

## Contract

### Flow D: completed-trip odometer evidence

- BMS submits an immutable completed-trip odometer reading for a VMMS vehicle.
- BMS captures the vehicle ID with the mobile submission, preserves it across offline sync, and checks it against the trip-start vehicle snapshot. The trip-start snapshot remains the vehicle identity in Flow D evidence; missing or mismatched identity blocks the handoff.
- VMMS validates the service identity, active vehicle, trip identifier, timestamp, and reading; duplicate delivery is idempotent.
- VMMS stores the reading as pending evidence. It does not update `Vehicle.odometer`, maintenance status, or schedule thresholds on receipt.
- Operations reviews and confirms or dismisses the evidence. Confirmation calls the existing Operations-owned master-odometer update behavior, including its audit and eligible schedule refresh. A reading that is stale, lower than the current master, or otherwise invalid cannot silently lower or replace the master.
- Review states are `PENDING`, `CONFIRMED`, and `DISMISSED`; the authenticated Operations actor and decision time are retained.
- BMS trip identifiers and the minimum evidence needed for review are retained; booking, customer, route, and address details are not copied.

### Flow D end-to-end state handoff

1. BMS owns Driver capture and its post-service record. Mobile saves the assigned VMMS vehicle ID with an offline post-service submission and syncs that saved snapshot, even if the assignment changes before sync. BMS preserves the submitted identity and compares it with the trip-start vehicle snapshot; older clients that omit the field use the current-assignment compatibility fallback. Customer Service finalizes that record before BMS creates Flow D evidence; a pending or returned record is never sent.
2. BMS persists one immutable outbox event per eligible trip and sends it through the approved service API. `202 Accepted` means VMMS durably stored pending evidence, not that Operations reviewed or applied it.
3. VMMS Operations confirms or dismisses the evidence with a reason. Confirmation uses VMMS's canonical odometer update and audit path; dismissal leaves the vehicle master unchanged.
4. BMS records delivery acceptance/failure separately from its finalized post-service state and does not mirror the VMMS decision. Neither system rewrites accepted evidence in place.

The candidate API contract and known reconciliation gaps are recorded in the [shared Flow D workflow](../../../integration/bms-vmms-operational-handoffs.md#flow-d-completed-trip-odometer-evidence). The VMMS receiver now enforces one review per BMS trip as well as event-ID idempotency. BMS trip-ID source, correction/version behavior, and joint contract acceptance remain delivery gates.

### Flow E: utilization-based maintenance suggestions

- BMS submits bounded per-vehicle summaries of completed-trip count/frequency and distance for an explicit period. It does not send passenger/customer, booking, or route details.
- VMMS validates and idempotently stores summaries by vehicle and period, including an explicit revision for corrections.
- VMMS currently displays a review-only projection using the summary's distance divided by inclusive period days, the current VMMS odometer, and pending/due/overdue odometer-based schedule thresholds. Time-based/manual schedules are not projected. This preliminary projection is not an approved service interval policy; owner approval is still required before treating it as an operational recommendation.
- Utilization summaries and suggestions never update the master odometer, create a schedule, change an existing schedule, or trigger a work order automatically.
- Operations decides whether to bring maintenance forward through the existing scheduling workflow. The projection never creates or changes a schedule or odometer automatically. Summary windows, distance meaning, thresholds, and suggestion lifecycle require owner agreement before live cross-system use.

### Flow F: pre-trip inspection defect handoff

- BMS owns and maintains the versioned pre-trip checklist template and presents it to the assigned driver immediately before dispatch. BMS must decide the checklist content and its source; VMMS maintenance work-order templates are not reused. The driver completes the inspection; a dispatcher can view its status but does not attest on the driver's behalf.
- BMS owns the complete answers, driver identity, inspection history, attachments, and trip-dispatch decision. The full checklist is not copied into VMMS.
- If all items pass, BMS records the completed inspection and does not send an event to VMMS. If any item fails, BMS sends an immutable defect event containing stable inspection and trip IDs, the VMMS vehicle ID, checklist version, completion time, and only the failed item codes, agreed severity, and bounded notes. Customer, booking, and route data are excluded.
- BMS retains photos and other attachments. This flow does not transfer files or grant VMMS access to BMS storage.
- VMMS validates the BMS service identity and active vehicle, then stores the report as a pending Operations review. A successful response means durable receipt only; it does not mean the defect was confirmed or repaired.
- Operations may confirm or dismiss each reported defect with a reason. A confirmed defect may be handled through the existing VMMS maintenance workflow; VMMS does not automatically create a schedule or work order, change vehicle status, or update the master odometer.
- A pre-trip odometer, if recorded by BMS, remains BMS data. Flow D continues to cover final completed-trip odometer evidence; a pre-trip reading is not applied as master odometer evidence by this flow.
- BMS's local dispatch policy holds on any failed item and has no exceptional override path; the versioned severity mapping is recorded in the shared handoff document. VMMS receipt or review never changes BMS dispatch readiness. Joint acceptance of the payload, correction flow, and security contract remains pending.
- BMS uses a stable `eventId` for delivery idempotency. Identical retries return the existing review state; reusing an ID with changed content is rejected.

### Flow F TODO checklist

- [x] BMS-local implementation: define the versioned checklist, stable item codes/severity, assigned-vehicle/trip identifiers, and retain the full inspection record in BMS.
- [x] BMS-local implementation: hold dispatch for any failed item; require a passing reinspection and authorized review to clear. VMMS intake/review does not control trip readiness.
- [x] BMS-local implementation: create no event for an all-pass inspection; send one immutable failed-item event through a durable outbox when any item fails. Delivery remains default-off.
- [x] VMMS implementation: validate non-empty identifiers, UTC completion time, the `bms-pretrip-v1` item-code/severity mapping, and unique failed-item codes.
- [x] VMMS implementation: enforce one review per inspection, including when a sender retries the inspection with a different event ID.
- [x] VMMS: keep the report pending until Operations confirms or dismisses it with a reason; do not create maintenance work or change vehicle status automatically.
- [ ] BMS and VMMS: agree how corrected inspections supersede accepted reports; never rewrite accepted evidence.
- [ ] System and shared-auth owners: approve route, service identity, audience, scope, retention, response, retries, limits, and failure visibility.

Detailed BMS/VMMS TODOs and remaining cross-owner gates are recorded in the [shared Flow F workflow](../../../integration/bms-vmms-operational-handoffs.md#flow-f-pre-trip-inspection-defect-handoff). VMMS source enforces the local checklist code/severity mapping, unique failed-item codes, UTC timestamp semantics, one review per inspection, and Operations confirm/dismiss decisions. Runtime verification and the correction/supersession contract remain open.

## Transport and security TODOs

- BMS calls VMMS through the suite gateway using a service token for audience `VMMS`, exact client `bms`, and narrowly scoped integration grants. Candidate scopes and routes are listed in the integration flow; shared-auth grants require owner review.
- BMS sends through a durable outbox with stable event IDs and bounded retries. VMMS atomically persists the idempotency receipt and accepted evidence, summary, or pending inspection-defect review.
- A successful intake response means the item has been durably accepted by VMMS; it does not mean an odometer was applied, a suggestion was approved, or an inspection defect was resolved.
- D, E, and F use stable `eventId` values for delivery idempotency. Same-ID/same-body retries return the existing intake state; same-ID/changed-body requests conflict. Flow E corrections use the agreed summary revision rule.
- All requests are system-to-system API calls. No cross-system database access, user-token substitution, client-selected VMMS actor, arbitrary file URL, or copied BMS operational data is allowed.
- Failures are explicit: malformed or hard-invalid payloads are not retried indefinitely; transient auth/network/service errors follow the documented retry policy; reusing an idempotency ID with changed content returns conflict.

## Acceptance criteria

1. A BMS trip reading is stored as pending evidence and never changes the VMMS master odometer until Operations confirms it.
2. Confirmation uses the existing Operations authorization, vehicle audit, odometer validation, and maintenance-schedule refresh behavior; stale/lower readings cannot silently overwrite the master.
3. A confirmed reading follows the approved Flow D payload bounds: a stable UUID event ID, approved BMS trip identifier, assigned VMMS vehicle UUID, positive whole-number kilometres, and authoritative trip completion time.
4. A second event ID for the same trip cannot create a second Flow D review record; a post-acceptance correction uses an approved version/correction contract.
5. Utilization summaries are scoped to a VMMS vehicle and period, versioned/idempotent, and contain only the agreed aggregates.
6. Utilization suggestions explain their evidence, follow the approved VMMS policy, and do not mutate vehicle, schedule, or work-order state without an Operations action.
7. The assigned BMS driver completes and attests to the versioned pre-trip checklist; BMS retains the full inspection, actor identity, and attachments.
8. Passing inspections remain in BMS. Failed inspections send only the agreed failed-item evidence to VMMS; customer, booking, route, and attachment data are not copied.
9. VMMS validates the exact BMS service identity, stores failed-item reports idempotently as pending Operations review, and returns a durable-acceptance response.
10. Operations can confirm or dismiss a reported defect with an audit reason; confirmation does not automatically create a schedule/work order or change vehicle status.
11. BMS remains the authority for trip dispatch readiness. Its current local policy holds on any failed item and has no exceptional override path; VMMS receipt and review do not decide readiness. Joint runtime acceptance remains pending.
12. Pre-trip odometer values do not update `Vehicle.odometer`; completed-trip odometer evidence continues through Flow D.
13. Retries, duplicate IDs, changed payloads, unknown/inactive vehicles, malformed findings, and partial failures have explicit outcomes.
14. Existing manual fuel entry, Operations odometer ownership, maintenance workflow, audit behavior, and reports remain compatible; no BMS fuel-purchase handoff is included.
15. Flow F rejects duplicate inspection submissions even when the sender uses a second event ID, and corrections follow an approved inspection-version/supersession contract.

## Data and API impact

- Add VMMS service-only receivers and durable idempotency receipts for the three handoffs.
- Add an Operations review record and decision path for BMS-reported pre-trip defects. Do not copy complete inspections or attachments into VMMS.
- Add a utilization-summary and suggestion path; preserve the distinction between BMS trip aggregates and VMMS master-odometer audit history.
- Add migration-backed source/event/trip/inspection identifiers, failed-item evidence, review states, and decision audit data where needed.
- Do not apply migrations, add shared-auth grants, or change gateway routes as part of this proposal.

## Implementation gates

- BMS and VMMS must agree stable identifiers, correction/version rules, retention, payload bounds, exact route and response shapes.
- The VMMS utilization policy, thresholds, suggestion lifecycle, and Operations presentation must be defined before suggestions are enabled.
- BMS and VMMS must agree checklist ownership, template versioning, failure codes/severity, dispatch blocking and override rules, retention, and the minimum defect payload.
- BMS and VMMS must approve the Operations review lifecycle and authenticated service scopes with the shared-auth owner.
- Delivery retries use 30 seconds with exponential backoff capped at one hour, fail after 24 hours, and may be restarted by a BMS Admin. Rate limits and failure notifications must be agreed before implementation.
- Attachment viewing is out of scope. Any future viewer requires a separately authenticated BMS read API; this contract does not authorize one.

## Affected systems

- BMS: driver-facing pre-trip checklist, trip readiness decision, full inspection record, stable defect event IDs, durable outbox, and agreed utilization summaries.
- `welinc-backend-vmms`: authenticated receivers, idempotency, odometer evidence/review, utilization summaries, and pending inspection-defect review.
- `welinc-web-vmms`: Operations review and suggestion surfaces, including pre-trip defect review.
- VMMS analytics/report consumers: only if required to display approved BMS-derived data, without becoming an authority. No mobile change is currently in scope.
- Shared auth/gateway: proposed scopes/routes only after review and approval.

## Delivery status

The user authorized VMMS-side implementation on 2026-12-05. VMMS receiver source now validates D/F source identifiers and timestamps, deduplicates D by trip and F by inspection under transaction locks, and checks F findings against `bms-pretrip-v1`. These source changes have not been runtime-verified in this batch. BMS delivery remains default-off; exact partner contract acceptance, shared-auth scopes, and integrated runtime acceptance remain pending. BMS's local trip-readiness rule holds on any failed item with no exceptional override; joint operational acceptance remains pending. No BMS, shared-auth, or gateway changes are authorized by this VMMS approval. The shared flow is recorded in [the integration guide](../../../integration/bms-vmms-operational-handoffs.md).
