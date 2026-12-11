# 0043. Analytics: pick a number

**Date**: 2026-12-08
**Status**: In Progress
**Amended**: 2026-12-12: AC-29, the garage filter replaces the top bar picker on this page.

## Summary

The Analytics page becomes one screen: a list of key numbers on the left, and on the right one pane that explains the number you pick (its trend, then garages, issue types and trucks). Dates, garage and issue type filter everything, and every number is compared with the period before. "See these repairs" opens the matching list in Reports. The old tabs and charts go away, and Chief Mechanics get the page too.

For building: one small change in welinc-auth, three new read routes and two report filters in the backend, one rebuilt page in the web app. No new tables and no migration.

## Requirements

**User stories**:
- As an Admin, I want to see whether repairs are getting faster, cheaper and better, and which garage, issue type or truck is behind it, so I know where to act.
- As a Chief Mechanic, I want the same view of the shop, so I can spot what keeps coming back.

**Acceptance criteria**:

*Page and filters*
- **AC-1**: `/analytics` (title "Analytics") has no tabs. From 768px up it shows two panels of equal height: the number list, and the pane for the picked number. At 1440 by 800 nothing scrolls. On a shorter laptop the pane scrolls inside its panel and the page doesn't. Layout and wording follow board `Analytics-R2-C2-PickANumber-S2.dc.html`; where the board and the design files differ (type sizes, money format), the design files win.
- **AC-2**: The list holds, in this order: Repairs closed, Average days in shop, Finished on time, Repair spend, Comeback rate, Fixed first time, and AI suggestions used (AC-16). Each row shows its label, its value, the change ("Up from 2.1", "Down from 84%", "Same as before", "No earlier data") and a small trend line. "Average days in shop" is picked at first.
- **AC-3**: Three dropdowns filter the whole page: **Dates** (Last month, Last 3 months, Last 6 months as the default, Last 12 months, This year, Custom dates), **Garage** (all or one) and **Issue type** (all or one). **Reset** shows only when a filter is off its default. The header names the dates and what they are compared with ("Jun to Nov 2026, compared with Dec to May").
- **AC-4**: The picked number and the filters live in the address (`number`, `period`, `from`, `to`, `garageId`, `categoryId`), so a reload or a shared link opens the same view. An unknown number, or one the viewer may not see, falls back to Average days in shop.

*The numbers*
- **AC-5**: Every number except AI suggestions used reads `CLOSED` tickets whose `closed_at` falls in the dates, limited to the tickets the viewer may read. The rules are in the Metric rules table. For the same dates, garage and issue type, Repairs closed, Average days in shop and the on time counts equal the Completed repairs report, and Repair spend equals the Repair costs total.
- **AC-6**: Fixed first time counts every issue on those closed tickets, with or without a guide, followed or not. An issue misses when the verifier ever sent it back, or a later issue on a ticket that isn't cancelled is linked to it as a repeat. A guide's own page keeps its own rate (spec 0044).
- **AC-7**: A rate or average with fewer repairs behind it than the setting `analytics.min_repairs` (5) shows "Too few repairs" instead of a figure. This holds for the list, the garage and issue type bars, each chart point (a gap in the line) and the figure before. Totals (Repairs closed, Repair spend, the truck lists) always show. With fewer than two drawable points the chart area reads "Too few repairs for a trend".
- **AC-8**: With no closed repairs in the dates, the pane reads "No repairs closed in these dates" and "Pick a longer period, or choose Reset." AI suggestions used keeps its own pane.

*The pane*
- **AC-9**: The pane shows the number's name, one sentence naming the worst garage and issue type ("Slowest in Sta. Rosa, and on transmission repairs."), the chart, and up to three lists: By garage, By issue type, and the trucks behind it (top 7). Rates and averages draw a line with the period before dashed behind it; totals draw columns.
- **AC-10**: Choosing a garage bar sets the Garage filter. By garage hides while one garage is picked, and By issue type hides while one type is picked.
- **AC-11**: A truck row shows a plain text plate, its figure, and its model, garage and repair count in a tooltip. Choosing it opens the truck history (`TruckHistoryLink`, spec 0036).
- **AC-12**: Outside shops, replacing the In house vs outsourced card (spec 0038 child 0001, AC-14): Repairs closed splits its columns into In house and Outside shop, and Repair spend splits its columns into Parts, Labour and Outside shops.
- **AC-13**: "See these repairs" opens the matching report with the same dates, garage and issue type (Drill table). It shows only with `reports.view`. AI suggestions used has none.
- **AC-14**: Completed repairs gains two filters, **Comeback** (Yes, No) and **Fixed first time** (Yes, No), on screen, in files, in saved reports and in schedules. They use the same rules as the numbers.

*Rights*
- **AC-15**: `analytics.view` is on by default for Admin and Chief Mechanic, off for Mechanic. Without `ticket.costs.view` the Repair spend row is left out (no note), and the server never sends a peso figure. With it but without `ticket.outsource.costs`, Repair spend shows plain totals with no split.
- **AC-16**: AI suggestions used shows only while the AI module is on, with spec 0042 AC-26's rule (used ÷ shown). Its third list is Most suggested guides, linking to each guide. **Details** opens the rest of AC-26 (calls, failures, average time, calls by feature, flags by reason, used and then came back) for the same dates, labelled "All garages and issue types". Below the minimum it reads "Too few suggestions".

*Phone, states, colours*
- **AC-17**: Below 768px the page is the list of numbers with the filters above it. Tapping a number opens its pane as its own screen with a back link. The phone's back button returns to the list, and the filters stay. Opened from a link, the back link still goes to the list.
- **AC-18**: The list and the pane load, fail and retry on their own, with skeletons and the shared error state. A failed call never shows a made up or stale number. A slow answer for an earlier choice never replaces a newer one.
- **AC-19**: Every chart has a text table for screen readers, its points are reachable by keyboard, and up or down is always a word, never colour alone.
- **AC-20**: `--chart-1`, `--chart-2` and `--chart-3` become `#4350b8`, `#1a9e8a` and `#8e3b74`, so no chart uses gold. The dashboard Pipeline moves to the status tokens, so its colours still mean statuses.

*Old parts*
- **AC-21**: The old tabs, charts, vehicle risk table, Refresh button, the "Lists and exports moved to Reports" link and the nine old `/vrms/analytics/*` routes are gone. `GET /vrms/ai/outcomes` stays.

- **AC-29** (added 2026-12-12): Analytics has its own garage filter (already `garageId` in the address, AC-4) and the top bar garage picker is not shown on this page. A person without `ticket.view_all` sees their garage as read only text in the top bar. Same rule as the Audit log (spec 0045 AC-31) and Reports (spec 0041 AC-50).

## Decision

**Chosen option**: Option 2, new read routes beside the old ones, then switch the page and remove the old ones.

One shared SQL source (one row per closed ticket) feeds every number, every breakdown and the two new report filters, so the page and Reports can't disagree.

**Implementation skills**: `nestjs-best-practices`, `prisma-client-api`, `shadcn`, `vercel-react-best-practices` (all in `.claude/skills/`).

## Rationale

See [rationale.md](rationale.md).

## Feature design

**Data model sketch**: no new tables, columns or migration. It reads `repair_tickets` (`closed_at` is indexed), `repair_issues` (`repeat_of_issue_id` is indexed, `first_returned_at`), `outsourced_jobs`, `issue_categories`, `garages`, `vehicles`, `ai_issue_suggestions`, `knowledge_entries`.

**Dates** (new `modules/analytics/analytics-period.ts`, pure). All days are Asia/Manila, `from` inclusive, `to` exclusive.

| `period` | Dates | Compared with |
|---|---|---|
| `last_month`, `last_3_months`, `last_6_months` (default), `last_12_months` | that many whole calendar months, ending with last month | the same number of months just before |
| `this_year` | Jan 1 to the end of today | the same days last year |
| `custom` | `from`, `to`, through `resolvePeriod('custom', …)` in `reports/period.ts` (up to 5 years); a `to` after today is cut to the end of today, a `from` after today is 400 `BAD_PERIOD` | the same number of days just before |

These presets stay out of the Reports `PERIOD_PRESETS`. In the address `to` is exclusive, as in Reports; the date picker shows the last included day.

**Chart steps** (`bucket`): days up to 14 days, weeks up to 100 days, else calendar months. Finished on time, Comeback rate, Fixed first time and AI suggestions used switch to months as soon as the dates touch 3 calendar months. Weeks start at `from`; a last piece shorter than 4 days joins the week before it. The dashed line pairs step 1 with step 1 of the period before; an extra step is not drawn but still counts in the figure before. The list's trend lines use the same steps as each number's pane.

**Metric rules** (over the `facts` source below)

| `key` | Value | Counted against the minimum | Good is | Trucks list |
|---|---|---|---|---|
| `closed` | tickets | none, a total | neither | Most repaired trucks (tickets) |
| `days` | average of `daysBetween(created_at, closed_at)`, each ticket rounded to one decimal as the report does | tickets | down | Most days in the shop (sum) |
| `ontime` | on time ÷ (on time + late), from `dueResultSql`; no due date is left out | tickets with a due date | up | Most late repairs (tickets) |
| `spend` | sum of `total_cost` (null is 0) | none, a total | neither | Most expensive trucks (sum) |
| `repeat` | tickets with an issue whose `repeat_of_issue_id` is set ÷ tickets | tickets | down | Most comebacks (tickets) |
| `first` | issues with `first_returned_at` null and no later issue (ticket not `CANCELLED`) pointing back ÷ issues | issues | up | Most second tries (issues) |
| `ai` | `KNOWN_FIX` suggestions matched by `MEANING` with `shown_at` in the dates and `accepted_at` set ÷ those shown | suggestions shown | up | Most suggested guides instead |

- `repeat` reads spec 0044's issue link, not `is_repeat_repair` (spec 0029's count rule, which feeds only the VMMS alert and the "Recurring issue" chip). On screen it is a "comeback"; the keys keep `repeat`.
- **Issue type filter:** ticket numbers count a ticket that has any issue of that type, with its whole cost and days, like Reports. `first` counts only issues of that type, and `repeat` needs the repeat issue itself to be of that type.
- **By issue type:** a ticket with two types counts under both, so the bars can add up to more than the total. The list says so in a tooltip on its heading. Issues without a type show as "No type". Up to 7 rows.
- Garage is always the ticket's garage. AI rows use the suggestion's ticket and issue for garage and type.
- Garage and issue type rows are sorted worst first (highest first for `closed`, `days`, `spend` and `repeat`; lowest first for the rest); "Too few repairs" rows go last. Trucks with 0 are left out, and ties sort by repairs, then plate.
- The sentence names the first garage and the first type that have a figure. A part is left out when fewer than two rows have a figure, when the top two show the same figure, or when that filter is set.
- While the dates reach into the last `tickets.repeat_repair_days` days, the Fixed first time pane adds "Repairs from the last 30 days can still come back." (with the setting's number).

**Backend pieces** (`src/modules/analytics/`)
- `analytics-facts.ts`: `factsSql(ctx)`, one row per closed ticket in either window: ticket, garage and vehicle ids, `closed_at`, days, due result, parts, labour, outside and total cost, has a `CLOSED` shop job, is a repeat, issue count, missed issue count. It reuses `scopeSql`, `dueResultSql`, `daysBetween`, `MAKE_MODEL` and the garage and type filters from `modules/reports`.
- `issue-outcome-sql.ts` in `modules/reports/report-definitions/`: the one SQL rule for "is a repeat" and "fixed first time", with the issue type limit. The numbers and the two report filters both import it.
- `analytics-period.ts` and `analytics-numbers.ts` (steps, minimum rule, comparison): pure, unit tested.
- Steps are grouped in SQL with `width_bucket(closed_at, <bounds>::timestamptz[])`. Each request runs in one read only `RepeatableRead` transaction, as Reports does. Tagged templates only. No cache.

**API surface**. All need `analytics.view` (module `analytics`). Shared inputs: `period`, `from`, `to`, `garageId`, `categoryId`.

| Endpoint | Method | Key outputs | Key errors |
|---|---|---|---|
| `/vrms/analytics/numbers` | GET (new) | `period` (`from`, `to`, `previousFrom`, `previousTo`), `minRepairs`, `numbers[]`: `key`, `value`, `sample`, `previous`, `previousSample`, `trend[]` | 400 `BAD_PERIOD`, 400 `BAD_FILTER` (an id that isn't a uuid) |
| `/vrms/analytics/numbers/:key` | GET (new) | `period`, `minRepairs`, `bucket`, `value`, `sample`, `previous`, `previousSample`; `series[]`: `from`, `to`, `value`, `sample`, `previous`, `previousSample`, `parts` (`closed`: `inHouse`, `outside`; `spend`: `parts`, `labour`, `outside`, or null); `garages[]` and `issueTypes[]`: `id`, `name`, `value`, `sample` (garages add `previous`, `previousSample`); `trucks[]`: `vehicleId`, `plate`, `model`, `garage`, `repairs`, `value`; `guides[]` for `ai`: `entryId`, `name`, `shown`, `used`; `repeatDays` for `first` | as above; 404 unknown key; 403 `spend` without `ticket.costs.view`; 403 `MODULE_DISABLED` for `ai` while AI is off |
| `/vrms/analytics/choices` | GET (new) | `garages[]`, `issueTypes[]` (`id`, `name`): the active ones, plus any a closed ticket uses | |
| `/vrms/ai/outcomes` | GET (existing) | AI Details. It includes both ends, so the web sends `to` minus 1 ms | as today |
| `/vrms/reports/completed-repairs` | GET (existing) | new filters `repeatRepair` and `fixedFirstTime`, values `yes`, `no` (both means no filter) | 400 `BAD_FILTER` |

`value` and `previous` are null when the sample is under the minimum. Rates arrive unrounded (0 to 100) and the web rounds once: whole percent, except Comeback rate with one decimal. Days show one decimal. The big peso figure may round (₱1.28M); pesos in lists and tooltips show 2 decimals. "Same as before" compares the shown text.

**Drill** (always `period=custom` with the resolved `from` and `to`, plus `garageId` and `categoryId` when set)

| Number | Opens |
|---|---|
| Repairs closed | `/reports/completed-repairs` |
| Average days in shop | the same, `sort=turnaroundDays&dir=desc` |
| Finished on time | the same, `dueResult=LATE` |
| Comeback rate | the same, `repeatRepair=yes` |
| Fixed first time | the same, `fixedFirstTime=no` (lists tickets, so it can be fewer rows than missed issues) |
| Repair spend | `/reports/repair-costs`, `group=month` |

**Value sourcing**

| Where | Value | Source |
|---|---|---|
| Header | both date ranges | `period` in the answer |
| List | value, change, trend line | `numbers[]` |
| List | "No earlier data" | `previousSample` is 0 |
| List | "Too few repairs before" | `previous` null with `previousSample` above 0 |
| Pane | "Too few repairs" | `value` null; the limit is `minRepairs` from the setting |
| Pane | sentence | `garages[]` and `issueTypes[]` in the order sent |
| Columns | Outside shop count | the ticket has an `outsourced_jobs` row with state `CLOSED` |
| Columns | Outside shops money | `repair_tickets.outsourced_cost`, with `ticket.outsource.costs` |
| Truck row | model, garage | `MAKE_MODEL`; the garage of the truck's latest ticket in the dates |
| Guides list | shown, used | the `ai` rule grouped by `knowledge_entry_id` |
| Filters | choices | `/vrms/analytics/choices` |
| "Can still come back" | days | `tickets.repeat_repair_days` |

**Key invariants**
- The page's numbers and the report behind "See these repairs" use the same SQL rules.
- No peso figure, and no order based on one, reaches a caller without `ticket.costs.view`.
- Nothing is stored or cached; every answer is read live.

**Security model**: page and routes need module `analytics` and `analytics.view`. Rows follow `scopeSql` (all tickets with `ticket.view_all`, else the viewer's own). Truck history keeps its own rights.

**Configuration required**: no env variables. New setting `analytics.min_repairs`: group "Analytics", label "Repairs before a rate shows", int, default 5, min 3, max 50, unit "repairs", module `analytics`.

**Web pieces** (`src/features/analytics/`): `pages/AnalyticsPage.tsx`; `components/` NumberList, NumberPane, AnalyticsFilters, TrendChart and ColumnsChart (Recharts, already installed), BreakdownBars, AiDetails; `hooks/useNumbers.ts`, `hooks/useNumber.ts`; `lib/numbers.ts` (labels, formats, sentence, drill links) and `lib/query.ts` (address state). Phone layout uses `useMediaQuery('(max-width: 767px)')`: no `number` in the address is the list, a `number` is the detail screen, and focus moves to its heading. A tap adds a history entry on the phone; on wider screens picks replace it.

**Critical test scenarios**
- Same dates, garage and type: `closed`, `days` and the on time counts equal Completed repairs, and `spend` equals the Repair costs total. Verifies **AC-5**.
- An issue sent back once, one with a later repeat, one whose repeat is on a cancelled ticket, one whose guide was not followed: the first two miss, the last two count as fixed. Verifies **AC-6**.
- 4 closed repairs: rates are null, totals show; with 5 they show. Verifies **AC-7**.
- `repeatRepair=yes` with an issue type returns exactly the tickets counted in `repeat` for that type. Verifies **AC-14**.
- Without `ticket.costs.view`: `numbers` has no `spend`, and `numbers/spend` is 403. Without `ticket.outsource.costs`: `parts` is null. Verifies **AC-15**.
- `ai` with no garage or type equals `/vrms/ai/outcomes` for the same dates (all tickets readable). Verifies **AC-16**.
- Periods: January (Last month is December), a leap day, a custom range ending today, weeks with a short last piece. Verifies **AC-3**.
- `closed` split: a ticket with a `CLOSED` shop job is Outside shop; one whose job was ended without closing is In house. Verifies **AC-12**.

## Build plan

Facade first (the UI refresh phase rule): the page is built on a typed fixture in its own branch, and that branch merges only once it runs on the real routes. No fixture ships.

**Milestone 1: the page on a fixture** (welinc-web-vrms, not merged yet)
1. The answer types above in `lib/api/analyticsApi.ts`, and one fixture used only by tests and `dev-ui`. Satisfies **AC-2**.
2. Page, list, pane, charts, lists, filters and address state, with the pure `lib/` files and their tests. Satisfies **AC-1** to **AC-4**, **AC-7** to **AC-12**, **AC-19**.
3. Chart tokens, and `RepairProgressChart` on the `status-*-fg` tokens. Satisfies **AC-20**.
4. Phone list and detail screens. Satisfies **AC-17**.

**Milestone 2: the default right** (welinc-auth)

5. `analytics.view` defaults become `defaults(true, true, false)` in `prisma/catalog/vrms.ts`, with any test that pins them. Satisfies **AC-15**.

**Milestone 3: the numbers** (welinc-backend-vrms)

6. `analytics-period.ts`, `analytics-numbers.ts`, the setting, `issue-outcome-sql.ts`, `analytics-facts.ts`, with unit and database tests. Satisfies **AC-3**, **AC-5** to **AC-7**.
7. The three new routes with the cost, module and row rules; the old nine stay. Update `permissions.fake.ts` and `ai-analytics-permissions.spec.ts`. Satisfies **AC-5**, **AC-8**, **AC-9**, **AC-12**, **AC-15**, **AC-16**.
8. The two Completed repairs filters: `FilterName`, `FILTER_NAMES`, `checkValues`, the definition, and their words in `report-words.ts`. Satisfies **AC-14**.
9. Check the demo seed: every number shows a figure for Last 6 months in each garage, and rates look like a real shop. Adjust `prisma/seeds/known-fixes.seed.ts` or `ai-suggestions.seed.ts` only if one doesn't. Satisfies **AC-7**.

**Milestone 4: connect** (welinc-web-vrms)

10. Swap the fixture for the routes, with loading, error, retry and late answer handling, the AI pane with Details, and the cost rules. Satisfies **AC-8**, **AC-15**, **AC-16**, **AC-18**.
11. "See these repairs", and the two filters in the Reports panel: `LIST_FILTERS`, `FILTER_LABELS`, `FILTER_ORDER` (last, under More filters), `useChoices`. Satisfies **AC-13**, **AC-14**.
12. Delete the old page parts (both old tabs, `AiInsightsTab`, `IssueFrequencyChart`, `OutsourcingCard`, `useAnalyticsData`, unused `ChartPrimitives` and `utils.ts`), and add `analytics.view` to the chief in `navItems.test.ts`. Satisfies **AC-15**, **AC-21**.

**Milestone 5: clean up** (welinc-backend-vrms, after the web is live)

13. Remove the nine old routes and their service code and tests. Satisfies **AC-21**.

## Migration plan

**Strategy**: strangler (new routes beside the old ones, then switch, then remove).
**Phases**:
1. welinc-auth. The catalog sync updates the key's default and fills only missing cells. It never overwrites an existing unlocked cell, so Chief Mechanic stays off on databases that already exist.
2. welinc-backend-vrms, milestone 3.
3. welinc-web-vrms, milestones 1 and 4 together.
4. By hand, once on staging and once on each local stack that isn't rebuilt from empty: a suite admin opens the VRMS permission matrix in the portal and turns on "See the Analytics page" for Chief Mechanic. A reseed doesn't do this. A fresh database needs nothing. Custom roles stay as they are.
5. welinc-backend-vrms, milestone 5.

**Rollback**: until phase 5, revert the web and the old page works again. After it, revert phase 5 first.
**Risks**: web before backend gives a page of errors, so keep the order. Only welinc-web-vrms calls the old routes (the shared phone app doesn't).

## Consequences

**Positive**:
- One place answers "are we getting better, and where is the problem", and its lists always match.
- The page follows filters for the first time.

**Negative / tradeoffs**:
- All time totals, status counts, aging and tickets opened per month leave Analytics. Open work is on the Dashboard and in the Active repairs and Overdue reports.
- The month presets end with last month, so this month shows only under This year or Custom dates.
- A repair with two issue types counts under both.
- At low volume some bars read "Too few repairs".

**Neutral**:
- Replaces spec 0038 child 0001 AC-14's card, and moves spec 0042 AC-26's numbers from the AI tab to this page's AI row.
- Labour hours and efficiency stay in the Mechanic workload report (spec 0039 AC-32).

## Follow-up

- [ ] Spec 0041: the AC-5, AC-9 and AC-14 amendments (filters added, Analytics link gone).
- [ ] Build with this spec: the Repair tickets and Repairs per vehicle reports move to the issue link (spec 0041 AC-6 and AC-11, amended 2026-12-08), through `issue-outcome-sql.ts`, so their counts use the same rule as Analytics.
- [ ] Build with this spec: "Repeat repair" reads "Comeback" on screen in web, phone, settings labels, reports and the knowledge base (spec 0044, Wording). Keys, columns and setting keys stay. "Recurring issue" (spec 0029) and "keeps coming back" (the knowledge base's repeat vehicle) stay.
- [ ] `/sync` after the build: the analytics lines in the web and backend `AGENTS.md`, and the chart lines in `docs/context/vrms/design.md` (the three new colours are for series such as Parts, Labour and Outside shops).
