# Flow A keeps booking and Job Order statuses synchronized

**Status:** Implemented; focused backend and web verification passed.
**Scope:** BMS backend, BMS web, and the BMS–VMMMS integration contract in `welinc-workspace`. VMMMS remains read-only and unchanged.

**Later change:** [spec 0067](../0067-needs-reschedule-customer-notice-and-cs-reschedule/index.md) lets the customer be emailed once when a booking is first flagged, which replaces the customer-email part of acceptance criterion 5. Nothing else here changes.

## Problem

Flow A currently records an affected booking in BMS dispatch's `vmms_work_impacts` table and displays a separate “Needs update” badge. The persisted Booking remains `Assigned`, and its Job Order can remain `Distributed`. The Operations Scheduling, Customer Support Booking, and Job Order views therefore disagree with the work-impact state stored by Flow A.

## Required behavior

When Flow A identifies an affected assigned booking, BMS must persist and display:

| Record | Status while affected |
|---|---|
| Booking | `Needs Reschedule` |
| Corresponding Job Order, when present | `Pending` |

The Booking status is owned by the BMS booking service. The Job Order status is owned by the BMS dispatch service. The change must travel through BMS's authenticated internal API boundary and persist in each service's database. A frontend-only label does not satisfy this requirement.

The status must appear in Operations Scheduling, Customer Support Bookings, and the Operations Job Order list. Booking filters, counts, list results, and badges must recognize `Needs Reschedule`. The Job Order list must show the persisted `Pending` status and preserve its existing Booking relationship.

## Flow A rules to preserve

- Affect only confirmed assigned bookings inside the current Flow A detection window.
- For an unavailable truck, use a future `expectedBackAt` from the BMS vehicle dispatch profile; otherwise use the next seven Manila calendar days.
- For a deactivated or deleted truck, affect every upcoming trip.
- Notify Operations and Customer Support once per new impact; retries and repeated reconciliation must not duplicate notifications.
- Do not change booking discrepancy flags, the Job Order `needsUpdate` edit flag, assignments, or unrelated records as a side effect of status synchronization.
- Keep the existing Flow A behavior that clears the VMMMS impact when its cause resolves. Clearing that impact does **not** restore the Booking or Job Order status: they stay `Needs Reschedule` and `Pending` until staff resolve them.
- Flow A must not receive or use VMMMS maintenance dates. No VMMMS code, API, configuration, database, migration, seeder, documentation, or container is changed or restarted.

## Acceptance criteria

1. An affected assigned Booking is persisted as `Needs Reschedule` and appears with that status in Operations Scheduling and Customer Support Bookings.
2. Its corresponding Job Order is persisted as `Pending`; the same booking-to-Job-Order relationship is used in the Job Order list.
3. `Needs Reschedule` is supported by the booking list API, status filter, counts, frontend status type, and badge.
4. Only affected assigned records change. Unaffected bookings and Job Orders retain their existing status and flags.
5. Reconciliation and event retries are idempotent and do not create duplicate notifications or unintended booking approval, cancellation, customer-email, assignment, or Job Order distribution workflows.
6. When the truck becomes available and the VMMMS impact is cleared, Booking `Needs Reschedule` and Job Order `Pending` remain until staff resolves them.
7. Existing `expectedBackAt`, seven-Manila-calendar-day fallback, and deactivated/deleted-truck behavior remain unchanged.
8. No VMMMS repository, database, container, or service is modified or restarted.
