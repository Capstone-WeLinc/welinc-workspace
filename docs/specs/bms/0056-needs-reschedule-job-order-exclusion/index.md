# Exclude Needs Reschedule bookings from Job Orders

**Status:** Exclusion implemented and locally verified. Amendment (reassign first, then request a new date, 2026-12-16): built and unit tested locally; swap, approval and rejection checked in the browser; review pending.
**Scope:** BMS Dispatch backend, Operations Job Order display, and the driver/helper Job Order API. VMMMS remains read-only and unchanged.

## Problem

Flow A sets an affected Booking to `Needs Reschedule` and its existing Job Order to `Pending`. The record can still appear in Operations Job Orders and can still be returned to the assigned driver or helpers through their team Job Order API. A pending order can also be counted as work waiting to be distributed.

## Required behavior

- Do not create or display a Job Order for a Booking whose authoritative Booking status is `Needs Reschedule`.
- Exclude these bookings from dashboard distribution candidates and driver/helper Job Order feeds.
- A Job Order is eligible for display and team delivery only when it has a complete, confirmed scheduling assignment.
- Keep the existing Booking-to-Job Order relationship and stored records. Do not delete history when a Booking needs rescheduling.
- After staff complete rescheduling and confirm a valid assignment, the Booking can return to the normal Job Order generation and distribution flow.

## Acceptance criteria

1. Job Order list, detail, counts, and dashboard distribution candidates omit bookings with status `Needs Reschedule`.
2. Driver/helper Job Order results omit those bookings, including any existing active Job Order rows.
3. Backend Job Order generation and assignment confirmation reject a `Needs Reschedule` Booking.
4. Only complete confirmed assignments are considered for automatic Job Order distribution.
5. Existing Job Order and assignment records are preserved while hidden; unrelated bookings are unchanged.
6. A rescheduled Booking can receive a Job Order after its new scheduling assignment is successfully confirmed.
7. No VMMMS source, API, database, configuration, documentation, or running container is changed.

## Amendment: reassign a truck first, then request a new date

Added 2026-12-16. The rules above (hide a `Needs Reschedule` booking from Job Orders) stay as they are. This amendment changes what staff do with such a booking. It applies when the booking was flagged because its truck became unavailable (under repair or under maintenance, Flow A, [spec 0055](../0055-flow-a-reschedule-status-sync/index.md)). The pre-trip defect hold (Flow F, [spec 0070](../0070-pre-trip-inspection-vmms-defect-handoff/index.md)) already follows the "no replacement, then Admin approval" path and is the pattern to reuse.

### What exists today (reviewed)

- Flow A sets `Needs Reschedule` through `markNeedsReschedule` (Booking service, no migration). The customer gets one email ([0067](../0067-needs-reschedule-customer-notice-and-cs-reschedule/index.md)).
- Operations cannot change a flagged booking at all: assign, confirm and Job Order creation refuse with 409 (0056, 0060, 0067). So there is **no reassignment path** today.
- Customer Support moves a flagged booking to a new date **directly, with no Admin approval** (`POST /booking/:id/reschedule-flagged`, 0067). Only a booking flagged with `rescheduleApprovalRequired` (the pre-trip hold) must go through the Admin request.
- The Admin Approval page already handles reschedule and cancel requests (`submitChange`, approve, reject). Approving applies `rescheduleUpdate`: status `Rescheduled`, new date, assignment cleared, version up. A booking can have only one pending request. Rejection is recorded with a reason.

### New behavior

1. **Reassign first.** For a flagged booking, Operations may pick another truck of the **same type the customer originally chose**, with status `AVAILABLE` (not under repair or maintenance), and with no scheduling conflict on the booking date. Operations chooses the truck; nothing is assigned automatically. The booking keeps its date and other details, the flag clears, and it returns to the normal scheduling flow with no Admin approval and no date change.
2. **No replacement truck.** Customer Support tells the customer and asks for a new date. Once the customer answers, Customer Support submits a reschedule request on the existing Admin Approval page with the booking reference, customer, original date, proposed date, reason, and the truck unavailability details. The booking date and status do not change on submission. While the request is pending, a second one cannot be submitted.
3. **Admin decides.**
   - Approve: the booking date changes, status becomes `Rescheduled`, Booking and Operations Scheduling show it, and Operations still assigns the truck (of the required type), driver, helper and other details.
   - Reject: the original date stays, status does not become `Rescheduled`, the decision and reason are recorded, Customer Support is told so they can propose another date, and the booking stays out of normal scheduling and Job Orders until resolved.

### Changes to earlier specs this requires

- **0067 section 3 (direct reschedule) no longer applies to a booking flagged for a truck problem.** A new date always needs Admin approval, so `reschedule-flagged` stops moving the date directly and Customer Support uses the request. The "Reschedule now" button in Customer Support Bookings goes back to sending a request. The customer email in 0067 section 2 stays, with the added line that Operations is looking for another truck first.
- **0056 and 0067 (Operations cannot touch a flagged booking)** gets one exception: choosing a replacement truck as described in step 1. Driver, helper, time and garage edits and Job Order creation stay blocked until the flag is cleared.

### Acceptance criteria

1. Operations can reassign a flagged booking only to a truck with the customer's original type and status `AVAILABLE`; trucks under repair or maintenance, or already booked that day, are refused.
2. Reassignment keeps the date and details, clears the flag, and sends no approval request.
3. With no suitable truck, a reschedule request from Customer Support appears in Admin Approval with the fields listed above, and the booking date and status are unchanged until a decision.
4. A second request for a booking with one pending is refused.
5. Approval sets the new date and `Rescheduled`, and the booking appears in Operations Scheduling for the remaining assignments.
6. Rejection keeps the date, records the decision and reason, notifies Customer Support, and leaves the booking out of Job Orders.
7. Booking and Scheduling dates and statuses agree after each outcome.
8. No automatic truck assignment, and no new approval screen or API where an existing one can be reused.
9. Other Booking, Scheduling and Job Order flows are unchanged.

### Decisions on the two details

- **Status after a swap: `Assigned`.** Checked in the code: Flow A only flags bookings that were `Assigned`, `Confirmed` or `Scheduled`, so a flagged booking still has its confirmed assignment (vehicle, driver, helpers, time, garage). Dispatch already lets Operations edit a booking's existing assignment and leaves its status `Assigned`. So the swap changes only the truck on that assignment, clears the `Needs Reschedule` flag, and the booking is `Assigned` again. It is not `For Plotting` (nothing needs plotting again) and not `Rescheduled` (the date did not change). The driver, helpers, time and garage stay as they were, and the Job Order then follows the normal path.
- **Where Operations picks the truck: the existing assign dialog (option A).** For a booking flagged `Needs Reschedule` the dialog opens with only the vehicle field editable, listing `AVAILABLE` trucks of the customer's original type with no conflict on the date. Driver, helpers, time and garage are read only. Saving runs the usual assignment checks, including the VMMMS maintenance check, and clears the flag. Every other refusal for flagged bookings (Job Order creation, a full re-assignment) stays. A booking flagged by the pre-trip defect hold is not handled here; it keeps requiring Admin approval.
- **No customer email on a swap.** Their date and booking are unchanged, so the customer is not emailed. Customer Support gets the usual in-app notice.

### What counts as the same truck type

A truck with a booked type stored in BMS must match the customer's type exactly. A truck with none only has its VMMMS size category, which counts as follows (the [spec 0030](../0030-year-of-demo-bookings/index.md) rule): `Medium Duty` carries `6W 14ft. with Lifter`; `Light Duty` carries `10ft. Closed Van` or `4W L300 FB Van`; `Heavy Duty` carries none. Known limit: a `Light Duty` truck with no stored type can be offered for either van.

### What was built

- **Dispatch:** `PUT /scheduling/:id/replace-vehicle { vehicleId }` (Operations only). It checks the booking is flagged for a truck problem, the date has not passed, no request is pending, and a confirmed assignment exists. The new truck must be the customer's chosen type (or the replaced truck's type if none is recorded), `AVAILABLE` in VMMMS, free on the date, and pass the usual maintenance check. It changes only the assignment's truck and the Job Order's truck label, then asks Booking to clear the flag. If Booking refuses, the old truck is put back. On success the Job Order goes back from `Pending` to `Distributed`.
- **Booking:** a new internal command `ReassignVehicle` (flagged, not Admin-approval-flagged, same assignment reference, no pending request) sets the booking to `Assigned` with the date unchanged, and writes a `truck_replaced` audit entry.
- **Booking:** `POST /booking/:id/reschedule-flagged` is removed. Customer Support's Reschedule on a flagged booking now sends a request with a reason, and the button reads **Send for approval**.
- **Web (Operations Scheduling):** a flagged, assigned booking has an enabled **Replace truck** row action. The dialog opens with only the vehicle editable, listing available trucks of the same type; time, delivery type, garage, driver and helpers are read only.
- **Not done:** crew members are not notified of the truck change (the existing crew notices are about people, not trucks).

## Amendment: crew notice and the Scheduling note (2026-12-16)

### Crew notice

When Operations changes a trip's truck, the driver and helpers who stay on the trip get an in-app notice, `Your truck was replaced`, naming the booking, date, old truck and new truck. It is sent by **Replace truck** and by a normal Edit that changes the truck. A failed change sends nothing.

### The note on a flagged booking

The truck reason no longer shows under the status badge. It shows in the row's Action Menu (and the calendar card), one note at a time:

- **A replacement truck is available:** the truck reason only, for example `Truck NFX 9306 is under repair in VMMMS.`
- **No replacement truck is available** (or the pre-trip hold): only `Since no truck is available for reassignment, CS needs to reschedule this booking first.` **Replace truck** is not offered.
- **The service date has passed:** unchanged.

A replacement is available when a truck of the same type is `AVAILABLE`, not on another assigned trip that day, and needs no more helpers than the trip has. The server still makes the final check, including maintenance holds.

A swap also removes the old truck's Flow A impact record. Without this, BMS flagged the booking again seconds after the swap, before the next fleet check had cleared the record (found in the browser check).
