# BMS–VMMS operational handoffs

BMS owns trips, dispatch, and driver activity; VMMS owns vehicle master odometers and maintenance plans. These proposed one-way flows let BMS provide operational evidence without writing VMMS data directly. The VMMS-owned design contract is [spec 0031](../specs/vmms/0031-bms-vmms-operational-handoffs/index.md). This document records the proposed contract and current implementation status. Some BMS-local Flow D work and VMMS-side receiver/review code exist locally; no joint contract, shared-auth grant, or end-to-end runtime acceptance is confirmed.

Three flows are covered:

- **D. Trip odometer evidence** — BMS → VMMS; Operations reviews before the master odometer changes.
- **E. Utilization summaries** — BMS → VMMS; VMMS presents suggestions and Operations decides whether to adjust maintenance.
- **F. Pre-trip defects** — BMS → VMMS; the driver completes the full inspection in BMS, and failed-item evidence enters VMMS for Operations review.

## Feasibility

| Flow | Current implementation status | Remaining before end-to-end acceptance |
|---|---|---|---|
| D. Trip odometer | BMS Mobile capture, BMS persistence, and Customer Service review are implemented locally. VMMS intake, pending review, and Operations decision paths are present in local VMMS changes. | Approve the payload/identity/scope contract, implement BMS outbound delivery and outbox, apply migrations and grants in authorized environments, and complete joint runtime acceptance. |
| E. Utilization | VMMS can accept and persist a summary and revision in local changes. BMS summary production and VMMS suggestion policy/surface are not implemented. | Agree summary periods, revision rules, thresholds, suggestion lifecycle, BMS producer, and Operations surface; then verify end to end. |
| F. Pre-trip defects | VMMS intake and review-only handling are present in local changes. BMS inspection capture/producer and dispatch policy are not implemented. | Agree checklist versioning, failed-item codes/severity, dispatch blocking/override policy, BMS producer, scopes, and joint acceptance. |

These are API integrations, not shared-database access. All three are BMS-to-VMMS only; VMMS remains authoritative for its records and workflows.

## BMS checklist

- [x] Capture the driver's closing odometer in BMS Mobile's post-service form, save it with the post-service record, sync it to BMS, and show it to Customer Service for review. BMS-local implementation is documented in [BMS spec 0053](../specs/bms/0053-post-service-odometer-vmms-handoff/index.md); source review confirms the mobile, backend, and web paths. Device/runtime acceptance remains pending.
- [ ] Agree the payload, stable identifiers, correction/version behavior, and field ownership for D–F with VMMS.
- [ ] After Customer Service verifies the post-service record and the trip reading is final, create one immutable D event per trip. Mobile sync to BMS does not deliver the event to VMMS.
- [ ] Produce bounded E summaries without customer, route, or booking detail.
- [ ] Keep the full pre-trip inspection, driver identity, and attachments in BMS. Send F only when an item fails, with stable inspection/event and trip IDs, VMMS vehicle ID, checklist version, completion time, and the agreed failed-item fields.
- [ ] Apply the jointly approved critical-failure dispatch and override policy in BMS; do not infer it from VMMS response status.
- [ ] Implement a durable outbox for D–F, persist delivery outcomes, and follow the agreed retry behavior. Flow D outbound delivery is not part of the current BMS-local odometer implementation.
- [ ] Obtain BMS/VMMS and shared-auth owner approval for the receiver contract and scopes before enabling cross-system delivery.
- [ ] Run the joint acceptance scenarios in [When you can test](#when-you-can-test) after both systems are implemented.

## VMMS checklist

- [x] Local receiver code checks audience `VMMS`, exact client ID `bms`, and the candidate per-flow scope. Actual shared-auth grants and deployed gateway access are still pending.
- [x] Store D as pending evidence and provide an Operations review action; confirmation uses the existing master-odometer path so audit and schedule recalculation remain canonical. Runtime behavior remains unverified.
- [x] Store E as BMS-source summaries with revisions. Suggestion policy and suggestion-generation UI are not implemented; summaries do not write the master odometer or automatically create/change schedules.
- [x] Store F failed-item evidence as pending Operations review. Decisions do not automatically create a schedule/work order or change vehicle status.
- [x] Preserve event idempotency and source metadata transactionally; do not accept a VMMS user ID from BMS.
- [x] Source review: confirmed D decisions use VMMS's existing odometer application path; the handoff code does not write fuel or report data.
- [ ] Regression-test manual odometer updates, manual fuel entry, reports, schedule create/edit, and work-order workflows in an authorized migrated environment. Source review does not establish runtime compatibility.
- [x] Keep the handoff API independent of BMS database access and attachment retrieval; attachments remain in BMS.

## Shared-auth/gateway checklist

- [ ] Approve candidate client `bms`, audience `VMMS`, and the flow-specific scopes below with both system owners and shared-auth owner. VMMS receiver source checks are not a grant.
- [ ] Add the scopes and route through the suite gateway only after both system owners agree payloads and security requirements.
- [ ] Verify wrong client, audience, token use, or missing scope is denied in the authorized integrated environment.

## How calls and retries work

Use the established service-to-service pattern in [repair integration](repair-integration.md#how-every-call-works): client-credentials service token, VMMS audience, gateway address, and receiver checks for audience, scope, and exact client ID. No user JWT may impersonate BMS.

The following is proposed delivery behavior, based on [BMS with VMMS](bms-vmms-integration.md#the-retry-rule). It is not active for D/E/F until the contract is approved and BMS implements its sender/outbox:

| Response | Sender behavior |
|---|---|
| 2xx | Mark delivered and retain the result |
| 401, 403, 408, 429, 5xx, network error, or 5-second timeout | Retry after 30 seconds, doubling up to a 1-hour maximum; stop after 24 hours |
| Other 4xx | Mark failed and surface the response to an Admin; do not retry an invalid message forever |
| Duplicate D/E/F event ID with identical body | Return the existing intake state as a duplicate |
| Same idempotency ID with different body | Return 409; require the agreed correction flow |

A failed delivery should be exposed to a BMS Admin for manual retry; retry restarts the 24-hour window. Rate and payload limits remain to be agreed. VMMS receiver code stores idempotency records with accepted handoff state transactionally, but this has not been jointly runtime-verified.

## Proposed routes and grants

| Flow | Caller → receiver | Proposed VMMS route | Candidate scope | Current status |
|---|---|---|---|---|
| D | BMS → VMMS | `POST /vmms/integrations/bms/trip-odometer-readings` | `vehicle.odometer.evidence.write` | Contract/scope proposed; VMMS receiver exists locally; BMS sender and grant pending |
| E | BMS → VMMS | `POST /vmms/integrations/bms/utilization-summaries` | `maintenance.utilization.write` | Contract/scope proposed; VMMS intake exists locally; BMS producer, policy, and grant pending |
| F | BMS → VMMS | `POST /vmms/integrations/bms/pre-trip-inspections` | `maintenance.inspection-defect.write` | Contract/scope proposed; VMMS intake exists locally; BMS producer, dispatch policy, and grant pending |

Candidate names are not auth grants. Shared-auth and both system owners must approve exact names and scopes.

Proposed successful intake responses are `202 Accepted`: D returns its review ID with `PENDING`, E returns the summary ID and accepted revision, and F returns its inspection-defect review ID with `PENDING_REVIEW`. A 2xx response means VMMS durably accepted the message, not that Operations applied an odometer, approved a suggestion, resolved a defect, or changed trip readiness. D/E/F use stable `eventId` values for delivery idempotency; Flow E corrections use its agreed summary revision. Identical retries return the existing intake state; reused IDs with changed bodies receive 409. Invalid payloads receive an explicit 4xx.

## Flow D: completed-trip odometer evidence

1. **Implemented locally in BMS:** the driver enters the closing odometer in the mobile post-service form; the phone saves it offline and syncs it to BMS. BMS validates and stores the value, and Customer Service can review, verify, or return the post-service record. This local sync does not send a D event to VMMS.
2. **Pending in BMS:** after Customer Service verifies the record and the reading is final, BMS must create one immutable event per trip and deliver it through an approved authenticated API using a durable outbox. No outbound Flow D sender/outbox is present in the reviewed BMS code.
3. **Implemented locally in VMMS:** the proposed receiver validates the service identity, vehicle and payload, then stores the evidence as **Pending Operations review**. Receipt does not update `Vehicle.odometer`, schedule state, or vehicle status. Migration, grant, gateway and integrated runtime acceptance remain pending.
4. **Implemented locally in VMMS:** Operations can confirm or dismiss the evidence with a recorded decision. Confirmation uses the existing master-odometer path, including its audit and eligible schedule refresh. Runtime behavior remains unverified.
5. Stale/lower readings and unknown or inactive vehicles must not overwrite the master. The review path must retain a reason for dismissal and never silently lower the master.

Proposed payload:

```ts
{
  eventId: string;          // stable delivery id
  tripId: string;           // BMS-owned opaque trip id
  vmmsVehicleId: string;    // VMMS vehicle UUID
  odometerKm: number;       // completed-trip reading
  completedAt: string;      // UTC ISO-8601
}
```

One final reading per trip is the initial proposal. A correction after submission needs an explicit version/correction contract; do not treat a changed retry body as a correction. The VMMS review record retains only the agreed trip ID, vehicle ID, reading, completion time, source/event ID, status, and Operations decision metadata.

## Flow E: utilization-based maintenance suggestions

1. **Pending in BMS:** produce a bounded aggregate for a VMMS vehicle and agreed time window; no BMS utilization-summary producer was found in the reviewed code.
2. BMS will send trip frequency and total distance aggregates with a stable summary identity and revision, without customer, booking, route or driver data.
3. **Implemented locally in VMMS:** validate and store summary revisions. No utilization policy or computed suggestion is implemented yet.
4. **Pending in VMMS:** agree the policy and show any recommendation with its measured period, distance, trip count/frequency, and reason. Do not create or modify a schedule automatically.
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

No individual trip, booking, customer, route, or driver data is needed. The utilization summary is not a master odometer reading and must not be added to `Vehicle.odometer` or `VehicleAuditLog` as if Operations entered it. Period length, threshold/baseline, revision ordering, retention, and suggestion lifecycle are open for joint design.

## Flow F: pre-trip inspection defect handoff

1. **Pending in BMS:** define and implement a versioned pre-trip checklist for an assigned VMMS vehicle. No BMS inspection producer or dispatch policy was found in the reviewed mobile/backend code.
2. BMS will retain the full inspection, driver identity, answers, time and attachments, and apply a jointly approved dispatch/override policy. If all items pass, BMS should send no VMMS event.
3. On a failure, BMS will send one immutable event containing only the agreed failed-item evidence and identifiers; it must omit customer, booking, route, driver identity and attachment content.
4. **Implemented locally in VMMS:** validate and store a received report idempotently as **Pending Operations review**. A `202 Accepted` response would confirm durable receipt only; it would not resolve the defect or determine trip readiness. BMS delivery and runtime acceptance remain pending.
5. **Implemented locally in VMMS:** Operations can confirm or dismiss a report with a reason. Confirmation does not automatically create a schedule/work order or change vehicle status.
6. Any pre-trip odometer remains BMS data and does not update `Vehicle.odometer`. Completed-trip odometer evidence continues through Flow D.
7. Photos and other attachments remain in BMS. VMMS does not fetch files or follow URLs.

Proposed payload:

```ts
{
  eventId: string;          // stable delivery id
  inspectionId: string;     // BMS-owned inspection id
  tripId: string;           // BMS-owned trip id
  vmmsVehicleId: string;    // VMMS vehicle UUID
  checklistVersion: string;
  completedAt: string;      // UTC ISO-8601
  failedItems: Array<{
    itemCode: string;       // stable code from the checklist version
    severity: 'LOW' | 'HIGH' | 'CRITICAL'; // mapping requires agreement
    note?: string;          // bounded, no customer or route details
  }>;
}
```

The proposed event contains no driver identity: BMS retains the actor audit, while VMMS records the BMS service as its source. Critical-failure dispatch blocking, severity definitions, and authorized override behavior remain open for joint approval. A proposed safety default is to block dispatch for a critical failure and audit any authorized override. The initial flow does not transfer inspection photos or pre-trip odometer readings.

## When you can test

No joint runtime acceptance has been performed. Local CI-equivalent workflows passed on 2026-12-05: VMMS backend Prisma generation/build and all 771 Jest tests; VMMS web build and both CI test jobs (27 tests). BMS Mobile, backend and CS code were source-reviewed for Flow D, not exercised on a device or against a joint environment. The VMMS handoff migration has not been applied. These were local runs, not GitHub-hosted Actions. Run the joint scenarios only after the contracts/grants are approved and both systems are available in an authorized test environment:

**Flow D**
1. Complete a BMS trip on a seeded VMMS vehicle and send a closing odometer.
2. Verify it appears in VMMS as pending and that the vehicle master and schedules are unchanged.
3. Confirm it as Operations; verify the master reading, audit, and eligible schedule refresh.
4. Submit a stale/lower reading and verify it cannot overwrite the master.
5. Retry the same event, then try the same ID with changed body; verify duplicate success then 409 respectively.

**Flow E**
1. Send a valid summary and verify it is associated with only the identified VMMS vehicle and period.
2. Verify the suggestion displays its evidence and remains a recommendation.
3. Verify vehicle master, work orders, and schedules do not change until Operations explicitly edits a schedule.
4. Retry and revise a period using the approved revision rule; verify no duplicate suggestions.

**Flow F**
1. Complete an all-pass inspection and verify the full record is in BMS and no VMMS event is sent.
2. Complete an inspection with failed items; verify only the agreed failed-item payload is accepted as pending Operations review in VMMS.
3. Verify identical event retries are idempotent and changed content under the same event ID is rejected.
4. Confirm and dismiss defects as Operations; verify the audit reason and that no schedule, work order, or vehicle-status change happens automatically.
5. After owners agree dispatch policy, verify critical-failure blocking and authorized overrides are enforced and recorded by BMS.
6. Verify driver identity, full answers, and attachments stay in BMS; VMMS does not access BMS storage.

## Implementation gates

1. **Pending:** agree stable identifiers, correction/version rules, retention, payload bounds, exact routes, and response schemas between BMS and VMMS.
2. **Pending:** define the VMMS utilization policy, threshold values, review surface, and suggestion lifecycle before enabling computed suggestions.
3. **Pending:** agree BMS checklist ownership, template versioning, failure codes/severity, retention, payload bounds, critical-failure behavior, and override authority.
4. **Pending:** approve exact service scopes, rate limits, gateway route, and failure notifications with the shared-auth owner. Delivery retry timing follows the proposal above.
5. **Boundary agreed in this design:** attachment viewing is out of scope; any future viewer needs a separate authenticated BMS API and cannot use a caller-provided URL.

## Boundary

This document describes the proposed integration contract and records local implementation status; it does not approve deployment or shared-auth grants. BMS Mobile post-service capture and BMS-local persistence/CS review exist for Flow D. VMMS receiver, persistence and review code for D–F exist in local VMMS changes. BMS outbound D delivery, BMS E/F producers, the E suggestion policy, the F inspection/dispatch policy, shared-auth grants, gateway enablement, migrations in an authorized environment, and joint runtime acceptance remain outstanding. Keep system databases separate and use only the jointly approved API when delivery is enabled.
