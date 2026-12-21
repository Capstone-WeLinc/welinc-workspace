# 0070. Rationale: BMS pre-trip inspection and VMMMS defect handoff

Decision record for [index.md](index.md). BMS owns the checklist and trip-readiness decision; the current text-only checklist and failed-inspection policy were approved for local and staging capstone testing on 2026-12-08.

## Context

BMS owns driver assignments, job orders, and trip dispatch. The mobile app currently has no pre-trip inspection action or checklist, and its `ONGOING` status is derived from date and booking completion rather than a driver's start action.

VMMMS checklist templates are associated with maintenance workflows. They are not a pre-trip checklist assigned to a BMS driver, and the existing VMMMS user-facing template routes do not provide the BMS-owned operational checklist boundary. Flow F assigns the checklist and full inspection to BMS, with only failed-item evidence potentially handed to VMMMS for Operations review.

The operational goal is to help drivers identify observable truck problems before departure and reduce preventable roadside breakdowns. A checklist cannot guarantee that a mechanical failure will not happen and must not ask drivers to perform unsafe or mechanic-only procedures.

## Decisions

### BMS owns and versions the checklist

BMS defines stable item codes, versioning, instructions, applicability by truck type, answers, and driver attestation. VMMMS work-order templates are not reused. The BMS owner approved the current text-only items and safe wording for local and staging capstone testing on 2026-12-08. The checklist defaults to `ACTIVE`; an environment can explicitly set `BMS_PRE_TRIP_CHECKLIST_STATUS=DRAFT` to disable it. This lets the capstone staging instance use the approved checklist after a normal backend deployment without requiring a separate staging-only activation setting.

This keeps the trip-start workflow usable without coupling dispatch to VMMMS checklist configuration or requiring VMMMS user credentials. Each saved inspection retains the exact version and codes used.

### The inspection action is separate from trip start

The assigned driver sees a **Pre-trip Inspection** action on the confirmed job order. Selecting it opens the checklist and does not immediately start the trip. The driver may complete the inspection before the service date, but after a passing inspection the separate **Start trip** action remains disabled until the service date in Asia/Manila. The backend enforces the same date rule so a direct API request cannot start a trip early or late. Job-order `ONGOING` status does not override the service-date requirement. BMS uses the driver and vehicle identifiers from the assignment; the driver cannot select another vehicle. The start transition is a separate BMS record and does not repurpose the existing date-derived `ONGOING` status.

### BMS makes the dispatch decision

Passing inspections remain in BMS and do not need VMMMS review. The approved BMS behavior for a failed inspection is `hold_until_approved`. This is a separate trip-readiness state that keeps the driver from starting the trip. Recovery is to address the defect, require a new passing inspection on the assigned vehicle, then have an authorized BMS reviewer clear the hold with an audited reason. The hold review's **Reassign vehicle** action opens the existing Scheduling edit form for that booking. If Operations confirms no suitable replacement is available for the service date, it may explicitly request Customer Service follow-up. BMS marks the booking `Needs Reschedule` with a persistent marker that requires Admin approval for any date change and creates a deduplicated internal Customer Service notification in the same Booking-service transaction. The notification links directly to the rescheduling form for that booking. This handoff does not email the customer, complete a reschedule/cancellation, or clear the trip-readiness hold. Customer Service submits the change through the original approval workflow; the customer is contacted only after Admin approval. A replacement assignment requires a new inspection, and the original failed evidence is retained. The BMS owner approved this hold/block/clearance and internal Customer Service handoff policy for local and staging capstone testing on 2026-12-08. No exceptional override path is enabled. VMMMS receipt or later Operations review cannot start a trip or clear its BMS hold.

This avoids making dispatch readiness depend on a partner API response that represents evidence receipt rather than an authorization decision.

### BMS Operations review belongs with the job order

The proposed BMS staff review surface is a separate **Pre-trip Inspection / Dispatch Readiness** section on the BMS Operations job-order detail page. That keeps the defect evidence and hold visible in the context of the assigned trip and vehicle without overloading or changing the job-order lifecycle status. A list badge may expose that a hold needs attention, while the detail page carries the review and history.

BMS Operations/Fleet users with explicitly approved permissions can review the BMS-retained inspection and, after the approved repair/reinspection process, clear the hold with a reason and audit record. This local dispatch decision remains separate from VMMMS Operations' review of any minimal failed-item report. VMMMS cannot clear the BMS hold.

### Retain full evidence locally; minimize external data

BMS retains full answers, actor identity, and completion time. Each failed answer requires a non-empty, bounded defect note so the inspection contains actionable evidence; passing answers do not require notes. Attachment capture is not part of local testing. When outbound delivery is enabled after approval, VMMMS receives only the agreed failed-item evidence and identifiers. It does not receive passing inspections, full checklist answers, driver identity, customer/booking/route data, or attachment contents.

### Implement the sender, but gate delivery on contract approval

The BMS durable outbox, authenticated sender, retry tracking, and Admin retry path are implemented locally. A local failed-inspection smoke test verified an outbox event is stored as `BLOCKED` with `FLOW_F_DELIVERY_DISABLED`; `BMS_VMMS_FLOW_F_ENABLED` defaults to false. The candidate Flow F route, scope, payload bounds, and `202 Accepted` response still require approval from BMS, VMMMS, and shared-auth/gateway owners. Local implementation is not permission to enable an unapproved sender.

## Alternatives not chosen

### Reuse VMMMS maintenance templates

Rejected because maintenance work-order checklists serve a different workflow and are not the BMS driver's pre-trip checklist. Reuse would make BMS trip readiness depend on VMMMS configuration and ownership.

### Send every inspection to VMMMS

Rejected because passing inspections do not require Operations review. Sending only failed-item evidence minimizes data sharing and keeps VMMMS's role focused on potential defects.

### Let VMMMS determine whether a BMS trip can depart

Rejected because VMMMS acceptance is evidence intake, not a dispatch authorization. BMS remains the authority for BMS trip readiness.

### Claim the checklist guarantees a safe trip

Rejected. Driver-visible checks can reduce preventable risk but cannot certify all components or guarantee that a breakdown will not occur.

## Open decisions before extending local testing or enabling delivery

- Review future changes to checklist items, wording, expected results, vehicle-type applicability, and version publishing.
- Confirm offline capture and trip-start behavior, including the user-visible handling of pending sync.
- Decide attachment storage and retention before adding photo evidence; attachments are not part of local testing.
- The initial versioned severity mapping is approved; review it jointly before publishing any changed mapping.
- Approve the exact VMMMS contract, shared-auth identity/audience/scope, retry policy, bounds, retention, and correction/supersession behavior.
