# Admin and Operations dashboards: list the next 10 of today's jobs

Status: merged. Web branch `BMS/dashboard-todays-jobs-limit`, spec branch `docs/bms-dashboard-todays-jobs-limit`.

Touches only `welinc-web-bms`: the Admin and Operations dashboards, one small shared helper (`src/lib/dashboard-lists.ts`) and its unit test.

## Problem

"Today's Jobs" on the Admin and Operations dashboards drew one row for every job dated today, with no limit. With around 20 jobs a day on staging, and more on a busy day, the card grew long and pushed everything under it off the screen.

## What it does

- The list shows at most **10** jobs, in pickup-time order, starting at the first job whose pickup time has not passed. Near the end of the day, when fewer than 10 are still to come, it is filled with the latest earlier jobs, so the list is never short while more jobs exist.
- When there are more than 10, a **View all (N)** button appears in the card's header and opens Scheduling (`/admin/scheduling` or `/operations/scheduling`).
- With 10 or fewer, nothing changes and there is no button.

## Not changed

- The **Jobs Today** figure and every other count still use all of today's jobs, not the 10 shown.
- What the server sends, the Customer Service dashboard (it already shows a count and the latest 5) and the Assign button on each unassigned Operations row.
- A job that is unassigned with its pickup time already passed still leaves the list and counts as "Past date, waiting on CS", as before.

## Testing

See [verify.md](verify.md).

## Deploy notes

Web only. No backend change, no migration, no new setting.
