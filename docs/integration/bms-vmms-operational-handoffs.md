# BMS–VMMMS operational handoffs

BMS owns trips, dispatch, and driver activity; VMMMS owns vehicle master odometers and maintenance plans. These one-way workflows let BMS provide operational evidence without writing VMMMS data directly. The VMMMS-owned design contract is [spec 0031](../specs/vmms/0031-bms-vmms-operational-handoffs/index.md). This document records candidate contract details, TODOs, and current implementation status. BMS-local Flow D capture, CS gating, immutable outbox, sender, monitoring surface, and Admin retry are implemented; VMMMS receiver/review code exists locally. Flow E now shows a review-only projection from the summary period average, current VMMMS odometer, and open odometer schedule thresholds. Flow F.1's severity mapping is approved and its local outbox has been exercised. VMMMS has also implemented the Flow F.2 receiver/review source locally; BMS post-trip capture and delivery remain unimplemented. Flow D contract and access approval were confirmed by the user. On 2026-12-11 the local stack delivered two Flow D events (HTTP 202) and the local VMMMS stored both as pending review. On 2026-12-20, in staging (pull request #332 enabled the flag), a Driver submission with a linked pre-trip was finalized by CS and showed `DELIVERED` in Admin (1 attempt, HTTP 202); VMMMS Operations showed it as pending Completed trip odometer evidence, and its Apply action was disabled for a reading below the master odometer. A record with no linked pre-trip showed `BLOCKED` (no request sent) and CS finalization still succeeded. Applying a valid higher reading, the changed-body 409, device acceptance, and full joint acceptance remain unverified.

Three flows are covered:

- **D. Trip odometer evidence** — BMS → VMMMS; Operations reviews before the master odometer changes.
- **E. Utilization summaries** — BMS → VMMMS; VMMMS presents suggestions and Operations decides whether to adjust maintenance.
- **F. Defect handoffs** — BMS → VMMMS; F.1 covers pre-trip inspection defects and F.2 covers post-trip inspection defects. Failed-item evidence enters VMMMS for Operations review.

Flow F.1 uses a BMS-owned, versioned pre-trip template presented from within the BMS trip workflow. Flow F.2 is a separate BMS-owned, versioned post-trip inspection completed after a trip is recorded as completed. Neither checklist comes from VMMMS maintenance work-order templates. The current text-only pre-trip checklist and its failed-inspection policy were approved for local and staging capstone testing on 2026-12-08. VMMMS has implemented the Flow F.2 intake and review source. The BMS and VMMMS owners approved the post-trip trigger (the Driver's post-service submission), the vehicle-level next-trip hold, reinspection by a passing pre-trip inspection plus authorized clearance, and reuse of the pre-trip item codes (reported 2026-12-20); spec 0085 records them. The BMS half is not implemented; shared-auth approval of the shared scope and the correction/supersession rule remain pending.

## Feasibility

| Flow | Current implementation status | Remaining before end-to-end acceptance |
|---|---|---|---|
| D. Trip odometer | BMS capture, CS finalization gate, linked trip/vehicle lookup, immutable outbox, sender/retry worker, Admin status/retry surface, and VMMMS intake/review paths are implemented locally. The approved D-only Auth seed and the staging flag are in effect in staging, as shown by the 2026-12-20 delivery. | Remaining staging checks: apply a valid higher reading as Operations and confirm the master odometer and audit; changed-body 409; device acceptance; then complete joint runtime acceptance. |
| E. Utilization | BMS has a local bounded summary producer, revision/outbox persistence, default-off sender/retry worker, Operations generation/retry controls, and Admin read-only status visibility. VMMMS accepts/persists revisions and shows a review-only estimate against open odometer schedules. It never changes the master odometer or schedule. On 2026-12-20 in staging, Operations generated a December summary for DAK 2917 (14 trips, 601.653 km route estimate); the BMS outbox showed `DELIVERED` with 1 attempt and a 202 response, and VMMMS showed it received, with a review-only projection ("about 37 days away") and a note that confirming changes no odometer, schedule, or work order. The staging service already had delivery enabled while the staging parameters file still said off; a pull request makes the file match. | Approve the period/distance/revision contract and projection policy; verify a second generation creates revision 2 without a duplicate suggestion and that the master odometer and schedules stay unchanged. |
| F.1 Pre-trip defects | BMS inspection capture, trip-readiness hold, review, and trip-start gates are implemented. The approved versioned severity mapping, durable outbox, authenticated sender, retry policy, and Admin retry path are implemented. On 2026-12-20 in staging (flag enabled by pull request #337), a failed pre-trip inspection (tires, CRITICAL) put the trip on hold in BMS and was delivered (`DELIVERED` per the tester); VMMMS Operations showed it as a pending Pre-trip inspection defect with checklist version `bms-pretrip-v1`, the failed item code and severity, and received about two seconds after the inspection. An all-pass inspection sent nothing to VMMMS (tester report). VMMMS intake and review-only handling are implemented. | Not yet checked in staging: VMMMS confirm/dismiss leaving the BMS hold unchanged, BMS clearance after a passing reinspection, the changed-body 409 and second-event-ID checks, and correction/supersession. Attachment support remains optional and unimplemented. |
| F.2 Post-trip defects | The four design decisions are approved and specified in [BMS spec 0085](../specs/bms/0085-post-trip-inspection-vmms-defect-handoff/index.md); the VMMMS receiver and review are in VMMMS source. BMS does not yet capture a post-trip inspection or hold the next trip on a post-trip failure; no post-trip event is sent to VMMMS. | Build the BMS half (inspection, vehicle hold, outbox, sender, mobile and web); get shared-auth and correction/supersession approval; deploy both sides; verify the distinct endpoint, next-trip hold, and Operations review in authorized joint acceptance before enabling delivery. |

These are API integrations, not shared-database access. All three are BMS-to-VMMMS only; VMMMS remains authoritative for its records and workflows.

## BMS checklist

- [x] Capture the driver's closing odometer in BMS Mobile's post-service form, save it with the post-service record, sync it to BMS, and show it to Customer Service for review. BMS-local implementation is documented in [BMS spec 0053](../specs/bms/0053-post-service-odometer-vmms-handoff/index.md); source review confirms the mobile, backend, and web paths. Device/runtime acceptance remains pending.
- [x] For new Driver submissions with a VMMMS vehicle assignment, Mobile persists the submission-time vehicle ID for offline sync; BMS preserves it and records a server-received timestamp separately from mobile `submittedAt`. Flow D reuses the trip ID on the pre-trip inspection linked from the recorded trip start and compares that trip-start vehicle snapshot with the submitted vehicle ID. Older requests omitting the field use the current-assignment compatibility fallback.
- [x] BMS accepts the D–F payload, stable identifiers, correction/version behavior, and field ownership contract.
- [x] After Customer Service finalizes a new eligible Driver submission, create one immutable D event in the same transaction. The candidate event is retained even when blocked; a decimal/zero reading blocks Flow D only and does not change BMS acceptance or prevent CS finalization. Mobile sync to BMS does not deliver the event to VMMMS.
- [x] Implement the candidate authenticated sender, durable delivery outcomes, retry policy, and Admin status/retry surface. `BMS_VMMS_FLOW_D_ENABLED` defaults to `false`; while disabled, valid candidate events remain `BLOCKED` with `FLOW_D_DELIVERY_DISABLED`. This does not authorize or enable cross-system delivery.
- [x] Implement a BMS-local bounded E summary producer, durable outbox, authenticated sender, retry tracking, and Operations generation/retry with Admin read-only status. `BMS_VMMS_FLOW_E_ENABLED` defaults to `false`. The proposed period/distance/revision contract still requires owner approval before delivery is enabled.
- [x] Define and maintain the versioned pre-trip checklist within BMS; the current text-only version is approved for local and staging capstone testing and defaults to `ACTIVE`, with an explicit `DRAFT` override. Do not reuse VMMMS maintenance work-order templates. Photo/attachment capture is not implemented.
- [x] Apply the BMS-approved local policy: any failed item holds trip readiness; clearance requires a passing reinspection and an authorized review with a reason. Keep the job order active and assigned; do not infer readiness from VMMMS response status.
- [x] Agree a versioned item-code severity mapping for `bms-pretrip-v1`: critical for tires, wheels, brakes, steering, visible fluid leaks, and fuel/exhaust warnings; high for the remaining items; low is unused. Severity does not relax BMS's hold policy.
- [x] Persist a BMS-owned opaque trip ID on inspections and transactionally create one outbox event for each failed inspection. Events contain only event/inspection/trip IDs, assigned VMMMS vehicle ID, checklist version, completion time, and failed item codes, severities, and bounded notes.
- [x] Implement the authenticated sender, durable delivery outcomes, retry policy, and Admin retry path. `BMS_VMMS_FLOW_F_ENABLED` defaults to `false`; enable it only in an authorized environment after route and service-scope approval. Flow E has its own sender and feature flag.
- [x] Verify locally that a newly submitted failed inspection creates one outbox row with status `BLOCKED` and reason `FLOW_F_DELIVERY_DISABLED`; delivery remains off.
- [ ] Flow F.2: require a distinct post-trip inspection after each completed trip, retain the full BMS audit, and create no VMMMS event for an all-pass result.
- [ ] Flow F.2: on a failed post-trip inspection, keep the completed trip unchanged and hold the vehicle from starting another trip until a passing reinspection and authorized BMS clearance with a reason.
- [ ] Flow F.2: create one immutable failed-item event per inspection and deliver only after the distinct route, shared scope, payload, and cross-system behavior are approved and deployed.
- [x] Expose Flow D outbox status and `blockReason` in Admin-only BMS post-service details. The CS API omits handoff details. Admin can retry only a `FAILED` delivery and only when Flow D is enabled; a blocked event is not a retry candidate.
- [ ] Obtain BMS/VMMMS and shared-auth owner approval for the receiver contract and scopes before enabling cross-system delivery.
- [ ] Run the joint acceptance scenarios in [When you can test](#when-you-can-test) after both systems are implemented.

## VMMMS checklist

- [x] Local receiver code checks audience `VMMS`, exact client ID `bms`, and the candidate per-flow scope. Actual shared-auth grants and deployed gateway access are still pending.
- [x] Store D as pending evidence and provide an Operations review action; confirmation uses the existing master-odometer path so audit and schedule recalculation remain canonical. Runtime behavior remains unverified.
- [x] Store E as BMS-source summaries with revisions and show a non-mutating maintenance projection in Operations review. The projection divides the period distance by inclusive period days, compares the resulting average daily km with the current VMMMS odometer and pending/due/overdue odometer-based schedule thresholds, and estimates days remaining. Time-based/manual schedules are not projected. No schedule or odometer is changed automatically.
- [x] Store F failed-item evidence as pending Operations review. Decisions do not automatically create a schedule/work order or change vehicle status.
- [x] Flow F.2 VMMMS source: add a distinct post-trip receiver and Operations review path. It stores failed-item evidence as Pending review, requires a decision reason, deduplicates event and inspection IDs, and does not change VMMMS maintenance or BMS dispatch state. Local backend/web checks pass; the candidate shared-auth grant and joint runtime acceptance remain pending.
- [x] Preserve event idempotency and source metadata transactionally; do not accept a VMMMS user ID from BMS.
- [x] Source review: confirmed D decisions use VMMMS's existing odometer application path; the handoff code does not write fuel or report data.
- [ ] Regression-test manual odometer updates, manual fuel entry, reports, schedule create/edit, and work-order workflows in an authorized migrated environment. Source review does not establish runtime compatibility.
- [x] Keep the handoff API independent of BMS database access and attachment retrieval; attachments remain in BMS.

## Shared-auth/gateway checklist

- [ ] Approve candidate client `bms`, audience `VMMS`, and the flow-specific scopes below with both system owners and shared-auth owner. VMMMS receiver source checks are not a grant.
- [x] Add the candidate D/E/F VMMMS scopes and `fleet.trip-eligibility.read` to the Auth seed for client `bms`; the staging parameters enable the D/E/F senders. These source changes do not activate staging by themselves.
- [ ] Apply the Auth client seed in staging before applying the BMS staging settings; then verify the exact gateway route and scopes in the authorized environment.
- [ ] Verify wrong client, audience, token use, or missing scope is denied in the authorized integrated environment.

## How calls and retries work

Use the established service-to-service pattern in [repair integration](repair-integration.md#how-every-call-works): client-credentials service token, VMMMS audience, gateway address, and receiver checks for audience, scope, and exact client ID. No user JWT may impersonate BMS.

The following is proposed shared delivery behavior, based on [BMS with VMMMS](bms-vmms-integration.md#the-retry-rule). BMS Flow D, E and F implement the listed retry policy behind separate feature flags that default off. VMMMS has local receiver, review, and E projection code; shared grants and runtime acceptance remain pending.

| Response | Sender behavior |
|---|---|
| 2xx | Mark delivered and retain the result |
| 401, 403, 408, 429, 5xx, network error, or 5-second timeout | Retry after 30 seconds, doubling up to a 1-hour maximum; stop after 24 hours |
| Other 4xx | Mark failed and surface the response to an Admin; do not retry an invalid message forever |
| Duplicate D/E/F.1/F.2 event ID with identical body | Return the existing intake state as a duplicate |
| Same idempotency ID with different body | Return 409; require the agreed correction flow |

A failed delivery should be exposed to a BMS Admin for manual retry; retry restarts the 24-hour window. Rate and payload limits remain to be agreed. VMMMS receiver code stores idempotency records with accepted handoff state transactionally, but this has not been jointly runtime-verified.

## Candidate routes and grants to approve

| Flow | Caller → receiver | Proposed VMMMS route | Candidate scope | Current status |
|---|---|---|---|---|
| D | BMS → VMMMS | `POST /vmms/integrations/bms/trip-odometer-readings` | `vehicle.odometer.evidence.write` | Contract/access approval reported; delivered locally 2026-12-11 and in staging 2026-12-20 (202, pending review in VMMMS); valid-reading apply, 409, device and full joint acceptance still pending |
| E | BMS → VMMMS | `POST /vmms/integrations/bms/utilization-summaries` | `maintenance.utilization.write` | BMS producer/outbox/sender and manual Admin UI/API are deployed; delivered to VMMMS in staging 2026-12-20 (202, received and projected); BMS proposes monthly periods and route-estimated distance; joint contract approval, projection policy, revision behavior, scheduled automation, and full acceptance remain pending |
| F.1 | BMS → VMMMS | `POST /vmms/integrations/bms/pre-trip-inspections` | `maintenance.inspection-defect.write` | Delivered in staging 2026-12-20 (pending review in VMMMS); remaining confirm/dismiss, clearance independence, 409, supersession and owner-approval checks pending |
| F.2 | BMS → VMMMS | `POST /vmms/integrations/bms/post-trip-inspections` | `maintenance.inspection-defect.write` | Decisions approved by the BMS and VMMMS owners ([root spec 0021](../specs/_root/0021-bms-vmms-post-trip-defect-handoff/index.md), [BMS spec 0085](../specs/bms/0085-post-trip-inspection-vmms-defect-handoff/index.md)); VMMMS receiver exists in source; BMS sender and joint acceptance are not implemented |

Candidate names are not auth grants. Shared-auth and both system owners must approve exact names and scopes.

TODO: finalize the D/E/F success response contract. The current candidate is `202 Accepted`: D returns its review ID with `PENDING`, E returns the summary ID and accepted revision, and F.1/F.2 return their inspection-defect review ID with a pending state. A 2xx response means VMMMS durably accepted the message, not that Operations applied an odometer, approved a suggestion, resolved a defect, or changed trip readiness. D/E/F.1/F.2 use stable `eventId` values for delivery idempotency; Flow E corrections use its agreed summary revision. Identical retries return the existing intake state; reused IDs with changed bodies receive 409. Invalid payloads receive an explicit 4xx.

## Flow D: completed-trip odometer evidence

1. **BMS capture:** the Driver enters the closing odometer on the mobile post-service form. On submission, Mobile saves both the odometer and the currently assigned VMMMS vehicle ID with the record in local SQLite. Offline sync uploads those saved values; a later assignment change does not replace the submission-time vehicle ID. BMS preserves a supplied vehicle ID, records its own receipt timestamp, and compares the submitted ID to the trip-start snapshot. Requests from older clients that omit the vehicle field retain the current-assignment fallback. This local sync does not send an event to VMMMS.
2. **BMS Customer Service decision:** Customer Service reviews the submitted value with its trip/vehicle context. A returned record stays in BMS; the Driver corrects and resubmits it. Finalization of a new Driver submission with a VMMMS vehicle assignment creates a Flow D candidate; only a whole-kilometre reading from 1 through 2,147,483,647 and matching trip context can be sent. CS finalization is a BMS decision, not VMMMS approval.
3. **BMS event creation and delivery (implemented locally; disabled by default):** BMS creates one immutable event for a new eligible Driver submission and persists it in a durable outbox in the same transaction as CS finalization. The sender retries transient failures and records permanent failures for BMS follow-up. A successful 2xx marks delivery accepted only; it does not change BMS finalization or imply a VMMMS decision. `BMS_VMMS_FLOW_D_ENABLED=false` by default; do not enable until contract and shared-auth approval.
4. **VMMMS intake (implemented locally; contract approval pending):** the service receiver authenticates BMS, validates the active VMMMS vehicle and payload, and stores the evidence as **Pending Operations review**. Receipt does not update `Vehicle.odometer`, schedule state, or vehicle status. Migration, grant, gateway and integrated runtime acceptance remain pending.
5. **VMMMS Operations decision:** Operations confirms or dismisses pending evidence with a reason. Confirmation uses the existing master-odometer path, including its audit and eligible schedule refresh. A stale/lower reading or inactive vehicle cannot change the master. Dismissal leaves the master unchanged. Runtime behavior remains unverified.
6. **Correction and replay:** before VMMMS accepts an event, a returned BMS record may be corrected and finalized through the existing BMS workflow. After acceptance, BMS must retry the same event ID only with the identical body; a changed body is a conflict, not a correction. A post-acceptance correction needs a separately agreed version/correction flow.

### Flow D reconciliation decisions and open gates

| Topic | Reconciled workflow | Status |
|---|---|---|
| Finalization gate | BMS Customer Service finalizes the post-service record before event creation. BMS and VMMMS review remain separate decisions. | Agreed in the BMS proposal; confirm with both owners |
| Vehicle identity | Mobile persists the assigned VMMMS vehicle ID with the offline submission and syncs that saved value. BMS preserves it and compares it to the vehicle snapshot recorded when the linked pre-trip was started. Use the trip-start snapshot in the event; block on missing or mismatched context. Older clients that omit the field use the current-assignment fallback. | Implemented locally and covered by mobile/backend tests; identity semantics still need owner approval |
| Trip and event identity | Reuse `PreTripInspection.tripId` through its `PreTripStart.inspectionId` link. Persist a stable UUID event ID and enforce one outbox row per booking and trip. | Implemented locally; confirm one-trip-per-booking and contract identity with owners |
| Reading precision | Preserve existing BMS acceptance, including zero and up to two decimal places. Flow D alone requires an integer from 1 through 2,147,483,647 km, matching the current VMMMS receiver DTO; invalid values are retained in BMS and the handoff is blocked without rounding or preventing CS finalization. | BMS sender aligned with current VMMMS receiver bound; owner approval and runtime acceptance remain pending |
| Completion time | Populate `completedAt` from the mobile driver's `submittedAt`; separately retain the time BMS received the submission. Offline sync can delay receipt, so this is a driver-reported submission time, not server-observed trip completion. | Implemented locally per BMS decision; confirm VMMMS accepts this meaning |
| Accepted response | VMMMS returns `202 Accepted` only after durable intake; BMS records delivery acceptance, while VMMMS keeps the evidence pending Operations review. | Proposed; contract approval pending |
| Authentication | BMS uses a service token for audience `VMMS`, client `bms`, and a narrowly scoped Flow D permission. | Candidate only; shared-auth and gateway approval pending |
| Corrections | Same event ID and same body is an idempotent retry; same event ID with changed body receives `409`. Any correction after acceptance requires a new, jointly approved version/correction contract. | Proposed; owner approval pending |

The BMS candidate sender validates UUID event/trip/vehicle IDs, an `odometerKm` from 1 through 2,147,483,647, and a UTC ISO `completedAt`. The outbox stores the mobile `submittedAt` as `completedAt`, while `reportedOdometerReceivedAt` remains a separate BMS timestamp. Mobile-to-BMS sync carries the submission-time vehicle snapshot; this value is compared with, but does not replace, the trip-start vehicle ID used in the Flow D event. Mobile serializer and backend submission tests cover normal sync, reassignment while offline, explicit `null`, legacy requests, and receipt-time distinction. Device-level and joint runtime acceptance remain pending. The VMMMS receiver and candidate route/scope are not an approved deployed contract. Keep these details provisional until BMS, VMMMS, and shared-auth owners approve them. Do not enable cross-system delivery or describe the candidate scope as an active grant before that approval.

Proposed payload:

```ts
{
  eventId: string;          // UUID, stable delivery id
  tripId: string;           // trip ID from the pre-trip inspection linked to the recorded trip start
  vmmsVehicleId: string;    // UUID snapshot recorded at trip start (must match submitted identity)
  odometerKm: number;       // integer km from 1 through 2,147,483,647; no silent rounding
  completedAt: string;      // mobile driver's submittedAt in UTC ISO-8601; not server-observed completion
}
```

One final reading per trip is the initial proposal. A correction after submission needs an explicit version/correction contract; do not treat a changed retry body as a correction. The VMMMS review record retains only the agreed trip ID, vehicle ID, reading, completion time, source/event ID, status, and Operations decision metadata.

### Flow D outbox operations

The Admin Post-Service details show the outbox status, `blockReason`, attempt count, last HTTP status/error, and delivery time. BMS Admin owns monitoring and escalation; CS owns the post-service record and its finalization.

| Status/reason | BMS action |
|---|---|
| `BLOCKED` / `FLOW_D_DELIVERY_DISABLED` | Expected while the feature flag is off; no VMMMS request was made. Do not retry. Keep delivery disabled until contract, route, and scope approval. |
| `PENDING` | Sender retries transient errors automatically with backoff for up to 24 hours. Monitor; escalate if it remains pending beyond the retry window. |
| `DELIVERED` | VMMMS accepted the request; this is not Operations approval or proof the master odometer changed. |
| `FAILED` | Admin may use **Retry VMMMS odometer delivery** when the feature flag is enabled; retry restarts the retry window with the same event ID/body. |
| `BLOCKED` with another reason | Not retryable. Review the reason and escalate to BMS operations/engineering; do not edit the immutable event or manually mark it delivered. |

Important block reasons include `INVALID_ODOMETER_READING`, `MISSING_DRIVER_SUBMIT_TIME`, `TRIP_CONTEXT_MISSING`, `DISPATCH_CONTEXT_UNAVAILABLE`, `SUBMISSION_VEHICLE_MISSING`, `TRIP_VEHICLE_MISMATCH`, and `INVALID_OR_INCOMPLETE_PAYLOAD`. The original BMS reading remains available for staff review. A blocked Flow D handoff does not undo the post-service record or CS finalization.

## Flow E: utilization-based maintenance suggestions

1. **Implemented locally in BMS:** produce a bounded aggregate for a VMMMS vehicle and a full calendar-month period in Asia/Manila. Eligible completed trips are selected by the Driver-submitted `submittedAt` timestamp and finalized BMS status. The BMS proposal uses the route service's estimated distance, captured once per trip/vehicle when first included in a summary and reused for later revisions. It is an estimate, not actual distance driven.
2. BMS will send trip frequency and total distance aggregates with a stable summary identity and revision, without customer, booking, route or driver data.
3. **Implemented locally in VMMMS:** validate and store summary revisions; show the period, distance, trip count, and a computed estimate against the current odometer and pending/due/overdue odometer-based schedule thresholds.
4. The estimate uses `totalDistanceKm / inclusive calendar-period days` as average daily utilization, then estimates days to each future schedule threshold. It is explicitly advisory: Operations reviews the source and can use the existing schedule workflow to make a separate change. No automatic schedule or odometer mutation occurs. No projection is shown for a time-based/manual trigger or a schedule without a usable future odometer threshold.
5. Once available, Operations can use the existing schedule create/edit workflow if a change is warranted. Dismissing or snoozing a suggestion must not modify a schedule.

Proposed payload:

```ts
{
  eventId: string;
  summaryId: string;        // stable BMS identity for vehicle + period
  revision: number;         // higher revision corrects the same period
  vmmsVehicleId: string;
  periodStart: string;      // YYYY-MM-DD, Asia/Manila
  periodEnd: string;        // YYYY-MM-DD, inclusive
  completedTripCount: number;
  totalDistanceKm: number;
  generatedAt: string;      // UTC ISO-8601
}
```

The BMS proposal defines each period as a complete Asia/Manila calendar month, with inclusive `periodEnd`. `periodStart` and `periodEnd` identify the month; trips are included by Driver-submitted `submittedAt` (reported completion time), not booking service date or BMS receipt time. Late CS finalization remains assigned to the Driver-submitted month and creates a higher revision if the aggregate changes. BMS proposes monotonically increasing revisions; VMMMS should treat a higher revision as current and reject or safely ignore an older one. An empty month may produce a zero-count, zero-distance summary, but should not create a VMMMS suggestion. BMS limits one generated period to 1,000 completed trips and a total distance no greater than `2,147,483,647` km, matching the current VMMMS receiver DTO.

No individual trip, booking, customer, route, or driver data is needed. The utilization summary is not a master odometer reading and must not be added to `Vehicle.odometer` or `VehicleAuditLog` as if Operations entered it. These are BMS proposals; VMMMS owners must approve the timestamp, distance meaning, revision behavior, retention, payload bounds, suggestion thresholds/lifecycle, and response semantics before delivery is enabled. The distance snapshot is first captured at summary generation using the then-current booking locations; it does not guarantee a route frozen at dispatch. The BMS Operations generation/retry API and web controls, plus Admin read-only status view, exist locally; scheduled automation is not implemented.

## Flow F.1: pre-trip inspection defect handoff

The BMS-local inspection and trip-readiness behavior is implemented. The checklist now defaults to `ACTIVE`, with an explicit `DRAFT` override; staging will use this behavior after the updated backend deploys. The BMS owner approved the current text-only checklist and failed-inspection policy for local and staging capstone testing on 2026-12-08. VMMMS receiver details and remaining receiver work are in [VMMMS spec 0031](../specs/vmms/0031-bms-vmms-operational-handoffs/index.md).

1. **BMS inspection (implemented; active by default):** before dispatch, the assigned Driver completes a versioned checklist for the assigned vehicle and job order. BMS stores the complete answers, actor, and completion time. The checklist defaults to `ACTIVE`; setting `BMS_PRE_TRIP_CHECKLIST_STATUS=DRAFT` explicitly disables it. Photo/attachment capture is not implemented.
2. **BMS dispatch decision and Customer Service handoff (implemented and locally tested):** all-pass inspections remain in BMS and produce no VMMMS event. Any failed item creates a separate trip-readiness hold, leaves the job order active and assigned, and blocks trip start. Clearance requires a passing reinspection for the currently assigned vehicle plus an authorized BMS reviewer and reason. If Operations confirms no suitable replacement vehicle is available, BMS marks the booking **Needs Reschedule**, sends a deduplicated internal Customer Service notification linked to that booking's rescheduling form, and requires Admin approval for a date change. The handoff does not email the customer or clear the trip-readiness hold; customer contact follows Admin approval. No exceptional hold override path is enabled. The VMMMS response never decides whether a trip can depart.
3. **BMS event and delivery (implemented locally; disabled by default):** for an inspection with failures, BMS transactionally creates one durable event per inspection. It includes a BMS-generated opaque trip ID, event/inspection IDs, assigned VMMMS vehicle ID, checklist version, completion time, and failed item codes, approved severities, and bounded notes. It excludes customer, booking, route, driver identity, full checklist answers, and attachment content. The local smoke test confirmed an event is stored as `BLOCKED` with `FLOW_F_DELIVERY_DISABLED`. The authenticated sender and retry worker run only when `BMS_VMMS_FLOW_F_ENABLED=true`; a 2xx response records delivery acceptance only.
4. **VMMMS intake (implemented locally; contract approval pending):** the service receiver authenticates BMS, validates the VMMMS vehicle and payload, and stores the report as **Pending Operations review**. `202 Accepted` means durable receipt only; it does not resolve the defect, create a work order, change vehicle status, or determine trip readiness.
5. **VMMMS Operations review:** Operations confirms or dismisses a pending report with a reason. A confirmed report is evidence for Operations to use the existing maintenance workflow when appropriate; the handoff itself does not change maintenance or dispatch state. No review-decision callback to BMS is defined.
6. **Correction and replay:** identical retries reuse the same event ID and body. Changed content under the same ID conflicts. A corrected inspection after VMMMS acceptance needs an agreed new inspection/version and supersession rule; it must not overwrite accepted evidence.
7. Pre-trip odometer and any future photos remain outside this handoff. Flow D handles completed-trip odometer evidence. No attachment upload is implemented, and VMMMS does not fetch BMS files or follow caller-provided URLs.

### Flow F.1 TODOs

- [x] BMS: define and maintain the pre-trip checklist in the BMS trip workflow, with stable item codes, versioning, and assigned-vehicle/job-order binding. The current checklist is approved for local and staging testing and active by default; VMMMS work-order templates are not the source.
- [x] BMS: retain the full text inspection, driver identity, answers, and audit history. Send no event when every item passes. Attachment capture is not implemented.
- [x] BMS: apply the approved local hold policy for any failed item; keep the job order active, block trip start, and require a passing reinspection plus authorized clearance with a reason. No exceptional override path is enabled.
- [x] BMS: hand off a no-replacement failed-inspection case to Customer Service as **Needs Reschedule**, link the internal notification to the exact booking form, and require Admin approval without emailing the customer before approval. Locally tested; this does not depend on or send a VMMMS event.
- [x] BMS/VMMMS: agree the versioned failed-item severity mapping. The initial mapping uses `CRITICAL` for tire, wheel, brake, steering, visible leak, and fuel/exhaust failures; `HIGH` for the other checklist items; `LOW` is unused. Every failure still holds trip readiness in BMS.
- [x] BMS: create one durable immutable outbox event per failed inspection with only event/inspection/trip IDs, VMMMS vehicle UUID, checklist version, completion time, and failed item code/severity/bounded note.
- [x] BMS: implement authenticated delivery, retry/outcome tracking, and Admin retry. Delivery remains disabled by default and must not be enabled until the exact route, service identity, audience, and scope are approved and deployed.
- [x] BMS: verify locally that a new failed inspection produces one blocked outbox event while delivery is disabled.
- [ ] BMS: apply the migration and deploy the updated dispatch service to authorized staging; verify checklist, hold, and handoff behavior there while delivery remains disabled.
- [x] VMMMS: enforce bounded non-empty identifiers, UTC completion time, checklist-version code/severity membership, unique failed item codes, and one review per inspection even if a retry uses another event ID. The post-trip route accepts only codes using the existing mapping with identical meaning.
- [x] VMMMS: keep intake as pending evidence; require an Operations reason for confirm/dismiss; do not automatically change dispatch readiness, vehicle status, odometer, schedule, or work order.
- [ ] BMS and VMMMS: agree correction/supersession behavior for a changed inspection after VMMMS acceptance. Never mutate accepted evidence in place.
- [ ] Both system owners and shared-auth/gateway owners: approve the exact payload, route, service identity, audience, scope, retention, response, retry timing, limits, and failure visibility before enabling delivery.

The BMS sender validates the event shape and bounds before sending, including required UUID identifiers, UTC-formatted completion time, failed-item count and note/code lengths, allowed severities, unique item codes, and rejection of unexpected fields. BMS applies the approved `bms-pretrip-v1` code-to-severity mapping when it creates the event. VMMMS source now validates the pre-trip identifiers and UTC timestamp, checklist-version code/severity membership, unique failed-item codes, and one review per `inspectionId`; the post-trip route applies the same pattern to its distinct checklist version. Local source checks pass. Partner approval, correction/supersession rules, shared-auth grants, and integrated acceptance remain pending before delivery can be enabled.

Payload fields to finalize:

```ts
{
  eventId: string;          // UUID, stable delivery id
  inspectionId: string;     // BMS-owned inspection id
  tripId: string;           // BMS-owned trip id
  vmmsVehicleId: string;    // VMMMS vehicle UUID
  checklistVersion: string;
  completedAt: string;      // inspection completion instant in UTC ISO-8601
  failedItems: Array<{
    itemCode: string;       // stable code from the checklist version
    severity: 'LOW' | 'HIGH' | 'CRITICAL'; // approved versioned BMS mapping; LOW is currently unused
    note?: string;          // bounded, no customer or route details
  }>;
}
```

The event contains no driver identity: BMS retains the actor audit, while VMMMS records the BMS service as its source. BMS and VMMMS owners agreed the initial mapping: `CRITICAL` for tire, wheel, brake, steering, visible leak, and fuel/exhaust failures; `HIGH` for the other checklist items; `LOW` is unused. Severity does not relax BMS's hold policy. The current BMS policy holds on any failed item and has no exceptional override path; the initial flow does not transfer inspection photos or pre-trip odometer readings.

## Flow F.2: post-trip inspection defect handoff

Flow F.2 adds the post-trip half of the daily vehicle inspection routine. It is a separate inspection from Flow F.1 and remains a BMS-owned checklist; it does not reuse VMMMS maintenance work-order templates. The cross-system contract is in [root spec 0021](../specs/_root/0021-bms-vmms-post-trip-defect-handoff/index.md) and the BMS design is in [BMS spec 0085](../specs/bms/0085-post-trip-inspection-vmms-defect-handoff/index.md). The BMS and VMMMS owners approved the post-trip trigger (the Driver's post-service submission), the vehicle-level next-trip hold, reinspection by a passing pre-trip inspection plus authorized clearance, and reuse of the pre-trip item codes (reported 2026-12-20); spec 0085 records them. VMMMS intake and review source are implemented locally; BMS capture, vehicle hold, outbox, shared-auth approval, and delivery authorization remain outstanding.

1. **BMS post-trip inspection (proposed):** after BMS records a trip as completed, prompt the assigned Driver to complete a versioned post-trip checklist for the same trip and trip-start vehicle. Keep the full answers, actor, and audit history in BMS. Canceled or unstarted trips do not require this check.
2. **BMS trip readiness (proposed):** an all-pass post-trip check completes the daily inspection entry and creates no VMMMS event. Any failed item leaves the completed trip unchanged and holds the vehicle from starting its next trip. Clearance requires a passing reinspection for the assigned vehicle plus an authorized BMS reviewer and reason. VMMMS delivery or review cannot clear the hold.
3. **BMS event and delivery (proposed):** for a failed post-trip check, create one durable immutable event per inspection. Use a distinct `inspectionId`, the completed `tripId`, assigned VMMMS vehicle ID, post-trip checklist version, inspection completion time, and failed item codes, approved severities, and bounded notes. Exclude customer, booking, route, driver identity, full checklist answers, and attachment content. Use the candidate `maintenance.inspection-defect.write` scope and BMS service identity only after owner approval; keep delivery disabled until the route and grant are deployed.
4. **VMMMS intake (implemented locally):** `POST /vmms/integrations/bms/post-trip-inspections` authenticates the BMS service under the candidate scope, validates the vehicle and supported post-trip checklist contract, and stores failed-item evidence as **Pending Operations review**. `202 Accepted` means durable receipt only. It does not reverse the completed trip, decide BMS readiness, resolve the defect, create a work order or schedule, or change vehicle status. The shared-auth grant and gateway route are not enabled.
5. **VMMMS Operations review (implemented locally):** Operations confirms or dismisses the report with a reason. A confirmed report is evidence Operations may use with the existing maintenance workflow. The decision does not call back to BMS or clear its next-trip hold.
6. **Correction and replay:** identical retries reuse the same `eventId` and body; changed content under the same ID conflicts. VMMMS stores at most one review per `inspectionId`, even if another event ID is presented. Post-acceptance corrections remain blocked until both owners agree a supersession rule; accepted evidence is never overwritten.
7. **Checklist and severity boundary:** BMS owns the versioned post-trip checklist and stable item codes. Reuse the approved pre-trip severity mapping only for codes with identical meaning. Any new or differently defined post-trip item needs a versioned approved mapping before delivery. Severity does not relax the BMS hold policy. Photos/attachments remain out of scope.

### Flow F.2 TODOs

- [x] BMS and VMMMS owners approve the post-trip trigger, vehicle-level hold, reinspection rule, and checklist reuse (reported 2026-12-20); see [BMS spec 0085](../specs/bms/0085-post-trip-inspection-vmms-defect-handoff/index.md).
- [ ] Owners approve retention, bounds, and correction/supersession behavior; shared-auth owner confirms the post-trip route may use `maintenance.inspection-defect.write`.
- [ ] BMS implements post-trip checklist capture after each completed trip, preserves the completed trip, and holds only subsequent dispatch after a failure.
- [ ] BMS implements the failed-only immutable outbox and Admin delivery monitoring/retry under the approved scope. All-pass checks must not send an event.
- [x] VMMMS implements the distinct post-trip intake route, exact BMS service authentication, bounded payload/checklist validation, idempotency by both event and inspection, and Pending Operations review. Local backend and web checks pass; no joint runtime acceptance is claimed.
- [ ] Both systems verify that VMMMS intake, confirmation, dismissal, or delivery failure cannot clear the BMS hold or mutate vehicle/schedule/work-order state automatically.
- [ ] Deploy both sides and grants to an authorized environment, enable delivery only after approval, and complete joint acceptance. No local build or source review substitutes for this check.

## When you can test

No joint VMMMS runtime acceptance has been performed. BMS-local Flow F backend tests cover draft rejection, checklist serving, inspection outcomes, holds, trip-start blocking, clearance, outbox creation, payload validation, and sender retries. On 2026-12-08, a local failed-inspection smoke test produced an outbox row with `BLOCKED` / `FLOW_F_DELIVERY_DISABLED`; the local BMS dispatch health check returned ready after regenerating Prisma Client in the dispatch container. This confirms local BMS persistence only: the sender remains disabled and no VMMMS delivery has been accepted. BMS staging deployment and migration remain pending. Focused local backend tests passed (30 tests); backend Prisma validation, typecheck, and build passed. BMS web typecheck, focused lint, and build passed. No joint receiver scenario has been accepted. Earlier local CI-equivalent VMMMS workflows passed on 2026-12-05; those are not joint acceptance. Most recent VMMMS verification on 2026-12-17 passed backend lint and TypeScript with 79 Jest suites and 812 tests, plus web lint/build and 83 Vitest tests. The VMMMS number-coding calendar migration is authored but not applied; no future one-off date should be described as active until an official announcement is entered and published. Previously recorded shared-mobile checks on 2026-12-17 passed (84 Jest suites, 582 tests, plus 26 Node tests), and Analytics build and available tests passed (15 tests). These are local checks, not GitHub-hosted CI or joint runtime acceptance. BMS Mobile, backend, and CS code were source-reviewed for Flow D, not exercised on a device or against a joint environment. Run the joint scenarios only after the contracts/grants are approved and both systems are available in an authorized test environment:

**Flow D**
1. Complete a BMS trip on a seeded VMMMS vehicle and send a closing odometer.
2. Verify it appears in VMMMS as pending and that the vehicle master and schedules are unchanged.
3. Confirm it as Operations; verify the master reading, audit, and eligible schedule refresh.
4. Submit a stale/lower reading and verify it cannot overwrite the master.
5. Retry the same event, then try the same ID with changed body; verify duplicate success then 409 respectively.

**Flow E**
1. Send a valid summary and verify it is associated with only the identified VMMMS vehicle and period.
2. Verify the suggestion displays its evidence and remains a recommendation.
3. Verify vehicle master, work orders, and schedules do not change until Operations explicitly edits a schedule.
4. Retry and revise a period using the approved revision rule; verify no duplicate suggestions.

**Flow F.1: pre-trip inspection**
1. Complete an all-pass inspection and verify the full record is in BMS and no VMMMS event is sent.
2. In an authorized joint environment, after the contract and service grant are approved and delivery is enabled, complete a failed inspection; verify BMS applies the approved dispatch policy and VMMMS stores only failed-item evidence as pending review.
3. Verify identical event retries are idempotent, changed content under the same event ID conflicts, and a second event ID for the same inspection cannot create another review.
4. Confirm and dismiss defects as Operations; verify a reason is audited and neither action automatically changes dispatch readiness, vehicle status, odometer, schedules, or work orders.
5. Verify BMS clearance requires a passing reinspection, authorized reviewer, and reason, independently of VMMMS delivery/review.
6. Verify driver identity and full answers stay in BMS. Attachment capture is not implemented; if added later, VMMMS must not access BMS storage or follow attachment URLs.

**Flow F.2: post-trip inspection**
1. Complete a trip and verify BMS prompts for a separate post-trip inspection tied to the completed trip and the trip-start vehicle; canceled and unstarted trips should not require one.
2. Complete an all-pass post-trip inspection and verify it remains in BMS and creates no VMMMS event.
3. Complete a post-trip inspection with a failed item and verify the completed trip stays completed while the vehicle is blocked from starting its next trip until a passing reinspection and authorized BMS clearance with a reason.
4. After contract/grant approval and deployment in an authorized joint environment, verify VMMMS receives the failed-item report as Pending Operations review and returns `202` only after durable receipt.
5. Verify VMMMS confirmation/dismissal and sender delivery status do not clear the BMS hold, reverse the completed trip, or automatically create a work order, schedule, vehicle-status change, or odometer update.
6. Verify identical retries are idempotent, changed content under an event ID conflicts, and VMMMS prevents multiple reviews for one `inspectionId`.
7. Verify customer, booking, route, driver identity, full checklist answers, and attachment content are not sent to VMMMS.

## Implementation gates

1. **Pending:** agree stable identifiers, correction/version rules, retention, payload bounds, exact routes, and response schemas between BMS and VMMMS.
2. **Pending:** define the VMMMS utilization policy, threshold values, review surface, and suggestion lifecycle before enabling computed suggestions.
3. **Partially complete:** BMS/VMMMS agreed the Flow F.1 pre-trip versioned item-code severity mapping. For Flow F.2, the owners approved reusing the pre-trip item codes and severity mapping under `bms-posttrip-v1`; payload bounds, retention, and correction/supersession behavior still need final owner approval.
4. **Pending:** approve exact service scopes, rate limits, gateway route, and failure notifications with the shared-auth owner. Delivery retry timing follows the proposal above.
5. **Boundary agreed in this design:** attachment viewing is out of scope; any future viewer needs a separate authenticated BMS API and cannot use a caller-provided URL.

## Boundary

This document describes candidate integration contracts and records local implementation status; it does not approve VMMMS shared-auth grants or joint runtime acceptance. BMS Mobile post-service capture, CS review, and the D/E/F.1 senders and outboxes exist locally behind default-off flags. Flow F.1 pre-trip inspection, hold, review, trip-start behavior, and versioned severity mapping are also implemented locally; attachment capture remains outstanding. Flow F.2 BMS post-trip capture, next-trip hold behavior, and sender/outbox remain proposed and are not implemented. The VMMMS Flow F.2 route and review surface are implemented locally. VMMMS receiver, persistence, Operations review, E projection, and B maintenance-hold callers/outbox surfaces exist in local VMMMS changes. Shared-auth grants, partner approval, gateway enablement, authorized deployment, and joint runtime acceptance remain outstanding. Keep system databases separate and use only the approved API when delivery is enabled.
