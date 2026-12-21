# 0084: Filters button on BMS list pages, no Today button in the calendar

**Status:** Built and checked locally (2026-12-18); not yet in a pull request.

## What changes

1. The Scheduling calendar (Month, Week and Day) no longer has a **Today** button. The arrows, the mini calendar and the Today's bookings card stay.
2. Every BMS list page now has one **Filters** button, laid out like the VMMMS fleet page: a button with a count of active filters, a "Filters & sort" panel under it, and a **Clear** button at the bottom. It replaces the separate status, date, garage, type, role and action dropdowns and the date range in the page header.

## Where

`src/components/ui/FilterPanel.tsx` is the one shared component (`FilterPanel`, `FilterSection`, `FilterChoice`, `FilterSelect`, `FilterDateRange`). The old `StatusFilter`, `FilterChips` and `DateRangeFilter` are removed because nothing uses them now.

| Page | In the panel |
|---|---|
| Admin and Operations Scheduling (list view) | Status |
| Operations Job Order | Status |
| Admin Bookings, CS Bookings | Status, Date Range |
| Admin Post Service, CS Post Service | Status, Date Range |
| CS My Submissions | Status |
| Admin Crew Management (drivers, helpers) | Status |
| Admin Vehicle Availability | Status; Garage and Truck type on the Vehicles tab |
| Admin Approvals | Request type, Booking requests (when Booking), Decision (History), Date Range |
| Admin Activity Logs | Role, Action, Date Range |
| Booking Archive | Date Range |

## What does not change

- Filtering itself: every page keeps its own filter state and handlers. The status list still picks one value; ticking the ticked one goes back to All.
- Search boxes, tabs, export buttons, the Service date picker on the Drivers and Helpers tabs, and the Activity Logs "Clear filters" button stay where they were.
- Reports, Daily Sales and the dashboard date controls are not list filters and are untouched.
