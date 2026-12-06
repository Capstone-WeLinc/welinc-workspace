# Dashboards: list the next 10 of today's jobs and the 5 trucks due back soonest

Status: merged. Web branch `BMS/dashboard-todays-jobs-limit`, spec branch `docs/bms-dashboard-todays-jobs-limit`.

Touches only `welinc-web-bms`: the Admin and Operations dashboards (Today's Jobs) and the Operations dashboard (Trucks Out of Service), one small shared helper (`src/lib/dashboard-lists.ts`) and its unit test.

## Problem

"Today's Jobs" on the Admin and Operations dashboards drew one row for every job dated today, with no limit. With around 20 jobs a day on staging, and more on a busy day, the card grew long and pushed everything under it off the screen.

## Problem 2

"Trucks Out of Service" on the Operations dashboard also had no limit, three lines per truck, in the narrow right-hand column.

## What it does

- The list shows at most **10** jobs, in pickup-time order, starting at the first job whose pickup time has not passed. Near the end of the day, when fewer than 10 are still to come, it is filled with the latest earlier jobs, so the list is never short while more jobs exist.
- When there are more than 10, a **View all (N)** button appears in the card's header and opens Scheduling (`/admin/scheduling` or `/operations/scheduling`).
- With 10 or fewer, nothing changes and there is no button.
- **Trucks Out of Service** (Operations) lists at most **5** trucks, the ones due back soonest first, a truck with no return date last. With more than 5, a **View all (N)** button opens Vehicle & Team Availability (`/operations/vehicle-availability`). With 5 or fewer, nothing changes.

## Not changed

- The **Jobs Today** figure and every other count still use all of today's jobs, not the 10 shown. The out of service count in "Keep an eye on" on the Admin dashboard, and the Trucks Available figure, still use every truck.
- What the server sends, the Customer Service dashboard (it already shows a count and the latest 5) and the Assign button on each unassigned Operations row.
- A job that is unassigned with its pickup time already passed still leaves the list and counts as "Past date, waiting on CS", as before.

## Testing

See [verify.md](verify.md).

## Deploy notes

Web only. No backend change, no migration, no new setting.
