# Status colours, Weekly Job Volume chart, clickable branding and other UI changes

Status: in review (branches BMS/status-colours-dashboard-chart-ui in welinc-web-bms and welinc-backend-bms).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-web-bms` and `welinc-backend-bms` (dispatch service only).

## Problem

Six requests, all small and mostly UI, so they share one spec:

1. Status badges used many colours (amber, indigo, violet, cyan, orange, rose) with no clear meaning.
2. The booking filter buttons offered "For Verification", which is no longer used.
3. The Operations dashboard listed "Job Orders to Distribute" as a table.
4. The sidebar's BMS branding block did nothing when clicked.
5. The job order list showed two loose icon buttons in the Actions column.
6. A photo uploaded on "My profile" (Admin, CS, Ops) did not show.

## What it does

### 1. Status badge colours

One shared set of five meanings, used by every status badge (`StatusBadge`, the table `StatusBadge`,
the approval badge and the schedule badge):

| Colour | Meaning | Examples |
|---|---|---|
| Grey | not started, neutral | For Plotting, Unassigned, Draft, Inactive, Off Duty, In Transit |
| Blue | active, informational | Assigned, Confirmed, Rescheduled, On Duty, Active |
| Light blue | paused, looks switched off | On Leave |
| Yellow | warning or waiting | Pending, Partial, Needs Reschedule, Pending Review, Under Maintenance |
| Green | success, complete | Completed, Paid, Distributed, Available, Finalized, Submitted |
| Red | error or critical | Cancelled, Discrepancy, Delayed, Issue Reported, Under Repair |

### 2. Booking filters

"For Verification" is removed from the filter buttons on the Admin and Customer Service booking pages.

### 3. Operations dashboard: Weekly Job Volume

The "Job Orders to Distribute" table is replaced by a "Weekly Job Volume" line chart: jobs per day,
Monday to Sunday of the current week (Manila time). A job is a booking dated that day that is For
Plotting, Rescheduled, Assigned, Needs Reschedule or Completed (Cancelled ones are not counted).

- **Removed (backend):** `GET /scheduling/dashboard` no longer sends `toDistribute.items` (the rows, their
  booking lookups and money formatting). It still sends `toDistribute.total`, because the Admin dashboard's
  "Job Orders Not Distributed" figure and Operations' "Distribute Job Orders" action row use the count.
- **Added (backend):** `weeklyVolume`: seven `{ day, date, jobs }` entries.
- **Removed (web):** the table, its row mapping and unused imports.

### 4. Sidebar branding

The branding block (W logo, "BMS", role) is a button for every role. It goes to that role's dashboard
(`/admin/dashboard`, `/cs/dashboard`, `/operations/dashboard`), also when the sidebar is collapsed.

### 5. Job order actions menu

In the job order list (Admin and Operations share the page), View and Download PDF now sit in a
three dots menu. Download stays disabled while a crew reassignment is required.

### 6. Profile photo not showing

The photo is loaded from the API address (`/uploads/...`), but the hosted page's Content-Security-Policy
allowed images only from the page itself and map hosts, so the browser blocked it. `img-src` now also
allows `https://api.welinc.app` and `https://staging-api.welinc.app`. The avatar also falls back to
initials if the image fails to load, instead of showing a broken image.
Locally the gateway serves `/uploads/` correctly (checked), so this fix is for the hosted pages.

### 7. Follow-up changes (2026-12-09)

- **Job Order:** the Pending KPI card and the "Pending" filter option were removed, then restored on 2026-12-10. The page again shows Total Job Orders, Pending and Distributed, and filters by All Status, Pending and Distributed (Admin and Operations share the page).
- **Approval statuses:** Rejected is red and Withdrawn is grey everywhere they show: the CS For Approvals table, the Admin approvals badge, the shared badges, and the status timelines. Approved is green.
- **Weekly Job Volume heading:** left aligned, title case, same style as "Booking this week" on the CS dashboard (`text-lg font-medium text-slate-900`).
- **Operations dashboard layout:** Weekly Job Volume and Today's Jobs swapped places: the chart is now top left, Today's Jobs below it.

### 8. Reports as Admin Dashboard tabs (2026-12-28)

Web only. No API, database, calculation or export changes. Built and checked locally.

- The Admin Dashboard has a tab bar under its header: Overview, Daily Report, Operational Report, Monthly Report, AI Demand Forecast. It looks like the Daily / Weekly / Monthly / Yearly tabs on Sales Report, with narrower tabs.
- Overview is the default and is the dashboard as it was. Each report tab shows what the Analytics & AI page showed, with the same filters, Save report and Export.
- The open tab is in the URL (`/admin/dashboard?tab=forecast`). A tab loads its data only when it is open.
- Filters and a generated forecast are kept while moving between report tabs. Opening Overview clears them.
- The tabs work with the keyboard (arrows, Home, End) and the bar scrolls sideways on small screens.
- The header's Refresh button reloads the open tab. It never generates a new forecast.
- First time help (spec 0089) counts a report tab as the reports page.
- **Removed:** the Analytics & AI page and its sidebar item (Sales Report stays). `/admin/reports` redirects to the Daily Report tab, or the tab named by `?tab=`.

### 9. Lint warnings cleared (2026-12-28)

The web's 30 lint warnings are fixed, with no change meant in what anyone sees.

- Helper functions moved out of component files: `components/booking/costLines.ts`, `components/scheduling/scheduleRules.ts`, `lib/licenseExpiry.ts`, `lib/postService.ts`. `components/ui/index.tsx` became `index.ts`; two unused exports in `StandardTable` were removed.
- Hook dependency lists completed in DatePicker, Scheduling, Vehicle Availability and Daily Sales, so each effect still runs at the same moments.

### 10. Repository cleanup (2026-12-28)

Removes only what nothing uses. No behaviour, API or database change.

- **Web:** 26 unused source files (old UI wrappers, `OperationsScheduling`, `CsSettings`, `DbDataGrid`, `sample-data`, `roles`, a PDF helper) and template assets; unused components and helpers in `StandardTable`, the forecast `shared.tsx` and `src/lib`; 37 unused packages; the duplicate `test:e2e:ecosystem` script.
- **Mobile:** three unused navigation packages, `splash-icon.png` and `trucks_moving.gif`.
- **Backend:** two unused sales queries and a few unused types.
- **Kept:** truck rate card constants (price records), manual smoke test scripts, code copied per service so each deploys alone.

## Testing

- Web: `tsc`, `lint`, `vitest` pass. Backend: dispatch `scheduling-dashboard.spec.ts` passes.

## Deploy notes

Dispatch service and web both need a rebuild. No migration. Older web builds still work with the new
dispatch (they ignore `weeklyVolume`) except the removed table rows.

### 11. Sales Report under Administration (2026-12-28)

The reports moved to Dashboard tabs (section 8), which left **Reports & Analytics** holding only Sales Report. For the Admin, that sidebar group is removed and **Sales Report** is now the last item under **Administration**. Its path (`/admin/sales-report`), page and access are unchanged.
