# 0070. BMS pre-trip inspection and VMMMS defect handoff

**Status**: BMS Flow F inspection and dispatch behavior, approved versioned severity mapping, durable sender/outbox, retry tracking, and Admin retry are implemented and locally verified. A local failed-inspection smoke test created a `BLOCKED` outbox row with `FLOW_F_DELIVERY_DISABLED`. Staging deployment, route/grant approval, and joint acceptance remain pending; delivery is disabled by default.
**Scope**: BMS-owned pre-trip inspection for an assigned vehicle and the proposed failed-defect handoff to VMMMS

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md). Related proposal: [BMS–VMMMS operational handoffs](../../../integration/bms-vmms-operational-handoffs.md), Flow F, and [VMMMS spec 0031](../../vmms/0031-bms-vmms-operational-handoffs/index.md).

## Summary

Add a driver pre-trip inspection to the assigned job-order start flow. BMS owns the checklist, versions, full inspection record, driver attestation, and dispatch-readiness decision. The checklist is intended to identify observable operating and roadworthiness issues before departure and reduce preventable roadside breakdown risk; it cannot guarantee that a truck will not fail in service.

The current text-only checklist and conservative failed-inspection policy were approved by the BMS owner for local and staging capstone testing on 2026-12-08. The checklist defaults to `ACTIVE`; an environment can explicitly set `BMS_PRE_TRIP_CHECKLIST_STATUS=DRAFT` to disable it. The staging instance will use this behavior after the updated backend is deployed. A failed inspection holds trip readiness until the defect is addressed, a new inspection passes, and an authorized BMS decision clears the hold (`hold_until_approved`). Show the hold separately from the existing job-order status: keep the job order active and assigned, but do not start its trip. VMMMS receipt or review does not determine whether a BMS trip can start.

Passing inspections remain in BMS and produce no VMMMS event. Failed inspections create a minimal immutable event with a BMS-approved versioned severity mapping. The sender requires `BMS_VMMS_FLOW_F_ENABLED=true`, which defaults to false and must only be enabled after the authorized route and service grant are deployed.

## Current implementation state

- BMS dispatch now has append-only-through-the-API inspection records with a checklist-definition snapshot, separate trip-readiness holds and clearance audit fields, and an explicit trip-start record. The migration is applied to the local dispatch database only; staging/production deployment is not claimed.
- Each job's inspection attempts share an opaque BMS trip UUID; failed inspections create a durable outbox event in the same transaction as the inspection and hold. It contains only failed-item codes, approved severities, bounded notes, and handoff identifiers.
- The mobile job-order detail has a **Pre-trip Inspection** action for drivers with an assigned vehicle. It reads the assigned vehicle from the server, requires connectivity, and does not queue or represent an offline submission as accepted.
- The BMS Operations job-order detail has a separate inspection-history and hold-review section. Only authenticated BMS `OPERATIONS` or `ADMIN` roles can clear a hold, and the server requires the latest passing inspection for the currently assigned vehicle plus a reason.
- An open hold provides a **Reassign vehicle** action that opens the booking's Scheduling edit form. If Operations confirms no suitable replacement is available for the service date, it can mark the booking **Needs Reschedule** and send an internal Customer Service notification. The notification opens that booking's rescheduling form; Customer Service submits the date change through the original Admin-approval workflow. The handoff does not email the customer, complete a reschedule/cancellation, or clear the trip-readiness hold.
- The checklist status defaults to `ACTIVE`; setting `BMS_PRE_TRIP_CHECKLIST_STATUS=DRAFT` keeps an environment inactive. Submission and trip-start endpoints reject use when the checklist is in draft. Flow F VMMMS delivery defaults to disabled; the authenticated sender is gated by `BMS_VMMS_FLOW_F_ENABLED`.
- The BMS owner reports successful local end-to-end testing of the mobile inspection and Operations/Customer Service reschedule-approval flow. Staging Flow F behavior must be rechecked after this default-status change is deployed; this is not joint VMMMS acceptance.
- Photo/attachment upload and private attachment storage are not implemented. The local test flow is text-only; decide storage and retention before adding attachment evidence.
- The BMS owner approved the current checklist, hold/reinspection/clearance policy, and versioned severity mapping. The local Compose dispatch service was verified healthy after regenerating Prisma Client in the container. This does not establish a staging deployment, deployed shared-auth grants, or joint runtime acceptance.

## Findings and ownership

- BMS Mobile job-order details currently have no established pre-trip inspection action or checklist; date-derived `ONGOING` status is not a recorded trip-start event.
- Confirmed assignments identify the driver and vehicle. The inspection must use that assignment and must not let the driver choose a replacement vehicle.
- BMS owns the pre-trip checklist and full inspection record. VMMMS work-order checklist templates are maintenance workflow data and are not the pre-trip checklist source.
- VMMMS intake is intended to record failed evidence as pending Operations review. Intake acceptance is not defect resolution, a work order, vehicle-status change, or dispatch authorization.
- The candidate route, scope, payload, and response remain subject to joint approval. Do not enable delivery or infer approval from local receiver code.

## Proposed BMS flow

1. The assigned driver opens the confirmed job order and chooses **Pre-trip Inspection**. This action opens the inspection; it does not start the trip immediately.
2. BMS identifies the assigned vehicle and presents the applicable active BMS checklist version. If no approved active checklist is configured, trip start remains unavailable.
3. The driver answers every item, enters a non-empty note for each failed item, and attests before submission. BMS stores the exact checklist version, item codes, answers, driver, assigned vehicle, job-order/trip relationship, and completion time. Attachment references are not part of the current text-only local implementation.
4. An all-pass inspection is retained in BMS and does not produce a VMMMS event. The driver may complete the pre-trip inspection before the service date, but submitting it does not start the trip. The assigned driver can explicitly choose **Start trip** only on the booking's service date in Asia/Manila, after the passing inspection.
5. Any failed item puts the inspection and trip on hold under the approved `hold_until_approved` policy. Keep trip readiness distinct from job-order status and do not record trip start. The clearance path is to address the defect, complete a new passing inspection for the currently assigned vehicle, and have an authorized BMS reviewer clear the hold with a recorded reason. The hold's **Reassign vehicle** action opens Scheduling for the same booking; the driver cannot substitute a vehicle, and a replacement assignment requires its own inspection. If Operations confirms no suitable replacement vehicle is available for the service date, it may mark the booking **Needs Reschedule** and send a deduplicated internal notification to BMS Customer Service. The notification opens the rescheduling form for that booking. This status change sends no customer email and does not clear the trip-readiness hold; Customer Service submits a reschedule or cancellation request through the original Admin-approval workflow. The customer is contacted only after Admin approves the request. The original failed evidence remains unchanged. VMMMS acceptance or review cannot clear the hold.
6. For each failed inspection, BMS transactionally creates one durable outbox event with an event ID and BMS-generated opaque trip ID shared across attempts. It contains only handoff identifiers and failed item codes, approved severities, and bounded notes. Passing inspections create no event.
7. The authenticated sender and retry worker deliver the immutable event to the candidate VMMMS route only when `BMS_VMMS_FLOW_F_ENABLED=true`. This flag defaults to false. Identical retries reuse the same event ID and body; `202 Accepted` records receipt only. A correction after VMMMS acceptance requires an agreed supersession/version rule and does not overwrite accepted evidence.

The **Pre-trip Inspection** action and subsequent trip-start transition are new behavior; do not treat the current `ONGOING` job-order status as proof of a trip start.

## BMS-owned checklist approved for local and staging testing

The following stable codes and descriptions are the approved text-only checklist. They are not a mechanic inspection or guarantee against breakdown; any change to coverage, applicability, expected results, or safe wording requires BMS review before publishing a new version.

| Item code | Candidate driver-observable check |
| --- | --- |
| `TIRES_VISIBLE_CONDITION` | Look for visibly flat, damaged, bulging, or unusually worn tires. Do not crawl under the vehicle or attempt repairs. |
| `WHEELS_VISIBLE_CONDITION` | Look for visibly missing or displaced wheel fasteners or obvious wheel damage. Do not tighten or remove components. |
| `BRAKE_OPERATION_WARNING` | Check for brake warnings and abnormal response only using the truck's normal safe pre-departure procedure in a clear area. Do not road-test a suspected defect. |
| `STEERING_OPERATION_WARNING` | Check for steering warnings or unusual steering feel during a normal stationary/pre-departure check. Do not continue if control feels abnormal. |
| `ENGINE_WARNING_OPERATION` | Observe warning indicators and listen for unusual noise or vibration during normal startup. Do not remove covers or touch moving/hot components. |
| `VISIBLE_FLUID_LEAKS` | Look from outside the vehicle for fresh or active leaks. Do not crawl underneath or touch unknown fluids. |
| `COOLING_SYSTEM_WARNING` | Observe temperature warnings and visible signs of coolant leakage. Never open a radiator or coolant cap while hot. |
| `LIGHTS_HORN_ELECTRICAL` | Check required exterior lights, indicators, hazard lights, and horn using normal controls; ask a helper to confirm rear lights when available. |
| `VISIBILITY_MIRRORS_WIPERS` | Check that the windshield and mirrors allow clear visibility and that wipers work as expected. |
| `FUEL_EXHAUST_WARNING` | Look for visible fuel leaks or abnormal exhaust smoke/odor. Do not touch leaks or inspect hot exhaust components. |
| `CAB_RESTRAINTS_LOAD` | Check that doors latch, seat belts function, and the load is secured using the truck's normal procedure. |
| `SAFETY_EQUIPMENT_PRESENT` | Confirm required truck-specific safety equipment is present and accessible, where applicable. |

This draft is not a mechanic inspection, substitute for scheduled maintenance, or guarantee against breakdown. Do not instruct drivers to disassemble components, use mechanic-only tools, or perform unsafe checks.

## Acceptance criteria

1. Only the assigned driver for an active, confirmed job-order assignment can complete its inspection or start its trip.
2. The inspection is bound to the assignment's vehicle and VMMMS vehicle ID where present; drivers cannot select or substitute a vehicle.
3. The job-order action is labelled **Pre-trip Inspection** and opens the checklist without starting the trip.
4. BMS requires a complete inspection, non-empty notes for failed items, and driver attestation before accepting an inspection. Only a passing inspection enables a separate, explicit **Start trip** action; inspection submission alone never records trip start.
5. The inspection preserves its checklist version and stable item codes even if a newer checklist is later published.
6. An all-pass inspection is retained in BMS and sends no VMMMS event.
7. A failed inspection is retained in BMS and follows the BMS-approved `hold_until_approved` policy, including hold-clear authority, required reason, passing reinspection, and audit record.
8. VMMMS delivery and review never determine BMS trip readiness. Delivery acceptance is distinct from Operations review and defect resolution.
9. The failed-item event excludes customer, booking, route, driver identity, full answers, and attachment content.
10. BMS persists each failed-inspection event durably before sending. Retries reuse an immutable event ID and body; corrections after acceptance use an agreed supersession flow.
11. Existing assignment, job-order status, trip completion, post-service, and sync behavior remains compatible. Date-derived `ONGOING` is not repurposed as an explicit trip-start record.
12. Reopening the inspection after submission restores the latest saved result and does not prompt for another inspection. A reinspection is started explicitly after a failed result.
13. A passing inspection may be completed before the service date, but the **Start trip** button remains disabled until that service date. The backend rejects a new trip-start request on any other date, regardless of the job-order status. The service date is evaluated in the Asia/Manila timezone.

## Proposed failed-item event

The integration document lists this candidate shape; field names, bounds, and semantics remain subject to joint approval:

```ts
{
  eventId: string;          // stable UUID delivery id
  inspectionId: string;     // BMS-owned inspection id
  tripId: string;           // BMS-owned trip id
  vmmsVehicleId: string;    // VMMMS vehicle UUID from confirmed assignment
  checklistVersion: string;
  completedAt: string;      // UTC ISO-8601
  failedItems: Array<{
    itemCode: string;       // unique stable code from the checklist version
    severity: 'LOW' | 'HIGH' | 'CRITICAL'; // versioned BMS-approved mapping; LOW is currently unused
    note?: string;          // bounded and free of customer/route details
  }>;
}
```

Candidate receiver: `POST /vmms/integrations/bms/pre-trip-inspections`, scope `maintenance.inspection-defect.write`, response `202 Accepted`. These remain unapproved. A successful response means durable receipt only.

## Failed inspection and job-order lifecycle

The proposed hold applies to **trip readiness**, not the underlying job-order lifecycle. While held, the job order remains active and assigned and retains its existing PENDING/ONGOING status behavior; the UI presents a separate **Trip on hold — vehicle defect found** indicator. BMS does not mark the job order completed or cancelled and does not record a trip start.

The recommended recovery path is: address the vehicle defect, complete a new inspection against the currently assigned vehicle, require that inspection to pass, then have an authorized BMS reviewer clear the hold with a reason. The failed inspection remains in the audit history and is never overwritten. If the assigned vehicle cannot be made ready, Operations uses existing reassignment/rescheduling procedures. Drivers cannot select a substitute vehicle; a changed assignment requires a new inspection bound to the replacement vehicle. Any exception to the passing-reinspection requirement must follow an explicitly approved BMS override policy and be audited. VMMMS delivery/review does not clear a BMS hold.

The BMS owner approved these BMS-local dispatch behaviors on 2026-12-08. They do not constitute approval of the VMMMS contract or delivery behavior.

### BMS Operations review surface

The proposed staff review surface is the **BMS Operations job-order detail page**, in a separate **Pre-trip Inspection / Dispatch Readiness** section. The job-order list may show a distinct trip-hold badge, but the hold must not be encoded by changing the existing job-order lifecycle status.

The detail section should show the assigned vehicle, inspection outcome and completion time, failed items, current trip-readiness hold, and inspection history needed by authorized BMS staff to review the case. Full inspection answers remain within BMS; if attachment support is added later, attachments must also remain under BMS access controls.

Only explicitly authorized BMS Operations/Admin roles may clear a hold. The approved path requires a passing reinspection for the currently assigned vehicle and a required reason; record the acting user, reason, decision, and time in BMS audit history. There is no exceptional override path in this local implementation. A VMMMS response cannot clear the hold.

This is separate from the VMMMS Operations review surface. If the outbound contract is later approved, VMMMS receives only the agreed failed-item evidence for its own pending review; VMMMS confirmation or dismissal does not clear the BMS hold.

## Implementation sequence

1. **Approved for local and staging capstone testing:** Checklist content and failed-inspection hold/reinspection policy. The approved checklist is text-only.
2. **Implemented and locally active:** Add the **Pre-trip Inspection** job-order action, BMS-local inspection persistence, driver authorization, assignment/vehicle binding, and explicit trip-start state after successful inspection. A completed inspection can wait for the service date; both Mobile and the backend gate trip start to that date.
3. **Implemented and locally active:** Record failed-inspection holds, require a passing reinspection and authorized reasoned clearance, and keep readiness separate from job-order status.
4. **Implemented:** Add the BMS Operations job-order detail review surface and role-guarded, audited hold-clear workflow.
5. **Locally verified; staging recheck pending:** Focused backend tests cover draft rejection, active checklist serving, pass/fail persistence, hold blocking, clearance audit, outbox creation, payload validation, and sender retries. On 2026-12-08, a local failed-inspection smoke test created an outbox row with `BLOCKED` / `FLOW_F_DELIVERY_DISABLED`; the local dispatch service returned healthy after Prisma Client regeneration in its container. The BMS owner reports successful local end-to-end testing of the mobile inspection and Operations/Customer Service reschedule-approval flow. The migration is applied locally; staging deployment and verification remain pending. Attachment storage remains outstanding.
6. **Pending:** Approve and deploy the exact VMMMS route, service identity, audience, scope, payload, response, idempotency, retry, bounds, and retention with both system owners and shared-auth/gateway owners.
7. **Implemented locally; gated:** The durable outbox and authenticated sender are implemented. Keep delivery disabled until route/grant deployment, migration, and joint acceptance are completed in an authorized environment.

## Not in this change

- VMMMS control of BMS trip readiness or automatic maintenance/work-order/vehicle-status changes.
- Sending passing inspections, complete answers, driver identity, customer/booking/route data, or attachment content.
- Applying pre-trip odometer readings to the VMMMS master odometer; completed-trip readings remain Flow D.
- Enabling unapproved routes/scopes, changing gateway grants, or claiming joint runtime acceptance.
