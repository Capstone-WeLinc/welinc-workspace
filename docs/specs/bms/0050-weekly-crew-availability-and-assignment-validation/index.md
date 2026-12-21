# 0050. Weekly team availability and assignment validation

**Date**: 2026-12-03<br>
**Status**: Merged. In Transit and Scheduling crew status by time added 2026-12-19 (AC-19, AC-20), built and tested locally, not yet in a pull request. Branches: `BMS/weekly-crew-availability-0050` in `welinc-backend-bms`, `welinc-web-bms`, and `welinc-mobile-bms` (each into `development`); workspace branch: `BMS/weekly-crew-availability-0050` (into `main`).<br>
**Scope**: BMS mobile Driver/Helper availability and leave-request tracking, web Vehicle & Team Availability/Scheduling/Job Order, and backend assignment validation using the existing Shared Auth, personnel, leave, booking, and vehicle relationships.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

## Summary

Drivers and Helpers manage their own recurring weekly availability in the mobile app. Dispatch persists each person's schedule and uses it when showing date-specific crew status and validating assignments. The web Vehicle & Team Availability page reads those same saved records. Approved leave and existing assignment/timing checks remain in force.

Approved leave does not silently remove a crew member from an existing confirmed assignment. The shared Scheduling page and Job Order surfaces flag the affected booking; Operations selects and saves a replacement. Reassignment clears the conflict, and an affected Job Order PDF remains unavailable until then.

Planned leave only takes effect after Admin approves it. Emergency leave takes effect as soon as it is filed. When either affects a confirmed trip, Operations receives a "Crew conflict: reassign trip" notification identifying the booking and affected crew role/status and linking to Scheduling.

## User stories

- As a Driver or Helper, I can save my own recurring weekly work days and see them when I return to the screen.
- As Operations, I can see which Drivers and Helpers are eligible for a selected service date and why someone cannot be assigned.
- As Operations, I cannot assign a Driver, Helper, or vehicle when their schedule, approved leave, or another booking conflicts with the booking being assigned.
- As Operations, I can keep existing confirmed bookings when a team member changes their future weekly availability, while being alerted to assignments that need review.

## Acceptance criteria

- **AC-1 — Own weekly schedule:** The existing mobile Set Availability screen supports Monday through Sunday for both Drivers and Helpers. Each signed-in person can view and update only the schedule associated with their existing personnel record and authenticated identity.
- **AC-2 — Edit and save:** Existing schedules are read-only until the user chooses Edit. Save Changes persists the user's updated weekly schedule, shows a success message only after a successful save, and reports save failures explicitly.
- **AC-3 — Persistence and separation:** Reopening the screen shows the last saved schedule. Driver and Helper schedules are distinct and stored per person, not shared by role or across personnel.
- **AC-4 — Existing relationship discovery:** The established authenticated-user-to-Driver/Helper relationship is reused. No guessed personnel identifier, duplicate relationship, or redundant user/employee column is introduced.
- **AC-5 — Shared source of truth:** The web page reads saved availability from the backend/database used by mobile. Status rendering is not hardcoded or represented by mock statuses; demo schedules are persisted records.
- **AC-6 — Date selection and status:** Operations can choose a service date on the Vehicle & Team Availability page. Driver and Helper statuses update when that date changes and are computed from the saved weekly schedule, approved leave, and applicable booking assignments.
- **AC-7 — Status meanings:** `AVAILABLE` means the person's weekday schedule includes the selected date and there is no approved leave or conflicting assignment. `UNAVAILABLE` means the person did not select that weekday. `ON LEAVE` means approved leave covers the date. `ON DUTY` means an existing assignment conflicts with the relevant date or service schedule. Statuses are dynamic; pending and rejected leave do not make a person unavailable.
- **AC-8 — Preserve personnel cards:** The existing card layout and design remain. Cards continue to show relevant existing information: name, role, contact number, Driver license and assigned truck when applicable, computed status, and View details.
- **AC-9 — Validate booking date and time:** Before assignment is saved, the backend uses the booking's persisted Service Date to determine its weekday and checks each selected person's weekly schedule and approved leave. Existing dispatch timing and vehicle-conflict checks remain authoritative for interval/resource conflicts; do not duplicate or replace those rules.
- **AC-10 — Leave precedence:** Only approved leave covering the service date blocks assignment. Approved leave takes priority over weekly availability. Pending or rejected requests do not block assignment. Leave submission continues to use the existing leave workflow and starts in pending status.
- **AC-11 — Person and vehicle conflicts:** The backend rejects a Driver or Helper who is not available on the service weekday, has approved leave, or has an overlapping assignment. It rejects a truck with a conflicting assignment. Non-overlapping assignments remain eligible when the existing scheduling model provides enough detail to establish that they do not conflict.
- **AC-12 — Clear validation feedback:** A rejected assignment identifies the unavailable person or vehicle and the reason, including the service date where useful. If both selected personnel are ineligible, the response identifies both. Operations can select a different eligible person.
- **AC-13 — Immediate and repeated validation:** The assignment UI identifies eligible and ineligible choices and shows known reasons. It rechecks when the service date or selected Driver/Helper changes and on save. Backend validation is authoritative even when a request bypasses the UI.
- **AC-14 — Existing assignments preserved:** Changing weekly availability does not cancel or alter confirmed bookings. Date-specific crew status reflects existing assignments. If approved leave overlaps a confirmed assignment, keep the assignment until Operations saves a replacement; show the conflict in Scheduling and Job Orders and clear it after reassignment.
- **AC-15 — Existing workflows retained:** Keep existing auth, booking assignment, leave approval, vehicle management, and page design behavior except for the changes required above. Reuse existing APIs/components where appropriate; do not rebuild either page.
- **AC-16 — Data-change justification:** Any new table, column, migration, or API relationship is described with its reason and its compatibility impact before implementation. Existing identifiers and established relationships are not renamed or replaced.
- **AC-17 — Mobile leave-request status:** After filing a leave or emergency request, the mobile app preserves its details in My Leave Requests and shows `Pending`, `Approved`, or `Rejected` from the server. An offline submission is shown as `Waiting to sync`, not as a server-confirmed status.
- **AC-18 — Admin decision notes:** Admin can add an optional note of up to 500 characters when approving a crew leave or emergency request. Rejection continues to require a reason of up to 500 characters. Both are saved with the decision and audit event and are visible in Approval History.
- **AC-19 — In Transit vehicles (2026-12-19):** A vehicle is shown as **In Transit** when its assigned driver has started the trip from the mobile app (a recorded trip start in the last 24 hours whose booking is not Completed or Cancelled). Maintenance and repair still win. Vehicle & Team Availability shows an "In Transit" badge and a status filter option, with its crew and current assignment in the details. Team (driver and helper) availability gets no In Transit status and is unchanged. The Scheduling assign window does not offer an In Transit truck (it has no truck status dropdown). Trip start itself is specs [0070](../0070-pre-trip-inspection-vmms-defect-handoff/index.md) and [0083](../0083-vmms-trip-number-coding/index.md); the badge colour follows [0076](../0076-status-colours-dashboard-chart-ui/index.md) (blue).
- **AC-20 — Crew status by service date and time in Scheduling (2026-12-19):** In the Scheduling assign window only, a driver or helper who already has a booking that day shows **On Duty** only when that booking's pickup time clashes with the one being assigned (the existing timing check: pickup gap, driving and on-site time). If the times fit, they show as Available. A clash shows On Duty with the "Busy with BN-… (pickup …)" note; when the timing cannot be checked, the day-level "Already assigned" note stays. The Vehicle & Team Availability statuses, badges, filters and logic are unchanged, and server validation is unchanged.
- **AC-21 � In Transit in the Scheduling Filters (2026-12-20):** The Scheduling list's Filters panel has an **In Transit** status. A booking is In Transit while its driver's started trip is open (the same rule as AC-19: trip started in the last 24 h, booking not Completed or Cancelled). It is matched to that exact booking, not to every booking of the same truck, and such a booking is not also listed under Assigned. The vehicle rows from `/bms/config/vehicles` carry `inTransitBookingUuid` for this.
- **AC-22 � In Transit route for VMMMS (2026-12-20):** `GET /bms/integrations/vmms/fleet/in-transit` lists the trucks on a started trip (`vmmsVehicleId`, `bookingNo`, `startedAt`, plus `generatedAt`), by the AC-19 rule. Service token from client `vmms` with the new scope `fleet.in-transit.read` (to be granted by the auth owners); no write-back and no change to truck status. VMMMS shows the label only. Contract: [BMS-VMMMS integration, Flow A](../../../integration/bms-vmms-integration.md).
- **AC-23 - In Transit shows on the booking badge (2026-12-21):** In the Scheduling list, the booking dialog and the calendar, an In Transit booking's badge reads **In Transit**, not Assigned, so it matches the In Transit filter. The filter itself (AC-21) is unchanged. The In Transit colour is grey everywhere (badge, calendar, Vehicle Availability), as For Plotting ([spec 0076](../0076-status-colours-dashboard-chart-ui/index.md)).
- **AC-24 - Truck is Assigned once its crew is set (2026-12-21):** Vehicle Availability and the vehicle list show a truck as **Assigned** while it has an open assignment (pending, confirmed or releasing) dated today or later, with its driver and as many helpers as the truck requires. Before, only an assignment dated today counted, so a truck with crew assigned for a later day stayed Available. In Transit, Under Maintenance, Under Repair and number coding still win. It is computed on read from the dispatch assignments, so nothing new is stored and the page, API and filter agree. This replaces the "booked today" rule of [spec 0032](../0032-availability-db-count-and-paging/index.md).

## Feature design

### Mobile weekly availability (implemented)

- The existing Set Availability flow supports all seven recurring weekdays for Driver and Helper roles.
- Saved values are loaded for the authenticated person's existing personnel record; Edit enables changes and Save Changes persists them through Dispatch.
- Failed/offline writes are surfaced separately from server-saved schedules and can be retried from the local queue.
- The existing File a Leave workflow remains separate. Approved leave affects date-based availability and assignment checks; pending planned leave does not.
- After filing leave, the mobile app keeps the request details/status visible in My Leave Requests instead of leaving the user with a blank form. Offline submissions remain identifiable as waiting to sync.

### Web availability (implemented)

- The existing Vehicle & Team Availability cards remain and show each person's saved available weekdays in the card and details view.
- The shared CS date picker is used for service-date selection; the Service date label is aligned with the control.
- Status and reasons update from server data when the selected date changes. The backend remains authoritative for assignment eligibility.

### Booking assignment validation and leave conflicts (implemented)

- Authenticated `GET /crew-availability/self` and `PUT /crew-availability/self` let a linked Driver or Helper read and save their own weekly schedule through the BMS gateway.
- Dispatch resolves each Driver and Helper through the existing personnel relationship and checks weekday availability and approved leave against the booking's Service Date. Existing timing and vehicle checks continue to cover their established conflicts.
- The assignment UI displays known eligibility reasons and the backend revalidates on save.
- Confirmed assignments are not automatically cancelled or rewritten when availability changes.
- The shared Scheduling page used by both Admin and Operations displays leave conflicts in the list, calendar, and details. Operations can open reassignment from details; Admin can view the warning.
- Job Order list/details show affected crew conflicts, and the affected Job Order PDF is held until reassignment.
- Filing an emergency that affects an assigned trip, or approving planned leave that affects one, sends Operations a "Crew conflict: reassign trip" notice naming the booking and affected Driver/Helper. The emergency notice states it is in effect; the planned-leave notice states it is approved. Both link to Scheduling.
- Conflict data refreshes periodically and when the page regains focus; a successful reassignment triggers an immediate refresh.
- These leave-specific behaviors are part of the unpushed 0050 implementation; this spec is the single source for the changes and does not amend earlier spec contracts.
- The mobile leave form retains each submitted request's details and server status (`Pending`, `Approved`, or `Rejected`) in My Leave Requests. Offline submissions are marked `Waiting to sync` until confirmed by Dispatch.

### Admin leave-decision notes (implemented 2026-12-11)

- The Admin Approvals panel accepts an optional note when approving crew leave or an emergency; rejection still requires a reason. Both inputs are limited to 500 characters.
- The booking-service approvals API forwards the approval note to Dispatch. Dispatch stores it in the existing decision-reason and leave-event audit fields, which are shown as a Decision note in Approval History.
- No database migration or leave-status change is required.

### Data and integration discovery gate

Discovery confirmed the mobile `weekly_availability` table is local SQLite data keyed by the signed-in user and is not synchronized to the server. Dispatch has no server-side weekly schedule. Shared Auth identities map to the existing Driver/Helper records through their unique `userId`; leave already uses the polymorphic `crewType` + `crewId` convention without a foreign key because the two roles live in separate tables.

The Dispatch migration adds `crew_weekly_availability` rows keyed by the existing `crewType` + `crewId` pair and weekday, with a unique constraint preventing duplicate person/day records. It adds no second auth/user identifier or assumed foreign key. Self-service routes resolve the authenticated identity to its active personnel record before reading or writing. Booking date validation uses the existing Service Date; existing timing and vehicle contracts were retained.

## Edge cases

- **No schedule saved:** Treat unselected weekdays as unavailable; do not infer availability from role, another person's schedule, or hardcoded defaults.
- **Approved leave on a normally available weekday:** Show `ON LEAVE` and reject the assignment for that date.
- **Pending or rejected leave:** Do not block availability or assignment.
- **Unavailable weekday and approved leave:** Show the more specific `ON LEAVE` reason when approved leave covers the selected date; assignment remains blocked either way.
- **Existing overlapping assignment:** Show `ON DUTY` where applicable and reject the conflicting assignment. A schedule-compatible person remains assignable when the service intervals do not overlap.
- **Weekly schedule changed after a future assignment was confirmed:** Preserve the assignment and flag it for Operations review.
- **Approved leave overlaps a confirmed trip:** Preserve the assignment until Operations selects and saves a replacement. Show a reassignment warning and do not treat the current crew as reassigned automatically.
- **Date or personnel changes while assigning:** Refresh the eligibility checks and reasons for the currently selected booking date and personnel.
- **Direct API assignment attempt:** Backend applies the same checks and rejects ineligible personnel or vehicle selections.
- **Existing relationship cannot be resolved:** Stop schema/API implementation and document the blocker rather than creating a guessed foreign key.

## Not in this change

- Replacing Shared Auth or changing how authenticated users map to Driver or Helper records.
- Renaming existing identifiers, changing established foreign keys, or adding duplicate personnel relationships.
- Rebuilding the mobile availability or web Vehicle & Team Availability pages from scratch.
- Automatically cancelling or changing existing confirmed bookings after a schedule edit.
- Treating pending/rejected leave as approved or introducing a second leave-request workflow.
- Hardcoding personnel availability or using mock statuses as a substitute for persisted records.

## Affected repositories

| Repository | Area | Implemented change |
|---|---|---|
| `welinc-mobile-bms` | Set Availability and existing File a Leave integration | Read/write weekly schedules, retain queued offline changes, and show submitted leave details/status |
| `welinc-web-bms` | Vehicle & Team Availability, shared Scheduling, Job Order, and Admin Approvals | Show saved weekdays and date-based statuses; display crew-leave conflicts and reassignment actions; allow Admin decision notes |
| `welinc-backend-bms` | Dispatch schema, crew/leave, assignment, and booking approvals APIs | Persist schedules using existing personnel IDs; enforce weekday/leave eligibility and report affected assignments; forward Admin approval notes to existing Dispatch decision fields |
| BMS repositories | Tests | Cover availability persistence/status, leave precedence, assignment validation, and conflict notifications |

## Deploy notes

Apply the Dispatch availability migration before relying on server-backed schedules. Seeded demo schedules are persisted rows and are created only when a demo crew member has no saved schedule; rerunning the seed preserves existing choices. Deploy Dispatch/gateway support before the clients. After deployment, verify mobile saves reach Dispatch and the Web reads the same schedule. Existing confirmed assignments remain intact; leave conflicts require an Operations reassignment rather than automatic removal.

The Admin decision-note follow-up needs the updated booking service and web app. Dispatch already persists decision reasons and audit notes, so it requires no migration for this follow-up.
