# 0041. Reports: ready made reports, custom columns, saved reports, export and subscriptions

**Date**: 2026-12-05
**Status**: Accepted (cross checked 2026-12-05 by a second model; 18 findings applied)
**Amended**: 2026-12-12: AC-48 to AC-53, schedule days and send time, weekly and monthly snapshots, a garage filter, whole days as "2 d" in files (AC-35 and AC-36 read as changed there).

## Summary

VRMS gets one Reports page in the sidebar (Insights, under Analytics) with eight ready made reports. Each report has filters that fit it, a paged preview with totals and a column picker. You can export what you see to CSV, Excel or PDF. The server builds every file from the same query as the preview, so the file always matches the screen. Every export is written to the audit log.

People can save a report under a name (filters, columns and sort), keep it private or share it with everyone who can see Reports, and subscribe to any report. A subscription sends an in app notification and an email with the summary counts and a link: daily, weekly, monthly or yearly. The old export buttons on Analytics go away, and Analytics becomes charts only.

## Requirements

**User stories**:
- As an Admin, I want ready made reports with filters, a preview and CSV, Excel and PDF export, so that I can answer management questions without building spreadsheets by hand.
- As a Chief Mechanic, I want the overdue and active repairs lists and my team's workload every morning, so that I can plan the day before the trucks arrive.
- As an Admin, I want to pick, hide and reorder columns and save the result under a name, so that the monthly report I send upward looks the same every month.
- As an Admin, I want to share a saved report with everyone who uses Reports, so that the Chief Mechanic and I read the same numbers.
- As an auditor (an Admin with `audit.view`), I want every export in the audit log with who, what, when and which filters, so that data leaving the system is traceable.
- As a person without "See costs", I want reports to work without the money columns, so that I can still use them without seeing peso figures.

**Acceptance criteria**:

*Page and navigation*
- **AC-1**: The sidebar's Insights group shows **Reports** directly under Analytics, at `/reports`, for anyone holding `reports.view`. The breadcrumb and tab title read "Reports", and "Reports, <report name>" on a report.
- **AC-2**: `/reports` lists the ready made reports in four groups: Daily operations (Active repairs, Overdue tickets), Repairs (Repair tickets, Completed repairs, Repairs per vehicle), Costs (Repair costs, Outsourced repairs) and People (Mechanic workload). Each item shows its name, a one line description, the date it filters on, and a "Subscribed" chip when the caller subscribes to it. A report the caller can't run (AC-31) is not listed.
- **AC-3**: `/reports` also shows **Saved reports** (a SegmentedControl: Mine, Shared) and **Scheduled reports** (subscriptions; screen wording amended 2026-12-08). Empty sections show a one line empty state with how to fill them ("Save a report from its Save menu").
- **AC-4**: Each report lives at `/reports/<report-key>`. Its filters, columns and sort live in the address, so reloading or sharing the link opens the same view. A saved report opens at `/reports/<report-key>?saved=<id>`.
- **AC-5**: The Analytics page loses its Reports tab, the Export Master CSV and Export Master PDF buttons, and the month selection. Its header shows a quiet link "Lists and exports moved to Reports", shown with `reports.view`. (Amended 2026-12-08, spec 0043: the link goes when the new Analytics page ships; its "See these repairs" button opens the matching report instead.) `features/analytics/export.ts`, `src/lib/export.ts`, `jspdf` and `jspdf-autotable` are removed.

*Landing extras (amendment, 2026-12-05)*
- **AC-44**: **Favorites.** Each report in the `/reports` list and its preview panel has a star toggle (a button with `aria-pressed`). Starred reports appear under "Favorites" in the left rail view, with its count. Favorites are per person and stored on the server, so they follow the person to another device. Only ready made reports can be starred. A starred report the caller can no longer run (AC-31) is left out, and its row stays. Starring writes no audit row. A failed toggle puts the star back and shows a toast.
- **AC-45**: **Recent exports.** The rail's "Recent exports" view lists the caller's own last 10 export attempts, newest first, read from the `REPORT_EXPORTED` audit rows (AC-25): report name, format, when, row count, and for a failed one the reason. Nobody sees another person's exports here, whatever their keys. **Export again** reruns the same report with the same filters, columns, sort and format through the export route, so today's rights, caps, throttle and audit row apply and the data is current (a preset period stays relative). No file is stored. For this, the audit row also records the request as a `query` entry (the export's query string without paging); the Audit logs page does not show that entry. A row without it, a report the caller can't run, or a caller without `reports.export` shows no Export again. A row that failed with `PDF_TOO_MANY_ROWS` offers **Use Excel** (the same query as xlsx). An empty list reads "Nothing exported yet".
- **AC-46**: **What it looks like.** The preview panel of the selected report shows its first 3 rows from the preview route (`limit=3`, the report's default period and sort) in at most 4 columns fixed per report, cut to what the caller may see. The same response gives the panel's one headline number (the first summary tile). Loading shows skeleton rows, no rows shows the AC-17 text, and a failure shows a one line message with Retry. It writes no audit row (AC-25).
- **AC-47**: **Search** on `/reports` filters the ready made reports and the saved reports by name and description, in the browser, ignoring case. No match reads "No reports match" with a way to clear the search.

Amendment 2026-12-05 (landing layout): `/reports` follows the picked mockup board (a left rail, one list, a preview panel). Saved reports are a rail view that marks each report Shared or Only you, so AC-3's Mine and Shared SegmentedControl and the landing layout under UI are replaced by it. The saved report and subscription parts of the landing arrive with build tasks 7 and 8.

*The eight reports* (default columns in order. Money columns need `ticket.costs.view`, AC-30. Each report also offers the optional columns listed in its definition, off by default)
- **AC-6**: **Repair tickets** (`repair-tickets`). Every ticket matching the filters. "Date by" picks Created (default), Closed or Due. Default columns: ticket ID, plate, make and model, garage, status, priority, main issue, issue types, mechanics, in house or outsourced (shop name), created, due date, closed, days open, due result, verified by, verified at, parts, labour, outside shop, total. Optional: driver, corporation, account type, odometer, reported by, comeback (Yes when an issue on the ticket has `repeat_of_issue_id`, spec 0044; amendment 2026-12-08, was the spec 0029 count rule), due source, last activity, cancellation reason. Summary: tickets, open, closed, total cost. `closed` and `days open` end at `closedAt` for both CLOSED and CANCELLED tickets (the status column tells them apart); `due result` is blank for CANCELLED. With `dateBy=closed`, CANCELLED tickets are included unless the `status` filter leaves them out.
- **AC-7**: **Active repairs** (`active-repairs`, FR-001). A snapshot of every ticket in an open status right now, with no period filter. Columns: plate, ticket ID, garage, status, priority, mechanics, days in the shop, due date, due state (Overdue, Due soon, On track, No due date), last activity. Summary: trucks in the shop, overdue, due soon, outsourced now.
- **AC-8**: **Overdue tickets** (`overdue-tickets`, FR-002). A snapshot of open tickets whose `dueAt` is before now. Columns: plate, ticket ID, garage, status, priority, mechanics, due date, days overdue, due source (Automatic, Set by hand, Shop return), outside shop. Summary: overdue tickets, average days overdue, oldest (days), Critical or High.
- **AC-9**: **Completed repairs** (`completed-repairs`, the monthly report). `CLOSED` tickets whose `closedAt` falls in the period. Columns: ticket ID, plate, garage, issues, mechanics or shop (amendment 2026-12-08: the outside shop's name when no mechanic is on the ticket), opened, closed, turnaround days, due date, due result (On time, Late, No due date), verified by, verified at, total cost. Summary: on time %, repairs closed, late, average turnaround days, total cost (order amended 2026-12-08, see Headline per report). Two filters (amendment 2026-12-08, spec 0043): Comeback (Yes, No: an issue on the ticket is linked to an earlier one, spec 0044) and Fixed first time (No: an issue on the ticket was sent back by the verifier or came back later on a ticket that isn't cancelled; Yes: none was). With an issue type filter, only issues of that type are looked at.
- **AC-10**: **Repair costs** (`repair-costs`, FR-004 yearly). `CLOSED` tickets grouped by month (default) or year (`group=year`), by `closedAt`. Columns: period, tickets closed, parts, labour, outside shop, total, average per ticket, change against the previous period (%). A totals row ends the table. Summary: tickets closed, total spend, average per ticket, outside shop share (%). This replaces the old monthly cost table.
- **AC-11**: **Repairs per vehicle** (`repairs-per-vehicle`). One row per truck with at least one ticket created in the period. Columns: plate, make and model, vehicle type, garage (the garage of the truck's most recent ticket in the period), repairs, comebacks, days in the shop, last repair (date), total cost, cost per repair. Summary: trucks repaired, comebacks, days in the shop (total), total cost. Comebacks follow the issue link (amendment 2026-12-08, see the value table); column ids stay `repeatRepair` and `repeatRepairs`, so saved reports keep working.
- **AC-12**: **Mechanic workload** (`mechanic-workload`). One row per roster mechanic (active, `assignable`). Columns: mechanic, home garage (spec 0040, `mechanics.garage_id`, blank when unset), open now, in progress now, closed in the period, sent back in the period, return rate (%), average turnaround days, on time %. With `reports.labour.view`: logged hours, tickets worked, efficiency, "based on N tickets". These columns are added to the definition in the same pull request as spec 0039's `time_entries` (whichever of the two ships second adds them), so there is no runtime existence check. Summary: mechanics, open now, closed in the period, on time %.
- **AC-13**: **Outsourced repairs** (`outsourced-repairs`). One row per outside shop job (`outsourced_jobs`) whose `sentAt` falls in the period. Columns: job order number (`<repairNumber>-S<sequence>`), ticket ID, plate, shop, reason, sent, expected, returned, days at the shop, due result (On time, Late, At shop), authorized, final cost, over by, approved by. Summary: job orders, average days at the shop, late returns, final cost total.

*Filters, preview and columns*
- **AC-14**: A filter bar shows only the filters the report supports (table in Feature design). The period offers Today, Yesterday, This week, Last week, This month (default), Last month, This year, Last year and Custom (two dates). All boundaries are Philippine time (`Asia/Manila`), `from` inclusive and `to` exclusive. Snapshot reports (AC-7, AC-8) have no period. Custom needs both dates; `from` not before `to`, or a range over 5 years, answers 400 `BAD_PERIOD`. The `garageId` filter always means the ticket's garage (`repair_tickets.garage_id`) on every report. "Open" always means `OPEN_STATUSES` from `modules/vrms/ticket-statuses.ts`. Below 768px the filters other than the period fold into one "Filters (n)" button.
- **AC-15**: The preview is paged on the server, 50 rows a page, with click to sort on any sortable column. The row count ("1,284 rows") sits in the table footer; the pager and GoToPageInput show only when there is more than one page (amended 2026-12-08). The headline, Details and the totals row cover the whole result, not the page.
- **AC-16**: A **Columns** button opens a list of every column the caller may see, each with a checkbox and a drag handle (dnd-kit, keyboard included), plus "Reset to default". At least one column stays shown. The choice goes into the address as `cols=<id,id,…>` in shown order. `cols` holds at most 40 ids, each checked against the definition (unknown ids go to `ignored`, AC-34). `page` is at least 1, and `page × limit` above 100,000 answers 400.
- **AC-17**: When filters match nothing, the preview shows "No rows match these filters" and a Clear filters button. On Overdue tickets and Active repairs it reads "Nothing overdue. Every open ticket is on track." and "No trucks in the shop right now." Loading keeps the table's headers with skeleton rows. A failed load shows the shared error state with Retry, and export stays disabled.

*Export*
- **AC-18**: The Export menu offers CSV, Excel (.xlsx) and PDF. The file holds exactly the preview's rows (all pages), columns (shown ones, in shown order), sort and the money rules the caller has. The server builds the file and streams it.
- **AC-19**: CSV is UTF-8 with a byte order mark, one header row, ISO dates (`2026-12-05 14:30`) in Philippine time, numbers without separators. Text cells (column types `text`, `plate`, `status`, `priority`) starting with `=`, `+`, `-`, `@`, a tab or a carriage return, or with spaces followed by one of those, get a leading `'` (formula injection guard). Typed number, peso, percent and date cells are written raw, so negative numbers stay numbers. Cells holding a comma, a double quote or a line break are quoted, with inner quotes doubled (RFC 4180).
- **AC-20**: Excel holds a **Report** sheet with typed cells (dates as dates, pesos as numbers with a `₱#,##0.00` format, percentages as percent), a frozen bold header and filter buttons on the header row. It also holds an **About** sheet: report name (and saved report name), filters in words, columns hidden for the caller's role, row count, exported by (name and role), exported at. Repair tickets and Completed repairs also get an **Issues** sheet, one row per issue of the exported tickets: ticket ID, plate, issue type, description, root cause, known fix used (title or blank), hours entered, hours logged (after spec 0039), fixed by (the ticket's mechanics). The Issues sheet keeps fixed columns, omits `hours logged` without `reports.labour.view`, and drops money columns by AC-33. Its rows count toward the 100,000 cap: when the exported tickets' issues exceed it, the export answers 422 `EXPORT_TOO_LARGE` before any byte is sent.
- **AC-21**: PDF is A4 landscape with a title, the filters in words, "Exported by <name>, <date time>", the summary strip, then the table with the header repeated on each page and "Page n of N". With more than 2,000 rows, PDF is disabled in the menu with "PDF holds up to 2,000 rows. Use Excel for these 12,480 rows", and the server answers 422 `PDF_TOO_MANY_ROWS`.
- **AC-22**: Above 100,000 rows every format is disabled with "Narrow the filters: exports hold up to 100,000 rows", and the server answers 422 `EXPORT_TOO_LARGE`. Below that, an export finishes without a timeout (streamed in batches of 500 rows). The 422 checks run on the count query before any byte is sent; once headers are out the status can no longer change.
- **AC-23**: File names follow `vrms_<report-key>_<from>_to_<to-1 day>.<ext>`, or `vrms_<report-key>_<date>.<ext>` for snapshots. A saved report uses its name as a slug (`vrms_monthly-garage-costs_2026-11-01_to_2026-11-30.xlsx`).
- **AC-24**: While an export builds, the chosen menu item shows "Preparing Excel…" and the button stays busy. Success needs no toast (the browser shows the download). A failure shows a toast with the reason and Retry. A person may start at most 10 exports a minute, through the existing `UserThrottlerGuard` with `@Throttle({ default: { limit: 10, ttl: 60_000 } })` on the export route (counted per replica, like attachments). At most 3 exports run at once per backend replica; a fourth answers 429 `EXPORT_BUSY` ("Other exports are running. Try again in a minute.").

*Audit*
- **AC-25**: Every export attempt that passes the permission check writes one `REPORT_EXPORTED` audit row with no ticket attached. It holds actor name, email and role, and `changes` with the report key, saved report id and name (when used), format, filters in words, shown columns, row count, file name and `outcome` (`ok` or `failed` with the reason). A 422 cap refusal logs `failed`. The row is written once, in a `finally` after the stream ends: `ok` on a full flush, `failed` with reason `ABORTED` (the client disconnected) or the error code otherwise. The row count is the count query's value. Opening or paging the preview writes nothing.
- **AC-26**: The audit log gains a **Reports** category holding `REPORT_EXPORTED`, `REPORT_SENT`, `SAVED_REPORT_CREATED`, `SAVED_REPORT_UPDATED`, `SAVED_REPORT_SHARED`, `SAVED_REPORT_UNSHARED` and `SAVED_REPORT_DELETED`. Anyone with `audit.view` sees these rows on the Audit logs page and can filter by the category.

*Saved reports*
- **AC-27**: On a report, **Save** opens a dialog: name (3 to 80 characters, unique per owner ignoring case), optional description (up to 200), and "Share with everyone who can open Reports" (off by default). It stores the base report, the filters, the columns and the sort. A period is stored as its preset ("Last month" stays relative), Custom as fixed dates. At most 50 saved reports per owner (422 `SAVED_REPORT_LIMIT`).
- **AC-28**: An opened saved report shows its name as the page title, "Based on <report>" and "Shared by <owner>" or "Only you" underneath. Any change to filters, columns or sort shows "Unsaved changes" with **Save changes** (owner, or `reports.manage` on a shared one), **Save as new** and **Discard**. Saves use optimistic locking on `updatedAt` (409 `STALE` with "Someone changed this report. Reload to see their version.").
- **AC-29**: The owner can rename, edit, share, unshare and delete their saved reports. A holder of `reports.manage` can do the same on any *shared* saved report, but never sees anyone's private ones. Everyone else can open a shared report and **Copy** it (a private copy named "<name> (copy)"). Delete asks for confirmation with `confirm()`.
- **AC-30**: Each create, update (name, description, filters, columns or sort), share, unshare and delete writes one audit row (AC-26) with the saved report id, name, base report, and for updates the changed fields before and after.

*Permissions and data rules*
- **AC-31**: New keys in welinc-auth's VRMS catalog: `reports.view` (open Reports, preview, save, subscribe; Admin on, Chief on, Mechanic off), `reports.export` (download files; Admin on, Chief on, Mechanic off), `reports.manage` (manage other people's shared saved reports; Admin on, Chief off, Mechanic off). Custom roles get all three off. Until welinc-auth has them, VRMS counts them as off. Each report has extra needs: Repair costs needs `ticket.costs.view`. Outsourced repairs needs `ticket.outsource.costs` for its money columns (see AC-33). Mechanic workload needs `mechanics.view`, and its hours columns need `reports.labour.view` (spec 0039). A report the caller can't run answers 403 and is hidden in the list. Saved reports and subscriptions whose base report the caller can't run are left out of the Shared list and My subscriptions, and `GET /reports/saved/:id` answers 404 for them.
- **AC-32**: Rows follow ticket visibility. Every ticket based report applies `readableTickets(ability)`, so without `ticket.view_all` only tickets the caller is assigned to are counted, in rows, totals and summaries alike. Outsourced repairs follows its ticket.
- **AC-33**: Money columns (parts, labour, outside shop, total, cost per repair, average per ticket, authorized, final cost, over by, and the money summary tiles) need `ticket.costs.view`. Outside shop job money (authorized, final cost, over by, the `outside shop` column and its summary tile wherever they appear) needs `ticket.outsource.costs` as well. Without the key the server drops them from the column catalog, preview, files, summaries and subscription emails. Sorting by a dropped column falls back to the report's default sort. A saved report holding dropped columns opens without them, and the page shows "2 columns are hidden for your role". The file's About sheet says the same.
- **AC-34**: A saved report or a link naming a column id the report no longer has, or a filter it doesn't support, still opens. Unknown columns and filters are ignored and returned in `ignored`, and the page shows a quiet note.

*Subscriptions*

*Screen wording (amendment 2026-12-08)*: on screen a subscription is a **schedule**. The button reads `Schedule` ("Scheduled · Daily" when on), the dialog "Schedule this report", the landing section "Scheduled reports" (anchor `#scheduled`, and `#subscriptions` redirects to it), the landing chip "Scheduled · Daily", the email footer "Stop this schedule", and the action "Stop schedule" in place of Unsubscribe. Code, routes, tables, settings and notification types keep the `subscription` names.
- **AC-35** (changed 2026-12-12, AC-49: Active repairs and Overdue tickets also allow Weekly and Monthly): On a report or saved report, **Schedule** (the screen word for subscribe) offers the frequencies that report allows, plus "Skip when there's nothing to report" (off by default). Active repairs and Overdue tickets allow Daily. Repair tickets, Completed repairs, Outsourced repairs and Mechanic workload allow Weekly and Monthly. Repair costs and Repairs per vehicle allow Monthly and Yearly. A ready made report subscription keeps the filters shown when subscribing, except the period (`period`, `from`, `to` are not stored). A saved report subscription follows the saved report's current filters at each send, with its period replaced the same way. Each send covers the cadence period of AC-36, and for Repair costs `group` is forced to month on Monthly and year on Yearly. The Subscribe dialog and the email say "Covers the previous week" (or month, year). A frequency the report doesn't allow answers 400 `FREQUENCY_NOT_ALLOWED`. At most 20 subscriptions per person, and an exact duplicate (same target, frequency and filters) answers 409.
- **AC-36** (changed 2026-12-12, AC-48: days and time can be chosen; these are the defaults): Sends happen at the `reports.subscription_hour` setting (default 7, Philippine time). Daily goes every day. Weekly goes on Monday and covers the previous Monday to Sunday. Monthly goes on the 1st and covers the previous month. Yearly goes on 1 January and covers the previous year. Snapshot reports cover "as of" the send time.
- **AC-37**: A send runs the report as the subscriber, with their current rights rebuilt from `vrms_people.roles` (role codes mapped to `{ role, system: 'VRMS' }` for `PermissionsService.abilityFor`; an expired temporary grant is already gone from `roles`, so it counts as no access). It writes one in app notification of type **Report ready** (`report.ready`) ("Overdue tickets: 4 overdue", the summary tiles, a link to the report with the period's dates) and, by the subscriber's email preference, an email with the same summary and the link. No file is attached. With "Skip when empty" on and zero rows, nothing is sent. Otherwise an empty result sends one line, "Nothing overdue today".
- **AC-38**: A subscriber who no longer holds `reports.view` (or the report's extra keys, AC-31), is deactivated (`isActive = false`, reason `DEACTIVATED`) or erased (`deleted = true`, reason `DEACTIVATED`) has the subscription paused (`pausedReason`, `NO_ACCESS` for lost keys), with one **Report subscription paused** (`report.subscription_paused`) notification, not a send. It resumes by itself at the next due run once access is back. Deleting or unsharing a saved report removes other people's subscriptions to it, and each of them gets one paused notification naming the report.
- **AC-39**: Each period sends at most once per subscription, even with two backend replicas: the job claims due rows with `FOR UPDATE SKIP LOCKED` and moves `nextRunAt` forward in the same transaction. After downtime it sends once for the latest missed period, never a backlog. Each send writes one `REPORT_SENT` audit row (report key, saved report id, frequency, period, row count, recipient count 1, outcome).
- **AC-40**: **Scheduled reports** on `/reports` lists each subscription (report or saved report name, frequency, filters in words, next send, Paused with reason) with Change frequency, Skip when empty, and Stop schedule. The notification settings view links to it. Changing `reports.subscription_hour` leaves each active row's stored `next_run_at` as it is; the new hour applies from the next computed slot.

*Phones and huge results*
- **AC-41**: Below 768px the preview renders each row as a divider card: line 1 the plate chip (when the report has one) and the status or the first column, line 2 the next two shown columns, line 3 the rest in caption text. Export, Save and Schedule sit in one `⋮` menu in the header. The Columns button still works.
- **AC-42**: The preview stays fast on a 10,000 ticket database: a page plus count plus summary answers in under 1.5 s locally (indexes in Feature design).

*Seed*
- **AC-43**: The seed adds realistic report data. The Admin owns 3 saved reports, 2 of them shared ("Monthly garage costs" on Repair costs by month with the Total column first, "Critical and high overdue" on Overdue tickets filtered to Critical and High). The Chief owns 1 private one ("Marikina team this month" on Mechanic workload). The Chief subscribes daily to Overdue tickets and Active repairs, and the Admin monthly to Repair costs. About 25 `REPORT_EXPORTED` rows over the last 60 days come from those two people, mixed formats, one `failed` (PDF too many rows).

- **AC-48** (added 2026-12-12): **Schedule days and send time.** A schedule can choose its days and its time. Daily: every day or weekdays only. Weekly: one or more days of the week. Monthly: a day from 1 to 28, or the last day of the month. Each schedule may set its own send time (`HH:MM`, Philippine time); with none it follows `reports.subscription_hour`. `POST` and `PATCH /vrms/reports/subscriptions` take `days` (0 Sunday to 6 Saturday), `monthDay` (1 to 28, or -1 for the last day) and `sendTime`; the list returns them with the effective `sendTime`. A send covers the days since the previous send, and a schedule left on its defaults still covers the previous week, month or year (AC-36). The Schedule dialog and the Scheduled list edit them ("Change schedule"). Schedules made before this keep their old behavior. One migration (`report_schedule_days`) adds the columns; they are empty by default.
- **AC-49** (added 2026-12-12): **Weekly and monthly snapshots.** Active repairs and Overdue tickets allow Daily, Weekly and Monthly. Their sends are snapshots "as of that morning" for every cadence, so the dialog and the email never say "Covers the previous week" for them (a snapshot has no period). A frequency a report doesn't allow still answers 400 `FREQUENCY_NOT_ALLOWED`.
- **AC-50** (added 2026-12-12): **Garage filter on Reports.** The Reports landing page has a garage filter that fills in Open report and the landing export. The report page's prefill comes from that page's own filter, not from the top bar picker, which is not shown on Reports (see spec 0045 AC-31).
- **AC-51** (added 2026-12-12): Durations in exported files read as on screen, and whole days show as "2 d", not "2 d 0 h".
- **AC-52** (added 2026-12-12): The Skip when empty switch has a help line for each cadence (in the dialog and in the Scheduled list menu), and Favorites come first in All reports.

## Decision

**Chosen option**: Option 2: a server side report engine (one definition per report, one query for preview and file, streamed exports) on its own Reports page, with saved reports and subscriptions stored in two new tables.

Every report is a server side definition (filters it accepts, columns with their rights, sort keys, summary and SQL), and the preview, every file format and every subscription send run through the same definition.

**Implementation skills**: `nestjs-best-practices` (`.claude/skills/nestjs-best-practices/`) · `prisma-client-api` (`.claude/skills/prisma-client-api/`) · `prisma-cli` (`.claude/skills/prisma-cli/`) · `web-dnd-dnd-kit` (`.claude/skills/web-dnd-dnd-kit/`, the column picker) · `react-hook-form` (`.claude/skills/react-hook-form/`, the Save dialog) · `ask-sonner` (`.claude/skills/ask-sonner/`, export failure toasts through `showToast`)

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Feature design

### Report engine (backend, `src/modules/reports/`)

- `report-definitions/<key>.ts`: one file per report. Each exports a `ReportDefinition`:
  - `key`, `title`, `description`, `group`, `dateBasis` (`created`, `closed`, `due`, `sent` or `none` for snapshots)
  - `filters` (the supported filter names)
  - `columns` (id, label, type `text|date|datetime|peso|int|decimal|percent|plate|status|priority`, `default`, `sortable`, `requires?: PermissionKey`)
  - `defaultSort`, `summary` (tile ids, labels, types, `requires?`, and `drill?` = `{ filter, value }`: the filter a caption link sets, such as Completed repairs' late tile with `{ filter: "dueResult", value: "LATE" }`; amendment 2026-12-08, the web headline), `frequencies`, `extraKeys` (AC-31). The first tile is the headline; order the tiles so it is the one stat that answers the report's question.

**Headline per report** (amendment 2026-12-08). The headline is one tile; the caption joins the caption tiles with a comma ("36 of 40, 4 late"), never a middle dot; every other tile goes in Details. A caption tile with a `drill` is a link that sets that filter; a tile without one is plain text. A percent tile reads as value plus label ("86% closed on time"); a count tile reads as number plus label ("6 late"). The tiles in AC-6 to AC-13 stay; this table only orders them.

| Report | Headline | Caption | `drill` |
|---|---|---|---|
| repair-tickets | tickets | open, closed | none |
| active-repairs | trucks in the shop | overdue, due soon | overdue: `dueResult` = `OVERDUE` |
| overdue-tickets | overdue tickets | oldest (days), Critical or High | Critical or High: `priority` = `CRITICAL,HIGH` |
| completed-repairs | on time % | on time count (as "36 of 40", the on time tile's `ratio: { count, of }`), late. The percent, the ratio and late all leave out repairs with no due date, so they always agree (Mechanic workload's on time tile sends `ratio` too; Details, PDF, email and notification write it as "90% (36 of 40)"); repairs closed counts every closed repair and sits in Details | late: `dueResult` = `LATE` |
| repair-costs | total spend | tickets closed, average per ticket | none |
| repairs-per-vehicle | trucks repaired | comebacks | none |
| mechanic-workload | closed in the period | open now | none |
| outsourced-repairs | job orders | late returns | late returns: `dueResult` = `LATE` |

Completed repairs gains a `late` tile (count of rows with due result Late) for its caption; AC-9's tile list reads "on time %, repairs closed, late, average turnaround days, total cost".
  - `rows(ctx, page | cursor)` and `summarize(ctx)`
- `report-registry.ts`: the one map of the eight definitions. The catalog route, the preview, the export and the job read only this.
- `report-context.ts`: builds `ctx` from the request or a subscription: ability, `readableTickets(ability)`, `canViewCosts(ability)`, the visible column list (requested ∩ allowed, in requested order, default when empty), the resolved period `[from, to)` in `Asia/Manila`, the sort (falls back when not visible), `ignored`.
- `due-result.ts`: the one rule for due results and states (table below), pure and unit tested. Ticket lists, reports and emails read it.
- Report SQL uses `$queryRaw` with tagged templates only (no string building), like `AnalyticsService`. Paging is keyset on `(sortValue, id)`. The preview uses `OFFSET` for page jumps (pages × 50 ≤ 100,000, acceptable), and exports use keyset batches of 500.
- Preview, count and summary run in one interactive `$transaction` with `isolationLevel: RepeatableRead`, whose first statement is `SET TRANSACTION READ ONLY` (Prisma has no read only option), so they agree. An export runs its count check and its batches in one such transaction with `timeout: 180_000, maxWait: 5_000`. It writes with back pressure (awaits `drain` on the response) and aborts the transaction when the response closes early (`res.on('close')`). At most 3 exports at once per replica (an in process counter, AC-24), so long exports can't starve `DB_POOL_MAX` (`prisma.service.ts`).
- `writers/csv.ts`, `writers/xlsx.ts` (`exceljs` `stream.xlsx.WorkbookWriter`, rows committed per batch), `writers/pdf.ts` (`pdf-lib`, reusing the WinAnsi text cleaner from `outsourcing/job-order-pdf.ts`, moved to `src/shared/pdf-text.ts`). Each writes to the Express response stream with `Content-Disposition: attachment; filename="…"` and `Cache-Control: no-store`.

**Filters per report** (query names: `period`, `from`, `to`, `garageId`, `status`, `priority`, `vehicleId`, `mechanicId`, `categoryId`, `sourcing` (`in_house|outsourced`), `shopId`, `reasonId`, `verifiedBy`, `dueResult`, `repeatRepair` (`yes|no`), `fixedFirstTime` (`yes|no`), `dateBy`, `group`; multi values comma separated):

| Report | Period on | Filters |
|---|---|---|
| repair-tickets | `dateBy`: created (default), closed, due | period, garage, status, priority, vehicle, mechanic, issue type, sourcing, shop, verified by, due result |
| active-repairs | none (snapshot) | garage, status (open ones), priority, mechanic, sourcing, due result (Overdue, Due soon, On track) |
| overdue-tickets | none (snapshot) | garage, status (open ones), priority, mechanic, sourcing, issue type |
| completed-repairs | closed | period, garage, priority, vehicle, mechanic, issue type, sourcing, verified by, due result (On time, Late), comeback (Yes, No), fixed first time (Yes, No) |
| repair-costs | closed | period, garage, priority, issue type, sourcing, `group` (month, year) |
| repairs-per-vehicle | created | period, garage, vehicle, issue type |
| mechanic-workload | closed (for the period columns) | period, garage (the ticket's), mechanic |
| outsourced-repairs | sent | period, garage, shop, reason, due result (On time, Late, At shop) |

**Due result rule** (`due-result.ts`, from spec 0030):

| Ticket | Result |
|---|---|
| Open status, `dueAt` null | No due date |
| Open status, `dueAt` < now | Overdue |
| Open status, now ≥ `dueSoonAt(dueAt)` | Due soon |
| Open status, otherwise | On track |
| `CLOSED`, `closedAt` ≤ `dueAt` | On time |
| `CLOSED`, `closedAt` > `dueAt` | Late |
| `CLOSED`, `dueAt` null | No due date |
| `CANCELLED` | blank, never counted in on time % |

On time % = On time ÷ (On time + Late), blank when the divisor is 0.

### Data model sketch

Two migration folders (the lead sets the merge order): `20261209000000_report_indexes` (the three speed indexes, build task 2) and `20261209010000_saved_reports` (both tables, build task 7).

**`saved_reports`** (new, `SavedReport`)

| Field | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `owner_user_id` | uuid | welinc-auth user id, no FK |
| `owner_name` | varchar(100) | copy at save; rewritten by the erasure rewrite |
| `report_key` | varchar(40) | a registry key; checked by the DTO |
| `name` | varchar(80) | 3 to 80 after trim |
| `description` | varchar(200) null | |
| `filters` | jsonb | `{ period: 'last_month' }` or `{ from, to }`, plus filter values; validated against the definition on save |
| `columns` | jsonb | ordered column ids, at least 1 |
| `sort` | jsonb | `{ column, dir: 'asc'|'desc' }` |
| `shared` | bool default false | |
| `shared_at` | timestamptz null | set when shared, cleared when unshared |
| `updated_by_user_id`, `updated_by_name` | uuid, varchar(100) | last editor (owner or `reports.manage`) |
| `created_at`, `updated_at` | timestamptz | `updated_at` is the optimistic lock |

Indexes: raw SQL unique `saved_reports_owner_name` on `(owner_user_id, lower(name))` (added to `src/shared/partial-indexes.spec.ts`), index `(shared, report_key)`, index `(owner_user_id)`.

**`report_subscriptions`** (new, `ReportSubscription`)

| Field | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid | welinc-auth user id, no FK |
| `report_key` | varchar(40) | for a saved report, its base key (copied) |
| `saved_report_id` | uuid null FK `saved_reports` on delete cascade | set for a saved report subscription |
| `filters` | jsonb null | for a ready made report; null when `saved_report_id` is set |
| `frequency` | enum `ReportFrequency` (`DAILY`, `WEEKLY`, `MONTHLY`, `YEARLY`) | must be in the definition's `frequencies` |
| `skip_when_empty` | bool default false | |
| `next_run_at` | timestamptz | the next slot at `reports.subscription_hour` Manila time |
| `last_sent_at` | timestamptz null | |
| `last_period_from`, `last_period_to` | timestamptz null | the period of the last send (once per period guard) |
| `paused_at` | timestamptz null | |
| `paused_reason` | varchar(30) null | `NO_ACCESS`, `DEACTIVATED` |
| `created_at`, `updated_at` | timestamptz | |

Indexes: `(next_run_at)` where `paused_at is null` (raw SQL partial), `(user_id)`, `(saved_report_id)`. Check: `(saved_report_id is null) <> (filters is null)`.

**`report_favorites`** (new, `ReportFavorite`; amendment 2026-12-05, AC-44): `user_id` uuid (welinc-auth user id, no FK), `report_key` varchar(40) (a registry key, checked by the route), `created_at` timestamptz. Primary key `(user_id, report_key)`. Migration `20261209020000_report_favorites`. Erasure deletes the person's rows.

**Changes to existing tables**: none. **New indexes for report speed**: `repair_tickets (closed_at)`, `repair_tickets (garage_id, created_at)`, `outsourced_jobs (sent_at)`.

**Audit**: add `REPORT_EXPORTED`, `REPORT_SENT`, `SAVED_REPORT_CREATED`, `SAVED_REPORT_UPDATED`, `SAVED_REPORT_SHARED`, `SAVED_REPORT_UNSHARED`, `SAVED_REPORT_DELETED` to the `AUDIT_ACTIONS` constant and `REPORTS` to `AUDIT_CATEGORIES` (`audit-events.ts`, appended after the current seven). They are TS constants and `audit_logs.action` is varchar(50), so no migration. Update `audit-events.spec.ts` and `audit-coverage.spec.ts` (it fails for an action that is never written). The audit timeline UI renders rows with no ticket. Rows have `repairTicketId` null. The audit list shows null ticket `REPORTS` rows to every `audit.view` holder (they carry no ticket to scope by).

**Notifications** (spec 0031 catalog, `notification-catalog.ts`): types `report.ready` (target: the report link) and `report.subscription_paused` (target `/reports#subscriptions`), severity low, in a new `NotificationCategory` `REPORTS` (a TS union, no migration), bell not locked, email on, push off by default. Setting keys follow the catalog's `type.replace('.', '_')` rule. The recipient is the `{ kind: 'person' }` rule from spec 0039 AC-17 (the subscriber's auth user id in the event data): whichever spec ships first adds it to `RecipientRule`, the other reuses it.

**Setting** (spec 0012 catalog): `reports.subscription_hour`, integer 0 to 23, default 7, in the Notifications section.

### State transitions

Saved report: `private ⇄ shared` (share, unshare), then deleted (hard delete, which cascades its subscriptions after the paused notices).

Subscription: `active → paused` (access lost, at a run) `→ active` (access back, at the next run), and unsubscribe deletes it.

### API surface

All routes are under `/vrms/reports`, declared before any `:param` route, and documented in `docs/openapi.json`.

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/reports/catalog` | GET | none | the reports the caller can run: key, title, description, group, dateBasis, filters, columns (allowed only, with `default`), sort keys, summary tiles, frequencies, `nextRuns` (the next send time per frequency, for the Schedule dialog's "Next" line) | `reports.view` | 403 |
| `/reports/verifiers` | GET | none | `id` and `name` of the people who closed tickets the caller can read, by name; the options of the `verifiedBy` filter | `reports.view` | 403 |
| `/reports/:key` | GET | filter params, `cols`, `sort`, `dir`, `page`, `limit` (≤ 100, default 50) | `columns` (shown), `hiddenForRole` (count), `ignored`, `rows` (ticket reports add `ticketUuid` for the Ticket ID link; it is never a column and never exported), `total`, `page`, `summary` (tiles), `totalsRow` (repair-costs) | `reports.view` + the definition's extra keys | 400 bad filter value or `BAD_PERIOD`, 403, 404 unknown key |
| `/reports/:key/export` | GET | same as preview + `format` (`csv|xlsx|pdf`), `savedId` (opt, for naming and the audit row) | streamed file | `reports.export` + `reports.view` + extra keys; `UserThrottlerGuard` 10/min | 403, 422 `PDF_TOO_MANY_ROWS`, 422 `EXPORT_TOO_LARGE`, 429 (throttle or `EXPORT_BUSY`) |
| `/reports/saved` | GET | `scope` (`mine|shared`) | list: id, name, description, reportKey, ownerName, shared, updatedAt, `canEdit` | `reports.view` | |
| `/reports/saved` | POST | `reportKey`, `name`, `description?`, `filters`, `columns`, `sort`, `shared` | the saved report | `reports.view` | 409 `NAME_TAKEN`, 422 `SAVED_REPORT_LIMIT`, 400 |
| `/reports/saved/:id` | GET | none | the saved report (columns cut to the caller, `hiddenForRole`) | `reports.view`, owner or shared | 404 (private and not owner) |
| `/reports/saved/:id` | PATCH | `lastUpdatedAt` (req), any of name, description, filters, columns, sort, shared | the saved report | `reports.view`; owner, or `reports.manage` when shared | 409 `STALE`, 409 `NAME_TAKEN`, 403, 404 |
| `/reports/saved/:id/copy` | POST | `name?` | the new private copy | `reports.view`, owner or shared | 409 `NAME_TAKEN` (the server adds " (2)" first), 422 limit |
| `/reports/saved/:id` | DELETE | none | 204 | owner, or `reports.manage` when shared | 403, 404 |
| `/reports/subscriptions` | GET | none | the caller's subscriptions with name, frequency, filters in words, nextRunAt, paused | `reports.view` | |
| `/reports/subscriptions` | POST | `reportKey` or `savedReportId`, `filters?`, `frequency`, `skipWhenEmpty?` | the subscription | `reports.view` + extra keys | 400 `FREQUENCY_NOT_ALLOWED`, 409 duplicate, 422 `SUBSCRIPTION_LIMIT` |
| `/reports/subscriptions/:id` | PATCH | `frequency?`, `skipWhenEmpty?` | the subscription | own only | 404 |
| `/reports/subscriptions/:id` | DELETE | none | 204 | own only | 404 |

Amendment 2026-12-05 (declared before `:key`, like the other fixed paths):

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/reports/favorites` | GET | none | the caller's starred report keys they can run | `reports.view` | |
| `/reports/favorites/:key` | PUT | none | 204 (also when already starred) | `reports.view` + extra keys | 403, 404 unknown key |
| `/reports/favorites/:key` | DELETE | none | 204 (also when not starred) | `reports.view` | 404 unknown key |
| `/reports/exports` | GET | none | the caller's last 10: id, reportKey, title, format, rows, outcome, createdAt, `query` (null when it can't be rerun) | `reports.view` | |

**Web** (`welinc-web-vrms`): `src/features/reports/` with `pages/ReportsPage.tsx` (`/reports`) and `pages/ReportPage.tsx` (`/reports/:key`); `lib/reportQuery.ts` (address ⇄ filters, columns and sort, pure and tested); `lib/period.ts` (presets to `from` and `to` in Manila, pure and tested); `hooks/useReport.ts`, `useSavedReports.ts`, `useSubscriptions.ts`; `src/lib/api/reportsApi.ts` (downloads through the axios instance with `responseType: 'blob'`, the file name from `Content-Disposition`). Add the nav item to `navItems.ts`, the crumbs to `breadcrumbTrail.ts`, and the keys to `src/lib/permissions/keys.ts`.

### UI (for the mockup boards)

Admin screens are designed at 1280px first (VRMS design rules). Calm management page, no illustrations. Plate chips, status pills and priority badges as everywhere else.

**`/reports` landing**
- PageHeader "Reports", context line "Ready made reports, your saved reports and schedules".
- **Ready made**: four small headed groups (Daily operations, Repairs, Costs, People), each a list of divider rows (not cards in cards): icon, name, one line description, caption "By closed date" or "Right now", and a "Scheduled · Daily" chip when it applies. The whole row is a link.
- **Saved reports**: SegmentedControl Mine | Shared, then a table: name (with description below in caption), based on, owner, Shared badge, updated, `⋮` (Open, Rename, Share or Unshare, Copy, Delete). Empty: "No saved reports yet. Open a report, set it up, then choose Save."
- **Scheduled reports** (anchor `#scheduled`): rows with name, frequency chip, filters in words, "Next: Mon 8 Dec, 07:00", Paused pill with reason, `⋮` (Change frequency, Skip when empty, Stop schedule). Empty: "Schedule a report to get it every morning or month."

**`/reports/:key`** (amended 2026-12-08: locked board `Reports-R5-B2-HideableFilters`, generator `design/gen/reports_r5b.py` in the design worktree)
- Header: back link "Reports", the title (the saved name when saved), caption "Based on Overdue tickets · Shared by <name>" or the report's description, and on the right `Schedule` (outline; "Scheduled · Daily" when on), `Save` (outline; a split menu with Save changes, Save as new, Discard when there are changes) and `Export` (default button with a menu: CSV, Excel, PDF; disabled items show their reason). No row count beside Export.
- Below the header, two equal height cards: a **Filters panel** on the left (about 264px) and the **table card** on the right. The page fits one laptop screen; the table scrolls inside its card.
- **Filters panel**: title "Filters" with "‹ Hide" on the right, then one stacked dropdown per supported filter (Period, Garage, Priority, Mechanic, Due result, "More filters" for the rest: the panel shows the first five filters the report supports in the order of the filter table above, and every further one sits under More filters; each a Combobox, multi select where AC-14 allows), Clear filters, and "Your saved versions" (saved reports with this `report_key` that the caller owns or that are shared, the caller's own first, as links; hidden when there are none). Period shows its resolved dates as plain text under the dropdown ("Nov 1 – Nov 30, 2026"); two editable date boxes replace that text only when Custom is picked. Filters apply as soon as they change (no Apply button).
- **Hidden panel**: the table card takes the full width (more default columns fit, such as Mechanics). Its header shows a `Filters (n)` button (funnel icon; n = filters not at their default) and one removable chip per active filter ("Garage: Marikina ×", "Last month ×"). The open or hidden choice is remembered per person in the browser (`localStorage`, key `vrms.reports.filtersPanel.<userId>`), the same for every report. Open is the default.
- **Headline** (replaces the tile strip; one stat, the rest behind Details): the table card header shows the report's first summary tile as one large figure with its label ("86% closed on time") and a caption from the next tiles ("36 of 40, 4 late"). A tile with a `drill` (see the engine's `summary`) renders as a link that sets that filter: "4 late" sets Due result = Late, the headline then reads "4 closed late, of 42 closed in Nov 2026" with a "Show all 42" link, and "Show all 42" or clearing the chip goes back. On the right of the header: `Details` (a dropdown listing the remaining tiles, for example average turnaround, total cost, average per repair) and `Columns`.
- Quiet notes in the page caption when they apply: "2 columns are hidden for your role", "1 filter in this saved report no longer applies", "Unsaved changes".
- Table: the shared DataTable, sticky header, sortable headers with an arrow, plain plate text in the plate column, ticket IDs in `font-mono` as links to the ticket, status pills, priority badges, readable dates ("Nov 27, 2026"; ISO only in files), pesos right aligned without ".00". Due result uses soft square pills: On time green tint, Late amber tint (never red: a closed late repair is not a "needs you" count). Repair costs ends with a bold totals row.
- Footer inside the table card: "1,284 rows", plus "Page 3 of 26", the arrows and GoToPageInput only when there is more than one page.
- **States**:
  - Loading: headers plus 8 skeleton rows; the headline as a skeleton.
  - Error: the shared ErrorState with Retry; Export disabled.
  - Empty: the AC-17 texts with Clear filters (positive wording on the snapshots); Export disabled.
  - Huge (2,331 rows and up): paging as usual; the menu shows PDF disabled with "PDF holds up to 2,000 rows. Use Excel for these 2,331 rows".
  - Over 100,000: every format disabled with the reason.
  - Exporting: the busy menu item "Preparing Excel…".
  - No access: the shared 403 scene.
  - Costs hidden: money figures leave the headline, Details and the columns (simply absent), plus the note in the caption.
- **Columns popover**: title "Columns" with "7 of 13 shown", a list of rows (drag handle, checkbox, label, a small "Costs" tag on money columns when visible), "Reset to default" at the bottom. The last checked box can't be unchecked.
- **Save dialog** (ResponsiveDialog): Name, Description, the share switch with the helper "Everyone who can open Reports will see it. Only you and admins can change it."
- **Schedule dialog** ("Schedule this report"): frequency as ChoiceChips (only the allowed ones), "Skip when there's nothing to report" switch, a preview line "Next: tomorrow at 07:00, to <your email> and your notifications".
- **Phone (375px)**: the header actions move into one `⋮` menu; `Filters (n)` and `Columns` sit under the title; `Filters (n)` opens a bottom sheet with the same stacked filters, Clear filters and a "Show 42 repairs" button; rows become divider cards (AC-41); the headline stays one figure with Details.

**Subscription email** (spec 0031 template): subject "[VRMS] <Report>: <headline> (<period>)", for example "[VRMS] Overdue tickets: 4 overdue tickets (Fri 5 Dec)" or "[VRMS] Completed repairs: 86% closed on time (Nov 2026)". Body: the headline and caption, then every tile as a small table (Details), one sentence of filters, an "Open the report" button linking to `<WEB_APP_URL>/reports/<key>?…&from=…&to=…` (or `?saved=<id>&from=…`), and a footer "Stop this schedule" (link to `#scheduled`).

### Value sourcing

| Action | Value | Source |
|---|---|---|
| Any report | Period `[from, to)` | `period` preset or `from`/`to` params, resolved in `Asia/Manila` by `report-context.ts` (and `lib/period.ts` on the web, same rule) |
| Any ticket report | Ticket ID, plate, make and model, garage | `repair_tickets.repair_number`, `vehicles.plate_number`, make and model, `garages.name` |
| Any ticket report | Main issue | the ticket's first `repair_issues` row by `created_at, id` |
| Any ticket report | Issue types | distinct `issue_categories.name` of its issues |
| Any ticket report | Mechanics | `ticket_assignments` → `mechanics.name`, joined by ", " in `assignedAt` order |
| Any ticket report | In house or outsourced, shop | outsourced when the ticket has any `outsourced_jobs` row; shop = the latest job's `shop_name` |
| Repair tickets, Completed | Days open, turnaround days | (`closedAt` or now) − `createdAt`, in days with one decimal |
| Several | Due date, due source | `repair_tickets.due_at`, `due_at_source` (labels: AUTO Automatic, MANUAL Set by hand, other sources by their spec 0030 label) |
| Several | Due result and state | `due-result.ts` (table above), `dueSoonAt` from `due-dates.ts` with the `tickets.due_soon_hours` setting |
| Overdue | Days overdue | now − `dueAt`, days with one decimal |
| Active | Days in the shop | now − `createdAt` |
| Active | Last activity | `repair_tickets.last_activity_at` |
| Repair tickets, Completed | Verified by, verified at | `verified_by_name`, `verified_at` |
| Money columns | Parts, labour, outside shop, total | `parts_cost`, `labor_cost`, `outsourced_cost`, `total_cost` (always `ticketTotal()`); masked by `canViewCosts(ability)` |
| Repair costs | Period label | `to_char(closed_at at time zone 'Asia/Manila', 'YYYY-MM')` or `'YYYY'`, shown as "Nov 2026" or "2026" |
| Repair costs | Change against previous period | (this total − previous total) ÷ previous total, where the previous period's total is read from the database (so the first period shown still gets a change); blank when the previous total is 0 |
| Repairs per vehicle | Comebacks | count of tickets with an issue whose `repeat_of_issue_id` is set (with an issue type filter, an issue of that type) |
| Repairs per vehicle | Days in the shop | the union of the truck's ticket intervals [`createdAt`, `closedAt` or now) clipped to the period, in days. Not `vehicle_changes`: since spec 0029 the truck status belongs to VMMS, and VRMS no longer writes ticket caused status rows |
| Mechanic workload | Open now, in progress now | `ticket_assignments` on tickets in `OPEN_STATUSES`, and those in `IN_PROGRESS` (`mechanic-workload.ts` counts) |
| Mechanic workload | Sent back in the period | `audit_logs` `STATUS_CHANGE` rows on the mechanic's tickets where `changes` holds `repairStatus` from `FOR_VERIFICATION` to `IN_PROGRESS` (move M6), `createdAt` in the period |
| Mechanic workload | Return rate | sent back ÷ (closed in the period + sent back) |
| Mechanic workload | Home garage | `mechanics.garage_id` → `garages.name` (spec 0040, merged) |
| Mechanic workload | Logged hours, efficiency | spec 0039 AC-32 rules over `time_entries` (with `reports.labour.view`; added with 0039's table, AC-12) |
| Outsourced | All job columns | `outsourced_jobs` fields; days at the shop = (`returnedAt` or now) − `sentAt`; result On time when `returnedAt` ≤ `expectedAt`, Late when later, At shop when not returned; over by = `finalCost − authorizedAmount` when both are set |
| Issues sheet | Hours entered, known fix | `repair_issues.hours_spent`, `knowledge_entries.title` by `knowledge_entry_id` |
| About sheet, PDF header, audit row | Exported by, role, time | the JWT (`name`, `email`, VRMS role names), server now |
| Subscription send | Subscriber's rights | `vrms_people.roles` (`String[]` role codes; `isActive` and not `deleted`) mapped to `{ role, system: 'VRMS' }` → `PermissionsService.abilityFor({ sub, roles })` |
| Subscription send | Email address | resolved by the spec 0031 email path from the user id |
| Subscription send | Send time | `reports.subscription_hour` setting |

### Key invariants

- One definition per report: preview, export and subscription read the same registry entry, so a file can't drift from the screen.
- Rights are applied only on the server (rows by `readableTickets`, money by `canViewCosts`, columns by `requires`). The web never decides what a person may see.
- `audit_logs` stays append only. Report rows go through `audit-events.ts` builders like every other row.
- A saved report never stores a column the definition doesn't know (validated on save). Reads still tolerate unknown ids (AC-34).
- A private saved report is readable only by its owner. `reports.manage` acts only on shared ones.
- At most one send per subscription and period (`last_period_*` plus the claim).
- Export files are never stored. They stream and are gone.

### Security model

- Keys per AC-31, CASL rules in `ability.factory.ts`, `@RequirePermission` on every route (route test).
- Ownership on saved reports and subscriptions is checked in the service against `req.user.sub`, never by email or name.
- CSV formula injection guard (AC-19). Excel cells are written typed, so text is never evaluated.
- Exports are rate limited (AC-24). The 100,000 row cap protects memory and the database.
- Subscription emails carry counts and a link only. The link still needs sign in and the full permission checks.
- Erasure (suite spec 0012): the erasure rewrite adds `saved_reports.owner_name` and `updated_by_name`. An erased owner's private saved reports and all their subscriptions are deleted, and their shared ones stay with "Deleted user" as the owner.
- No new personal data beyond names already copied elsewhere. Sentry gets no report content (`beforeSend` unchanged).

### Configuration required

No new environment variables. `exceljs` is a new backend dependency (pin the exact version, and check `audit-ci`). `jspdf` and `jspdf-autotable` leave web-vrms. One new setting, `reports.subscription_hour`.

### Critical test scenarios

- Happy path: an Admin filters Completed repairs to last month and Marikina, hides two columns, exports Excel. The Report sheet rows, columns and order equal the preview, and the About and Issues sheets are present. One `REPORT_EXPORTED` row has `outcome: ok` and the row count. Verifies **AC-9**, **AC-16**, **AC-18**, **AC-20**, **AC-25**.
- Costs hidden: a custom role with `reports.view` and no `ticket.costs.view` opens a shared saved report on Completed repairs that holds Total. Total is absent from the preview, the CSV and the summary, the note shows, and Repair costs is not in the catalog. Verifies **AC-31**, **AC-33**.
- Row scope: a role without `ticket.view_all` sees only assigned tickets in Repair tickets, counts and totals included. Verifies **AC-32**.
- PDF cap: 2,001 rows gives a 422 `PDF_TOO_MANY_ROWS` and a `failed` audit row. Verifies **AC-21**, **AC-25**.
- Streaming: a 60,000 ticket fixture exports CSV and Excel with flat memory and no timeout. Verifies **AC-22**.
- Due result: every row of the due result table holds as a unit test, including a reclosed ticket (latest `closedAt`). Verifies **AC-8**, **AC-9**.
- Saved reports: a duplicate name gives 409. A stale PATCH gives 409 `STALE`. A Chief can't edit an Admin's shared report but can copy it. An Admin with `reports.manage` can unshare a Chief's shared one but gets 404 on their private one. Verifies **AC-27** to **AC-29**.
- Subscription: two job instances run the same minute and exactly one notification and one `REPORT_SENT` row appear. After 3 days of downtime only one send is made. Verifies **AC-39**.
- Lost access: a Chief loses `reports.view` and the next run pauses the subscription with one paused notification and no send. When the key returns, it sends again. Verifies **AC-38**.
- Skip when empty: zero overdue with skip on sends nothing, and with skip off sends "Nothing overdue today". Verifies **AC-37**.
- CSV guard: a description starting with `=SUM(` gets a leading `'`, and a negative change % on Repair costs stays a plain number. Verifies **AC-19**.
- Outside shop money: a role with `ticket.costs.view` but no `ticket.outsource.costs` sees Outsourced repairs without authorized, final cost and over by, and Repair tickets without outside shop. Verifies **AC-33**.
- Export disconnect: the client drops mid stream; one `REPORT_EXPORTED` row with `failed` and `ABORTED`, and the transaction is released. Verifies **AC-25**.
- Mechanic denied: a Mechanic calls `/vrms/reports/catalog` and gets 403, and the sidebar has no Reports item. Verifies **AC-1**, **AC-31**.

## Build plan

Tracer Bullet: one report end to end through every layer first (keys, engine, preview, export, audit, page), then thicken. The page redesign rules apply (Facade for the look), so the first UI is built straight onto the approved mockup board.

1. Keys: `reports.view`, `reports.export`, `reports.manage` in welinc-auth's `prisma/catalog/vrms.ts` (shared repo, its own PR first) and in VRMS `catalog.ts`, CASL rules, web `keys.ts`. Satisfies **AC-31**.
2. Engine skeleton plus the **Overdue tickets** definition: registry, `report-context.ts` (period, columns, sort, costs, scope), `due-result.ts` with unit tests, catalog and preview routes, the speed indexes in migration `20261209000000_report_indexes`. Satisfies **AC-8**, **AC-14**, **AC-15**, **AC-32**, **AC-33**, **AC-34**, **AC-42**.
3. Web: the Reports nav item and crumbs, the `/reports` landing (Ready made group only), `/reports/:key` with the filter bar, address state, headline with Details (the per report table), the Filters panel with its hidden state (`localStorage` key, `Filters (n)`, chips), the phone filter sheet (its "Show n" count from `total`), paged table, all states and the phone cards. Satisfies **AC-1**, **AC-2**, **AC-4**, **AC-14**, **AC-15**, **AC-17**, **AC-41**.
4. Export for that report: CSV, Excel (with About), PDF writers, the streamed route, caps, throttle, file names, `REPORT_EXPORTED` plus the `REPORTS` audit category and the audit list rule, and the web Export menu with the busy and failure states. Satisfies **AC-18** to **AC-26**.
5. The other seven definitions, including the Issues sheet, the Repair costs totals row and group by year, and the spec 0040 and 0039 columns behind their existence checks. Satisfies **AC-6**, **AC-7**, **AC-9** to **AC-13**, **AC-20**.
6. Column picker (dnd-kit, keyboard, `cols` in the address, Reset). Satisfies **AC-16**.
7. Saved reports: migration `20261209010000_saved_reports` (`saved_reports`, `report_subscriptions`, enum, partial indexes, check), service and routes, audit builders, the Saved section, the Save, Save changes, Save as new, Copy, Share and Delete flows, notes for hidden and ignored columns. Satisfies **AC-3**, **AC-27** to **AC-30**, **AC-33**, **AC-34**.
8. Subscriptions: routes, the `report-subscriptions.job.ts` (`@Interval` every 5 min like `due-alerts.job.ts`, claim with `SKIP LOCKED`, catch up once, `reportJobFailure`, a new `JobName`), the two notification types and their email template, the `reports.subscription_hour` setting, the pause and resume rules, erasure handling, the Subscribe dialog, and My subscriptions plus the link from notification settings. Satisfies **AC-35** to **AC-40**.
9. Retire the old exports: the Analytics Reports tab, the Master buttons, `export.ts`, `src/lib/export.ts`, `jspdf` and `jspdf-autotable`, and the pointer link on Analytics. Satisfies **AC-5**.
10. Seed (realistic, per AC-43), `npm run openapi`, and the `docs/openapi.json` commit. Satisfies **AC-43**.

Amendment 2026-12-05 (landing extras):

11. Favorites: migration `20261209020000_report_favorites`, the three routes, erasure, unit tests. Satisfies **AC-44**.
12. Recent exports: the `query` entry on `reportExportedEvent`, `GET /reports/exports`, unit tests, and the Audit logs page leaving that entry out. Satisfies **AC-45**.
13. Web landing extras: the star and Favorites view, the Recent exports view, "What it looks like" and the search. Satisfies **AC-44** to **AC-47**.

## Consequences

**Positive**:
- One place for every list and file, matching the UAT and BRD reports (FR-001, FR-002, FR-004, the monthly report) and WL-603's four reports.
- Files always match the screen, rights are enforced in one place, and exports are traceable.
- Saved and shared reports plus subscriptions give management a routine without building spreadsheets.

**Negative / tradeoffs**:
- A sizeable build: eight SQL definitions, three writers, two tables, a job and a page. The definitions are the bulk and need careful tests on the due and turnaround numbers.
- A new dependency (`exceljs`) and a new PDF table layout on `pdf-lib` (no table helper, so header repeat and page breaks are hand written).
- Long exports hold a `REPEATABLE READ` transaction for up to 180 s, which is fine at our volume but would need a replica or a job queue at real fleet scale.
- No custom report builder beyond columns, filters and sort: no new calculated fields, no joins chosen by the user.
- Removing the Master PDF drops the AI stats and the vehicle risk table from any file. They stay on the Analytics screen.

**Neutral**:
- Spec 0039's planned Labour section on Analytics (its AC-32) becomes columns of Mechanic workload, and its `/analytics/labour` route is not needed.
- The scope note about joining `vehicle_changes` for availability no longer applies (see Value sourcing).
- `welinc-web-vrms/AGENTS.md` lines on `export.ts` and the analytics export rule become stale (for `/sync`).

## Follow-up

- [ ] PM list (Jira), 2026-12-08: "Subscribe" and "Subscriptions" are "Schedule" and "Scheduled reports" on screen. The report page design changed from a tile strip to one headline with Details and a hideable filter panel (board Reports-R5-B2).

- [ ] welinc-auth PR (shared repo): the three `reports.*` keys with labels, group "Records" and defaults, merged and deployed before VRMS uses them.
- [x] Update spec 0039: AC-32 moves to this spec's Mechanic workload columns. Drop `/analytics/labour` and the PDF master section from its plan. Keep `reports.labour.view`.
- [ ] PM list (Jira): WL-601 and WL-602 wording to "Reports page with ready made reports, custom columns, saved and shared reports, CSV, Excel and PDF export, export audit and subscriptions". WL-603 lists the eight reports. Add the new keys and the subscription feature. BRD and RTM: FR-001, FR-002 and FR-004 are now met by Active repairs, Overdue tickets and Repair costs (yearly).
- [ ] `/sync` after build: the web-vrms and backend `AGENTS.md` lines (the reports module key files, the export cap and the analytics export lines removed).
- [ ] Ask first after the build: `break-ui` (long names, 12,480 rows, empty filters), `web-design-guidelines`, `impeccable` on the new page.
