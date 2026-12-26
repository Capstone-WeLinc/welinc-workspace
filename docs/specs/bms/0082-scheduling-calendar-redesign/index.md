# 0082: Scheduling calendar with Month, Week and Day views

**Status:** pushed, not yet in a pull request. Web branch: `BMS/scheduling-calendar-redesign` (into `development`); workspace branch: `docs/bms-scheduling-calendar-redesign` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches only `welinc-web-bms` (Scheduling page, calendar view). No API, database or status logic change.

Related: [0060](../0060-one-needs-reschedule-in-scheduling/index.md) (Needs reschedule rule), [0072](../0072-vmms-maintenance-holds/index.md) (maintenance on the calendar), [0076](../0076-status-colours-dashboard-chart-ui/index.md) (status badge colours).

## Problem

The calendar had only a month view with a day panel beside it. Staff could not look at a week or a single day, or list every booking of a period.

## What it does

Admin (view only) and Operations share the page. The List view is unchanged.

### Sidebar

- Mini calendar, Sunday start, today in navy. The selected date has an outline; Week view shades its week.
- Status filter (Assigned, In Transit, Unassigned, Needs reschedule) with the month's counts. In Transit (blue, added 2026-12-20) is a booking whose driver has started the trip and it is not Completed or Cancelled: the same rule as the In Transit filter in the list ([spec 0050](../0050-weekly-crew-availability-and-assignment-validation/index.md), AC-21). Such a booking counts and shows under In Transit only, not under Assigned; a crew conflict still shows red.
- Today's bookings: at most 10, one line each, "Showing 10 of N", and **View all**.

### Main card

- Month/Week/Day selector and Today on the left, "‹ title ›" in the middle. Search is not in this card: the List view's search box sits above the calendar, top left, level with the Calendar button.
- **Month:** equal columns and rows; each day has a count badge in its worst status colour, two booking chips and "+N more".
- **Week:** day columns over an hourly grid. A day shows its first two bookings as one-hour blocks (side by side when their times overlap) and "+N more".
- **Day:** the same grid with larger cards; "+N more bookings" sits beside the date title.
- The grid runs 6 AM to 2 PM and stretches for earlier or later bookings.
- Truck maintenance (0072) shows in the month cell, or above the hour grid.

### Popups

- **View all:** Day/Week/Month switch, status chips and a table (Date, Time, Customer, Status). Closes with ×, Close, Esc or the backdrop. Restyled 2026-12-26 from a mockup: one grouped Day/Week/Month control with the booking count beside it; status chips tinted with a filled dot when on and a hollow dot when off; a light table header that stays put; outlined uppercase status badges (blue Assigned, slate In Transit, amber Unassigned, red Needs reschedule); the same Close button and footer as Booking details.
- **Booking:** the existing booking card (job details, route, truck and team, actions), with the status pill in the popup header. The card no longer repeats the pickup time and customer name at the top. Job details, Route, and Truck and team are each a white card with a gold bar beside the title, on the light blue-grey body, as in Schedule details. The reschedule note sits at the top, as an amber box with an info icon (the note style of the schedule list). Opened from View all, it sits on top of it.

### Note on a past assigned booking

An assigned booking whose service date has passed reads: "Service date has passed and no completion is recorded. Confirm the trip, or ask CS to reschedule." The old wording told Operations that CS must reschedule, although the trip may have happened. Only the text changes: its status, badge and counts stay as before, and Assign and Edit stay blocked. Unassigned and truck-flagged bookings keep their notes.

## Operations calendar: no truck maintenance (added 2026-12-21)

**Problem:** Operations' calendar also showed grey "<plate> maintenance" blocks for trucks in VMMMS maintenance (spec 0072). That is truck status, not scheduling, and Operations sees maintenance in **Maintenance to review** and in the truck lists anyway.

**What it does:** the Operations calendar (Month, Week and Day) shows bookings only: no "<plate> maintenance" blocks, and no truck status such as Under Repair or Under Maintenance. The Admin calendar is unchanged and still shows the blocks. Maintenance to review, the rule that stops assigning a truck on a held or blocked date, and the "Needs reschedule" reasons on bookings are unchanged.

Where: `pages/admin/Scheduling.tsx` passes no maintenance blocks to the calendar when the page is the Operations one (`canAssign`). Web only.

## Removed

- The KPI cards while the calendar is showing (the List view keeps them).
- The old legend under the month title, the month view's day panel, and the status dropdown while the calendar is showing (the sidebar replaces it).

## Testing

See [verify.md](verify.md).

## Deploy notes

Web only; no migration or new variable.
