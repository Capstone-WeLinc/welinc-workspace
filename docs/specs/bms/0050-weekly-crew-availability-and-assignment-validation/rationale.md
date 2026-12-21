# 0050. Rationale: Weekly crew availability and assignment validation

Decision record for [index.md](index.md). The index is the build contract.

## Context

Drivers and Helpers need recurring weekly schedules that are saved from mobile and visible to Operations in the web application. Those schedules must affect booking eligibility along with approved leave, existing assignments, and vehicle conflicts. The project already has Shared Auth and personnel, leave, booking, and vehicle relationships; the feature must integrate with those structures rather than guessing new identifiers or duplicating relationships.

## Decision 1: use the existing personnel relationship

### Option 1: introduce a new user or employee identifier

**Pros:** A new relationship could appear straightforward to use in a feature-specific table.

**Cons:** It may duplicate or conflict with the established authenticated-user-to-personnel relationship, and can associate availability with the wrong identity.

**Rejected.**

### Option 2: discover and reuse the existing relationship (chosen)

**Pros:** Mobile ownership checks, web personnel records, leave, and assignments remain connected through the project's source-of-truth relationships.

**Cons:** Implementation must inspect the schema, entities, and service ownership before deciding whether any migration is needed.

## Decision 2: persisted per-person weekly availability

### Option 1: use hardcoded or manually maintained statuses

**Pros:** Minimal initial implementation effort.

**Cons:** Mobile changes would not reliably reach the web application, schedules would not be individual, and assignment validation could disagree with the displayed status.

**Rejected.**

### Option 2: save a recurring schedule for each personnel record (chosen)

**Pros:** Mobile, web, and backend assignment checks share the same saved schedule; Drivers and Helpers each have individual records.

**Cons:** Existing storage must be checked first. If it cannot represent per-person weekday values, a justified schema change is required.

## Decision 3: backend is authoritative for assignments

### Option 1: filter choices in the web client only

**Pros:** The UI can immediately hide or label known ineligible choices.

**Cons:** Direct requests or other application interfaces can bypass client checks, and data may change between selection and save.

**Rejected.**

### Option 2: use client feedback plus backend validation (chosen)

The UI shows eligibility and reasons and refreshes checks when booking inputs change. The backend rechecks the booking's service date and interval, weekly schedules, approved leave, existing personnel assignments, and vehicle conflicts before saving. Client-side filtering improves usability but is not an authorization or consistency boundary.

## Decision 4: approved leave overrides the recurring schedule

Pending leave is a request, not an approved absence; rejected leave has no availability effect. Approved leave covering the booking date blocks assignment even when the person's weekly schedule includes that weekday. The existing leave workflow and personnel relationship remain the source of leave records and approval state.

## Decision 5: availability changes do not rewrite confirmed work

Changing a recurring schedule affects future eligibility but does not silently cancel or alter already confirmed bookings. A crew member with an existing assignment remains visible as assigned; date-based availability also reflects the existing duty. For an approved-leave conflict, retain the assignment until Operations chooses and saves a replacement. Scheduling and Job Order surfaces show the conflict, and the warning clears after reassignment. This avoids silently dropping a trip's crew without selecting a replacement.

## Decision 6: keep the current page and card design

The web page retains its existing Vehicle & Team Availability card layout and information. It uses the shared CS booking date picker, shows each person's recurring available days on the card and detail view, aligns the Service date label with the picker, and computes selected-date status from saved schedules, approved leave, and relevant assignments. The existing mobile availability screen is extended rather than rebuilt.

## Decision 7: initialize only known demo crew schedules

The repeatable development crew seed initializes varied, persisted weekday rows for known demo Drivers and Helpers only when that person has no saved schedule. This makes demo availability visible and testable without marking non-demo personnel available or overwriting a crew member's choices.

## Decision 8: approved-leave conflicts require an explicit reassignment

Filing an emergency that affects an assigned trip, or approving planned leave that affects one, must notify Operations and make the trip visible, but neither event chooses a replacement crew member. Keep the existing assignment until Operations saves a replacement; label the conflict in the shared Scheduling list, calendar, and details, and in Job Order list/details. Hold the affected Job Order PDF until the conflict clears. The notification names the booking and affected crew role, identifies emergency leave as immediately in effect or planned leave as approved, and opens Scheduling.

## Decision 9: preserve mobile leave-request details and status

Submitting a leave request must not strand the crew member on an empty form with no way to check the request. Keep the request details in My Leave Requests and show the server's `Pending`, `Approved`, or `Rejected` state. When offline, label the local queued request `Waiting to sync` so it is not confused with a server-confirmed request.

## Data-change gate

The existing mobile `weekly_availability` table is a local cache, not a server source of truth, and Dispatch had no weekly schedule table. Shared Auth links its user id to Driver and Helper records through the existing unique `userId`; the leave model already associates either personnel type using `crewType` and `crewId` without a foreign key.

The implementation adds one Dispatch row per crew member and weekday, using the established leave relationship convention and a unique constraint on `crewType`, `crewId`, and `weekday`. This is necessary for web reads and authoritative booking checks to see mobile changes. It adds no new `userId`/`employeeId` column and does not change existing personnel, leave, booking, or vehicle relationships. The service date is the weekday-validation input; existing timing and vehicle-conflict behavior remains in place.

## Decision 10: record Admin notes on leave decisions

Admin can include an optional note when approving leave or emergency requests; rejection continues to require a reason. These notes explain the decision and belong in the request's history. Reuse Dispatch's existing `decisionReason` and leave-event `reason` fields, which already support both decisions, rather than adding a migration or changing the leave workflow. Keep this note behavior scoped to crew approvals; other approval types retain their existing behavior.

## Decision 11: In Transit vehicles, and crew status by time in Scheduling (2026-12-19)

- **In Transit comes from the trip start BMS already records** (`bms_pre_trip_starts`), not from a new column or a VMMMS call. It is worked out when the fleet list is read. A start older than 24 hours is ignored so a trip whose completion was never recorded does not stay In Transit for ever. If the booking service cannot be read, the truck still shows In Transit rather than disappearing.
- **The vehicle's own status is untouched.** `isInTransit` is an extra flag, so assignment checks that read the VMMMS status are unaffected. A VMMMS status of IN_TRANSIT now also reads In Transit (it read Assigned before).
- **Teams get no In Transit.** Drivers and helpers keep Available, On Duty and On Leave.
- **No truck status filter in the Scheduling assign window** (a dropdown was tried on 2026-12-19 and removed on 2026-12-20 at the team's request); In Transit trucks are simply not offered. The status shows in the Scheduling list's Filters panel instead (AC-21).
- **Crew status by time is display-only and Scheduling-only.** The Availability page still says On Duty for anyone booked that day. The assign window already ran the pickup-time check for every person, so it now uses that result to decide whether On Duty is true for this booking. Assignment validation did not change.

## Decision 12: A read route so VMMMS can show In Transit (2026-12-20)

- **BMS decides In Transit, VMMMS only shows it.** So VMMMS reads from BMS rather than BMS writing a truck status into VMMMS, which would change VMMMS's availability rules and flag trips.
- **A new scope, `fleet.in-transit.read`,** because the `vmms` client holds no read scope for BMS today. The grant belongs in the shared auth service (not ours), so the BMS side only checks the scope.

## AC-23 and AC-24 (2026-12-21)

The badge took only the schedule's own status, which is Assigned for every booked row; In Transit comes from the vehicle list, so the filter knew it and the badge did not. The badge now takes the same flag the filter uses. For trucks, the Assigned flag was read for today's date only; widening it to today onward, and requiring the crew, makes it follow the assignment itself.
