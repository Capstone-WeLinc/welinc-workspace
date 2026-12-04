# Exclude Needs Reschedule bookings from Job Orders

**Status:** Implemented and locally verified
**Scope:** BMS Dispatch backend, Operations Job Order display, and the driver/helper Job Order API. VMMS remains read-only and unchanged.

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
7. No VMMS source, API, database, configuration, documentation, or running container is changed.
