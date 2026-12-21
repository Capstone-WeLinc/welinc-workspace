# Verify: BMS pre-trip inspection and VMMMS defect handoff · spec 0070

Checklist derived from [spec 0070 acceptance criteria](index.md). The BMS checklist and failed-inspection policy were approved for local and staging capstone testing on 2026-12-08. The checklist defaults to `ACTIVE`; set `BMS_PRE_TRIP_CHECKLIST_STATUS=DRAFT` to disable it in an environment. Do not enable the VMMMS sender before contract and access approvals.

## Implementation evidence in this code cut

- [x] Add BMS-local inspection, hold-review, and explicit trip-start persistence models with a migration file; the migration is applied to the local dispatch database only.
- [x] Default the checklist to `ACTIVE`, retain an explicit `DRAFT` override, and cover both states in backend tests.
- [x] Add driver-only, assignment-bound inspection/checklist and trip-start endpoints; all-pass and failed inspections have separate outcomes, and failures create an independent hold.
- [x] Reject trip start while an open hold exists; keep the existing job-order lifecycle status unchanged.
- [x] Add Operations/Admin-only hold review and clearance that requires a latest pass for the current vehicle and stores reviewer, reason, and time.
- [x] Add the driver **Pre-trip Inspection** entry point and the Operations job-order detail review surface.
- [x] Backend tests cover failed-inspection hold creation and trip-start blocking.
- [x] Mobile disables **Start trip** unless the job order service date is today in Asia/Manila; backend rejects a new trip start for dates before or after today.
- [x] Record the approved `bms-pretrip-v1` severity mapping: critical for tire, wheel, brake, steering, visible leak, and fuel/exhaust failures; high for other items; low unused.
- [x] Implement the transactional failed-inspection outbox, authenticated sender, retry tracking, delivery status, and Admin retry path; delivery defaults to disabled.
- [x] In local Compose, submit a failed inspection and verify one outbox row is stored as `BLOCKED` / `FLOW_F_DELIVERY_DISABLED` (2026-12-08). Dispatch became healthy after Prisma Client was regenerated inside its container.
- [x] Require a non-empty note for each failed item in the backend; focused tests reject missing and whitespace-only notes.
- [x] Return the latest saved inspection for the currently assigned driver and vehicle when the checklist is reopened.
- [ ] Add private BMS attachment upload/storage and verify authorized viewing/retention. Attachments are excluded from this text-only local test; decide their storage/retention before implementing them.
- [x] Perform authenticated mobile submission and Operations/Customer Service web end-to-end testing against local development. The BMS owner reports the local inspection and reschedule-approval flow passed; this does not establish joint VMMMS acceptance.

## Ownership and checklist approval

- [x] Record BMS owner approval of the current text-only checklist, stable item codes, and driver-safe wording for local and staging capstone testing (2026-12-08); future checklist changes still require review.
- [x] Record BMS owner approval of the failed-inspection hold/block policy for local and staging capstone testing (2026-12-08), including passing reinspection, authorized clearance, reason, and audit.
- [x] Confirm the local implementation has no exceptional override path; VMMMS responses cannot clear a BMS hold.
- [x] Confirm the BMS Operations job-order detail page has a separate **Pre-trip Inspection / Dispatch Readiness** section, and any job-order list badge is distinct from the lifecycle status.
- [x] Confirm the BMS review surface shows the assigned vehicle, inspection outcome/time, failed items, current hold, and appropriate inspection history without sending full inspection data to VMMMS.
- [ ] Confirm checks do not require drivers to disassemble components, use mechanic-only tools, touch hot/moving parts, or perform an unsafe road test.
- [ ] Confirm the checklist's goal is reducing preventable roadside breakdown risk, not guaranteeing a breakdown cannot occur or replacing scheduled maintenance/mechanic inspection.
- [x] Backend tests verify the inactive draft cannot be used to submit an inspection or start a trip.

## Assignment, inspection, and trip start

- [ ] As the assigned driver, open a confirmed active job order and verify the vehicle displayed is the one assigned.
- [ ] Reopen after submission; confirm the saved result is restored and no fresh inspection form is shown. For a failed result, confirm reinspection requires the explicit **Start a new inspection** action.
- [ ] Confirm the job-order action is labelled **Pre-trip Inspection** and opens the checklist without immediately starting the trip.
- [ ] Confirm a helper, unassigned driver, inactive driver, or driver with a different assignment cannot submit an inspection or start the trip.
- [ ] Confirm the driver cannot choose or substitute a vehicle.
- [ ] Submit an all-pass inspection and confirm no trip-start record is created until the driver explicitly selects **Start trip**.
- [ ] Leave an item unanswered or interrupt submission; confirm no pass or trip-start record is created.
- [ ] Complete an all-pass inspection; confirm the full record is retained in BMS, no VMMMS event is created, and the trip remains unstarted until **Start trip** is selected. Partly observed in staging 2026-12-20: an all-pass inspection sent nothing to VMMMS (tester report); retention and the unstarted trip were not checked.
- [ ] Complete and submit a passing inspection before the service date; confirm it is retained, but **Start trip** is disabled with an explanation. On the service date, confirm the button becomes enabled and starting the trip succeeds.
- [ ] Confirm a direct start-trip API request is rejected both before and after the service date, even if the mobile UI is bypassed; confirm the request succeeds on the service date.
- [ ] Complete an inspection with a failed item; confirm the BMS hold is applied and trip start is rejected. Partly observed in staging 2026-12-20: the hold was applied and shown on the job order; the start rejection was not checked.
- [ ] Confirm submission is blocked when a failed item has no note or only whitespace, and that the selected **Defect found** control is clearly red while **Pass** retains its existing styling.
- [ ] While held, confirm the job order remains active and assigned, its existing PENDING/ONGOING status is not repurposed, and a distinct trip-readiness hold is displayed.
- [ ] Confirm the job order is not marked completed/cancelled and no trip-start record is created while held.
- [ ] Address the defect and submit a new inspection; confirm the hold cannot be cleared via the recommended path unless the new inspection passes for the currently assigned vehicle.
- [ ] Clear a held inspection only as an authorized BMS role after the required passing reinspection; confirm a reason, actor, and time are audited.
- [ ] Confirm an unauthorized user cannot clear a hold.
- [ ] From an open hold, select **Reassign vehicle** and confirm Scheduling opens the same booking's assignment editor.
- [ ] As Operations, confirm no suitable replacement vehicle is available and request Customer Service follow-up; confirm the booking becomes **Needs Reschedule**, one internal notification is created, no customer email is sent, and the trip-readiness hold remains open.
- [x] Click the notification and confirm Customer Service lands on the rescheduling form for that exact booking; submitting a date change creates a pending Admin approval request and does not email the customer. Locally tested per the BMS owner.
- [ ] Approve the request as Admin and confirm the booking date changes and the customer is emailed; reject it and confirm the booking remains **Needs Reschedule** without a customer email.
- [ ] Repeat the same Customer Service follow-up request and confirm the notification is deduplicated and the booking remains **Needs Reschedule**.
- [ ] If the assigned vehicle cannot be made ready, verify Operations uses the existing reassignment/rescheduling workflow; drivers cannot substitute a vehicle, and a replacement assignment requires a new inspection.
- [ ] Confirm the original failed inspection remains in the audit history after reinspection, reassignment, or hold clearance.
- [ ] Confirm any exception to passing reinspection follows an explicitly approved, audited BMS override policy.
- [ ] Confirm hold clearance is available only to approved BMS Operations/Fleet roles, requires the approved reinspection/override conditions and a reason, and records actor, decision, reason, and time.
- [ ] Confirm BMS staff clearance occurs in BMS and remains independent of VMMMS Operations confirmation/dismissal.
- [ ] Confirm the inspection retains the exact checklist version and item definitions after a newer version is published.
- [ ] Confirm trip start is distinct from date-derived job-order `ONGOING` status.
- [ ] Verify offline behavior only against the approved BMS policy; queued data must not be shown as server-accepted or VMMMS-reviewed.

## Failed-item event and VMMMS review

- [x] With `BMS_VMMS_FLOW_F_ENABLED=false`, backend tests verify the sender makes no VMMMS call; a local failed-inspection event remains blocked in the outbox.
- [ ] Before enabling delivery, approve route, service identity, audience, scope, payload/response, validation, idempotency, retry, retention, and limits with both system owners and shared-auth/gateway owners.
- [x] Confirm a new failed inspection creates exactly one durable immutable outbox event while delivery is disabled; verified in the local database on 2026-12-08.
- [x] After route/grant approval, verify an authorized end-to-end send receives `202` and appears as pending review in VMMMS. Observed in staging 2026-12-20: a failed tires item (CRITICAL) was `DELIVERED` per the tester and shown in VMMMS as pending; the HTTP status was not captured in a screenshot.
- [ ] Confirm the event includes only approved inspection/trip/vehicle/version/time and failed-item fields; exclude customer, booking, route, driver identity, full answers, and attachments.
- [ ] Confirm failed-item codes are unique and belong to the exact submitted checklist version, severity uses an approved mapping, and completion time is UTC. Partly observed in staging 2026-12-20: `TIRES_VISIBLE_CONDITION` arrived as CRITICAL under `bms-pretrip-v1` with a UTC completion time; uniqueness was not tested.
- [ ] Retry identical content and verify the same event ID and body are used. Reuse an ID with changed content and verify conflict handling.
- [ ] Verify a different event ID cannot create a second VMMMS review for the same inspection once the receiver contract enforces this rule.
- [ ] Confirm delivery acceptance is not displayed as VMMMS review approval, defect resolution, vehicle status change, or BMS trip readiness.
- [ ] Confirm VMMMS confirm/dismiss actions require an Operations reason and do not automatically alter BMS dispatch state, VMMMS vehicle status, schedules, odometer, or work orders.
- [ ] Verify correction after acceptance follows an approved supersession/version rule and never mutates accepted evidence.

## Regression and boundaries

- [ ] Existing assignment, job-order display/status, completion, post-service, and sync workflows still work.
- [ ] No cross-system database access, user-token impersonation, caller-selected VMMMS actor, or arbitrary attachment URL is introduced.
- [ ] No unapproved route, shared-auth grant, migration deployment, or joint runtime acceptance is claimed.
