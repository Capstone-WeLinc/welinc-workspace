# AI Demand Forecast tabs (Demand Forecast, Service Demand, Resource Planning, AI Insights) and compact tables across BMS

Status: built locally, not yet pushed. Planned branches: `BMS/ai-demand-forecast-tabs` in `welinc-web-bms` and in `welinc-backend-bms-analytics-ai` (part 12 only), both into `development`; workspace branch: `docs/bms-ai-demand-forecast-tabs` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-web-bms` (parts 1–12) and, for part 12 only, `welinc-backend-bms-analytics-ai` (how daily forecasts are rounded, and the AI's input and instructions): the Demand Forecast, Service Demand, Resource Planning and AI Insights tabs of Reports → AI Demand Forecast, the KPI cards on all its tabs, and (part 6) the row height and cell padding of every table in BMS. Parts 1–11 make no backend, database, API or AI change: they use figures the forecast API (`POST /reports/forecast`, `welinc-backend-bms-analytics-ai`) already returns (`demand.daily`, `totalForecast`, `alreadyBooked`, `dailyAverage`, `peakDay`, `previousPeriod`, `demandLevel`, the peak fields, and per service `previousActual`, `changePct`, `trend`).

Twelve parts, built one after the other: (1) the Day-by-Day Forecast chart, (2) Booking Progress beside it, (3) the Forecast Summary without the AI Insight box and with four more rows, (4) the KPI cards on the forecast tabs hover like the KPI cards on every other BMS page, (5) a Service Comparison table on the Service Demand tab, (6) compact tables across the whole system, (7) the Resource Planning tab's Recommendation panel removed, (8) a Fleet & Crew Availability panel, built and then removed, (9) a Capacity Calendar at the bottom of the Resource Planning tab, (10) a Potential Risks panel on the AI Insights tab, (11) one scroll bar instead of two (an AI summary was considered and left out), (12) an accuracy check of all four tabs and three fixes from it. Parts 1–3 are on the Demand Forecast tab.

## 1. Day-by-Day Forecast chart

**Problem:** the Demand Forecast tab shows four stat cards, a **weekly** actual vs. forecast line chart and a short summary. Operations plans trucks and teams by **day**, but the per-day forecast only appeared in the PDF/CSV export table. The tab couldn't answer "which days next month will be busy?" or "how much of each day is already booked?".

**What it does:** a new panel, **Day-by-Day Forecast**, under the weekly chart and the Forecast Summary, taking the right two-thirds of the row (Booking Progress, part 2, is on its left).

- **One bar per day** of the selected forecast period (Next 7, 30 or 90 days). The bar's height is that day's expected bookings.
- Each bar is **split in two**:
  - **Already booked** (blue, the same blue as "Actual" in the weekly chart): bookings already on the calendar for that day.
  - **Still expected** (light gold, the "Forecast" colour): the rest of the forecast for that day.
  The forecast API never predicts a day below what is already booked, so the two parts always add up to the day's forecast. If they ever didn't, the "still expected" part is shown as 0, never negative.
- **Peak day** is highlighted: its "still expected" part is a deeper gold (and its booked part a deeper blue). When every week looks alike the API names the busiest weekday, and all of those dates are highlighted (for example every Saturday). A peak of zero bookings highlights nothing. The "Peak day" legend entry only shows when there is a peak.
- **Hovering a bar** shows the date with its weekday ("Sat, Dec 6"), Expected, Already booked and Still expected, and "· Peak day" when it is one. Expected figures keep one decimal (a forecast of 2.4 bookings is an average, not a promise).
- **Axis labels** thin out as the period grows: every day for 7 days, every 3rd day for 30 days, weekly for 90 days.
- **Empty state:** when there is no booking history to forecast from, the panel says so instead of showing an empty chart.
- **Accessibility:** the chart has a text summary for screen readers: the date range, the total expected, how many are already booked, and the peak days.

The subtitle names the forecast window, e.g. "Expected bookings for each day, Nov 30 – Dec 29. The blue part is already booked."

## 2. "Already booked" progress

**Problem:** the tab said how many bookings to expect in the period, but not how many of them are already on the calendar, so there was no sense of how much demand is still to come. The figure (`demand.alreadyBooked`) appeared only in the export.

**What it does:** a **Booking Progress** panel, on the **left** of the Day-by-Day Forecast (one column for Booking Progress, two for the chart, mirroring the row above, where the weekly chart is on the left and the summary on the right). On narrow screens the two stack, Booking Progress first.

The panel, titled "Booking Progress" with the forecast window under it:

- **A big percentage**: "30% of expected bookings already booked".
- **One bar**: blue for the booked share, light gold for the rest (the Day-by-Day chart's colours).
- **Three rows**:

| Row | Example |
|---|---|
| ● Already booked (blue dot) | 14 |
| ● Still to come (gold dot) | ~32 |
| Expected in this period | **46** |

- "Expected" is the period's total forecast (the same figure as the Forecasted Bookings card); "Already booked" counts the bookings on the calendar in the period; "Still to come" is the difference, shown with "~" because it comes from a forecast.
- When everything expected is already booked, "Still to come" reads "0 · all booked".
- The bar never passes 100% and "still to come" never goes below 0, even if the figures ever disagreed (the API never forecasts below what is booked).
- When no bookings are expected (a forecast of 0) or there is no daily forecast, the panel is left out and the Day-by-Day Forecast takes the full width.
- Screen readers get a labelled section with the figures, and a progress bar whose text is the full sentence, e.g. "14 of 46 expected bookings already booked (30%) · about 32 still to come".

How it got here: the first version was one sentence over a thin bar inside the Day-by-Day panel; the user kept the idea but asked for a better look (a strip of three figures, still inside the panel), then asked for it beside the chart instead of inside it, which became this panel.

## 3. Forecast Summary: no AI Insight box, four more rows

**Problem:** the Forecast Summary box (right of the weekly chart) ended with an "AI Insight" box. It mostly repeated figures already on the screen (the total, the change from the previous period, the peak day) and the resources on the peak day, which the Resource Planning tab covers. The summary itself had only four rows, and some useful figures from the forecast were shown nowhere on the tab.

**What it does:**

- The **AI Insight box is removed** from the Demand Forecast tab. The AI's reading is still on the **AI Insights** tab and in the PDF/CSV export, so it is still loaded once per forecast (no change to AI calls or cost).
- The Forecast Summary now has **eight rows**, in this order (the four new ones in bold):

| Row | Example | From |
|---|---|---|
| Total Forecasted Bookings | 9 | `totalForecast` |
| **Average per Day** | 1.3 | `dailyAverage` |
| **Busiest Day** | Mon, Nov 30 · ~1.5 | `peakDay` (N/A when the peak is 0) |
| **Previous 7 Days (Actual)** | 5 | `previousPeriod.actual` |
| vs. Previous 7 Days | +80.8% | `previousPeriod.changePct` |
| **Usual Daily Average** | 0.7 | `demandLevel.historicalDailyAverage` (N/A when demand can't be classified) |
| Most Active Service | Lipat Bahay | `services.mostDemanded` |
| Expected Demand Trend | Increasing | from the change |

- "7 Days" follows the chosen forecast period (7, 30 or 90).
- "Previous … Days (Actual)" sits just above the percentage it is compared with, so the change has a real number behind it. "Usual Daily Average" is the history that "Expected Demand: High / Moderate / Low" is measured against, so the card can be read against it.

## 4. KPI cards hover like the rest of BMS

**Problem:** every BMS page with KPI cards (Admin, Operations and Customer Service dashboards, Job Orders, Post Service, Scheduling, My Submissions, the Daily, Operational and Monthly reports) uses the shared `KPICard`, which lifts slightly and gets a bigger shadow on hover. The AI Demand Forecast's cards use the same component but switched that off, so they felt different from the rest of the system.

**What it does:** the forecast's KPI cards keep the shared behaviour: lift and bigger shadow on hover, exactly like the other pages. This applies to all of them through one component (`StatCard` in `forecast/shared.tsx`):

- Demand Forecast: Forecasted Bookings, Expected Demand, Peak Demand Period, Forecast Reliability
- Service Demand: Top Service, Least Demanded, Service Demand Trend
- Resource Planning: Trucks, Drivers, Helpers, Potential Shortage

The AI Insights tab has no KPI cards (it has the Key Insights and Recommended Actions panels), so nothing changes there. The cards are still not clickable, as on the other pages.

## 5. Service Comparison table (Service Demand tab)

**Problem:** the Service Demand tab showed how many bookings each service is expected to get (a bar chart and a share donut), but not whether each service is **growing or shrinking**. The forecast API already returns, for every service, its bookings in the previous period, the % change and a trend, and none of it was on screen. The only change shown was one "Service Demand Trend" card for all services together.

**What it does:** a full-width **Service Comparison** panel under the two charts, with one row per main service (Lipat Bahay, Office Pull Out, Corporate Delivery, Unit to Unit Transfer):

| Column | Example | Notes |
|---|---|---|
| Service | ● Lipat Bahay | colour dot as in the charts |
| Next 30 days | ~18 | expected bookings, one decimal and a "~" (a forecast is an average) |
| Previous 30 days | 12 | actual bookings; the day counts follow the chosen period |
| Change | +50% | green when Growing, red when Declining; "—" when there were none before |
| Trend | ▲ Growing | the API's trend: ▲ Growing, ▼ Declining, ● Steady, ✦ New, – No demand |
| Share | 42% | share of the four services' forecast; "<1%" for a sliver |

- Rows are sorted by the forecast, busiest first, so the order matches the bar chart.
- A **total row**, "All four services", gives the combined forecast, previous period, change (the same figure as the Service Demand Trend card) and 100%.
- A note under the table explains the trend rule: Growing or Declining needs a change of at least 10% **and** at least one booking (so +8% reads Steady, and the colour follows the trend, not the sign); New means no bookings in the previous period. When some expected bookings have no recognised service type, the note says how many are not in the table.
- The panel only shows when there is service history (the tab's existing empty message covers the rest).
- It uses the shared BMS table styles (dark header, row lines, row hover, and the compact row height of part 6) and scrolls sideways inside the panel on a phone instead of the page.

A version sized to its contents (the panel hugging a narrower table) was tried and undone at the user's request; the table's whitespace was dealt with system-wide instead (part 6).

**Key Takeaway removed:** the "Key Takeaway" note under the Service Share donut ("Corporate Delivery is expected to remain the most in-demand service in the forecast period.") is gone at the user's request. It only repeated the Top Service card, and the Service Comparison now shows each service's standing in full.

**Service Share centred:** the Service Share panel is as tall as the bar chart beside it, but its donut and legend sat at the top, leaving a large gap below. They now sit in the vertical middle of the panel (on a phone too, where the donut stacks above the legend).

## 6. Compact tables across BMS

**Problem:** tables across BMS had a lot of empty vertical space. Spec bms/0017 set one standard for every table: rows at least **64px** tall, a **44px** header, and cells with 10–12px vertical and 16px horizontal padding. A one-line row (most rows) was mostly whitespace.

**What it does:** the same single standard, tighter, applied to every table in the system:

| | Before (spec 0017) | Now |
|---|---|---|
| Body row, minimum height | 64px | **48px** |
| Header row height | 44px | **40px** |
| Cell padding, vertical | 10–12px (`py-2.5` / `py-3`) | **8px** (`py-2`) |
| Cell padding, horizontal | 16px (`px-4`) | **12px** (`px-3`) |

- **Unchanged:** fonts and sizes, column alignment (left / right / centred), colours, borders, row hover, and the dark header. A row with more content (two lines, badges, buttons) still grows to fit, because the height is a minimum.
- **Not changed on purpose:** empty-state and loading rows ("No records found", spinners) keep their tall padding; date-picker calendars and the small "requested change" table in a modal keep their own sizing; non-table elements that happen to use `px-4 py-2.5` (menus, buttons, toasts) are not touched.
- **Where it applies:** the global row heights in `src/index.css` (every table); the shared table classes in `StandardTable` (Reports, the Monthly Report, the forecast tables, and any `DataTable`, including its "compact" density); `.approval-data-table` (My Submissions); and the cell padding written directly on each page's table cells: Booking, Approvals, Activity Logs, Admin Sales Report, Team Management, Post Service, Scheduling, CS Bookings, CS Daily Sales, CS Dashboard, CS Post Service, My Submissions, Operations Dashboard, Job Orders, Operations Scheduling and the database grid (222 cells in 20 files; only their `px-4` and `py-2.5` / `py-3` changed).

This replaces spec 0017's row height and padding values; spec 0017's other decisions (one standard for every table, centred cells, minimum rather than fixed height) stand.

## 7. Resource Planning: Recommendation panel removed

**What it does:** the "Recommendation(s)" panel at the bottom of the Resource Planning tab is gone, at the user's request. It showed the planner's notes as cards: "Urgent" shortages, "Maintenance" (a truck with maintenance in the forecast period), "Follow up" (a vehicle expected back from repair), "All clear" when nothing needed action, or one rule-based suggestion when the planner had nothing to say.

- Shortages are still shown on the **Potential Shortage** card.
- The maintenance and return-from-repair notes, which only that panel showed, are no longer on the tab (a replacement was built in part 8 and then removed at the user's request).
- The four cards, the Resource Requirements Trend and the Resource Breakdown are unchanged.

## 8. Resource Planning: Fleet & Crew Availability (built, then removed)

A **Fleet & Crew Availability** panel was built to replace the Recommendation panel: today's trucks in service and drivers / helpers available, a table of trucks out of service (status, reason, return date, overdue returns in red), and a table of maintenance due in the forecast period (with a "Busiest day" tag). After the Capacity Calendar (part 9) was added, the user asked for it to be removed, and it is not in the final change. Its code and tests were deleted with it.

So the Resource Planning tab no longer shows which trucks are out of service, their return dates or upcoming maintenance. That information is still in the API response (`unavailableVehicles`, `maintenanceInWindow`, `recommendations`) and in VMMMS.

## 9. Resource Planning: Capacity Calendar

**Problem:** the tab showed resource needs per week (the trend chart) and for the single busiest day (the cards and Resource Breakdown), but not which *other* days are tight or short, or for which resource. A short Tuesday was invisible if Saturday was busier.

**What it does:** a full-width **Capacity Calendar** panel at the bottom of the Resource Planning tab, under the trend / Resource Breakdown row:

- **Three rows** (Trucks, Drivers, Helpers) and **one square per day** of the forecast period. Each square is coloured by how much of what's usable that day is needed:

| Colour | Level | Rule |
|---|---|---|
| light green | OK | under 70% of what's usable |
| amber | Tight | 70% to 100% |
| red | Short | more needed than usable (also when nothing is usable) |
| grey | No demand | nothing needed |

  The colours also go light → dark as a day fills up, so they can be told apart without colour.
- **Hovering a square** shows e.g. "Trucks, Sat, Dec 5: 5 needed, 4 available (short by 1 truck)" or "Drivers, Sat, Dec 5: 2 needed, 8 available (25% used)".
- **Each row's label** has a summary: "2 short · 3 tight" (red when there is a short day, amber for tight only) or "All OK".
- **Dates** run along the top: every day labelled for 7 days, every 3rd for 30, weekly for 90; one-letter weekdays under them for periods up to a month.
- **Size:** squares are at least 12px wide; for 90 days the calendar scrolls sideways inside the panel instead of shrinking.
- **Screen readers** skip the coloured squares and get the same in words: each resource's summary and the short / tight days with their figures.
- When availability isn't known (VMMMS or dispatch unreachable), the panel says days can't be rated instead of colouring them.

Figures: `resources.daily[].required` and `usable` per resource, the same numbers the Potential Shortage card and the trend chart use, so a red day here always matches a shortage there.

## 10. AI Insights: Potential Risks

**Check first (no change):** the user asked whether Key Insights and Recommended Actions cover all three other tabs. They do. The AI receives verified figures from Demand Forecast (totals, change, peak day and weekday), Service Demand (forecast, share and trend per service) and Resource Planning (needed vs. usable trucks, drivers and helpers, shortages, vehicles out of service), and its instructions ask for insights on demand change, the top service, the peak period and operational challenges, and actions on trucks, crew availability, declining services and the peak. The rule-based fallback covers the same. So those two panels were left as they are.

**Problem:** the AI also writes up to four **risks**, each with a severity, but the AI Insights tab never showed them; they reached people only through the PDF/CSV export.

**What it does:** a full-width **Potential Risks** panel under Key Insights and Recommended Actions:

- Laid out **like Key Insights** beside it: a divided list, one row per risk, **High first, then Medium, then Low**. Each row has a round icon on the left whose shape and colour show the severity (High: red octagon, Medium: amber triangle, Low: grey info), the risk in bold (e.g. "Helper shortage") with its detail under it ("Up to 6 needed on Dec 5 with 4 available"), and a tag on the right ("High", "Medium", "Low").
- The panel header counts them, e.g. "1 high · 2 medium", in the severity colours.
- How it got here: first built as grey cards with a thick coloured left border, two per row; the user didn't like that look, so it now matches Key Insights.
- It uses the same source as the other two panels: the AI's risks when the AI answered, otherwise the rule-based ones. Like them, every figure has been checked against the forecast (statements with unverified numbers are dropped by the backend).
- While the AI is loading it shows the same placeholder as the other panels; with no risks it says "No risks were found for this forecast."
- No backend change and no extra AI call: the risks were already in the same response.

## 11. One scroll bar (and no AI summary)

**Problem:** the AI Insights tab (and, the same way, the Resource Planning tab) showed **two** vertical scroll bars: the page's and the browser window's. The app's main area is its own scroll box inside a full-height frame. Text meant only for screen readers (`sr-only`, used by Potential Risks and the Capacity Calendar, and in about 16 other places) is positioned absolutely; because the scroll box wasn't a positioned element, that text escaped it, sat far down the page and made the window itself scroll.

**What it does:** the main scroll box in the app shell (`Sidebar.tsx`) is now `relative`, so anything positioned inside a page stays inside it. One scroll bar on every page; nothing moves (the top bar is `sticky` and pop-up menus open in their own layer, so neither is affected).

**AI summary: not added.** The user asked for an AI summary on the AI Insights tab only if it wouldn't repeat anything. It would: the AI writes the summary, by its instructions, as total and daily average, demand change, peak day and weekday, and trucks and crew, and three of those four are the subjects of Key Insights (demand change, peak period, operational challenges) on the same tab. So the summary was left out.

## 12. Accuracy check and three fixes

**The check:** every figure on the four tabs was compared, for Next 7, 30 and 90 days, with the booking and dispatch databases directly, and the screen's own display rules were run on the API data to confirm the panels agree with each other. Before the fixes: 123 checks, 3 apparent failures; 1 was a too-coarse check, 2 were the rounding issue below. After the fixes: **126 of 126 pass** (the extra three confirm the rounding fix). The AI's figures matched the forecast, with nothing removed as unverified.

Three things were wrong or misleading, and are fixed:

1. **90-day total didn't match the bars** (`welinc-backend-bms-analytics-ai`). Each weekday has one forecast rate, and the daily figures were rounded to 0.1 only at the end, so the same weekday rounded the same way every week: the Forecasted Bookings card said 116 while the 90 daily bars added up to 117. Each day is now rounded to 0.1 **once, where the daily forecast is built**, and the total, average, weekly and monthly figures, the peak and the services split are all built from those values. The card, the bars, the weekly chart and Booking Progress now always add up, and identical weekdays keep identical bars. Side effect: "vs. previous" moves by about a point (7 days: 80.8% → 82.0%; 30 days: 8.0% → 8.6%), because it now uses the shown daily values; 90 days now reads 117.
2. **"New" was misleading** (`welinc-web-bms`). A service with no bookings in the previous period was labelled "✦ New", which reads as a newly added service; over 7 days, Lipat Bahay and Office Pull Out showed it. The Service Comparison now says **"○ No recent bookings"**, and the note under the table explains it. The API value (`new`) is unchanged.
3. **AI wording** (`welinc-backend-bms-analytics-ai`). The AI wrote "2026-11-30", suggested "Promote Corporate Delivery" (already the top service) and titled a risk "Driver shortage" while saying drivers were sufficient. Its input now gives dates the way they should be written ("Mon, Nov 30", and "Nov 30, 2025" where the year matters) instead of ISO dates, and its instructions add four rules: write dates as given, never as numbers; trend "new" means "no recent bookings", not a new service; only suggest promoting or monitoring a service that is down or has no recent bookings, never the top one; every risk must be supported by the data and titled for what it is. A fresh AI answer afterwards had readable dates, no "new service", no promotion of the top service and no unsupported shortage.

## Not changed

- The stat cards' content and the weekly chart are unchanged.
- Apart from the KPI card hover (part 4) and the Service Comparison table (part 5), the Service Demand, Resource Planning and AI Insights tabs are unchanged; the Service Demand tab's cards, bar chart and donut are as before (only the Key Takeaway note under the donut is gone).
- The PDF/CSV export already has a per-day table (forecast and already booked), so it is unchanged.

## Code

- `src/components/reports/forecast/dailyForecast.logic.ts` (new): the display rules (rows, peak days, axis spacing, screen-reader text, and the booked progress line). No imports and no React, so it is unit-tested with `node --test`, like the Monthly Report's logic.
- `src/components/reports/forecast/DemandForecastTab.tsx`: the new row (`DailySection`) with `BookingProgressPanel` and `DailyForecastPanel`, and the chart's tooltip; the Forecast Summary's new rows; the AI Insight box and its two text helpers removed, and the tab no longer takes the `ai` / `aiLoading` props.
- `src/components/reports/forecast/shared.tsx`: `StatCard` no longer overrides the shared card's hover.
- `src/components/reports/forecast/serviceComparison.logic.ts` (new): the Service Comparison's display rules (sorting, trend labels, change, share and forecast text, totals). Tested in `tests-unit/serviceComparison.logic.test.ts` (new, 7 tests), added to `npm run test:unit`.
- `src/components/reports/forecast/ServiceDemandTab.tsx`: the new `ServiceComparisonPanel`; the Key Takeaway note removed; the Service Share donut and legend centred vertically.
- `src/components/reports/forecast/ResourcePlanningTab.tsx`: the Recommendation panel, its styles and its fallback removed (part 7); the new `CapacityCalendarPanel` (part 9). (The part 8 `FleetAvailabilityPanel`, its logic file and tests were deleted.)
- `src/components/reports/forecast/capacityCalendar.logic.ts` (new): the Capacity Calendar's rules (the OK / Tight / Short / No demand levels, hover text, per-resource rows and summaries, date labels). Tested in `tests-unit/capacityCalendar.logic.test.ts` (new, 6 tests), added to `npm run test:unit`.
- `src/components/reports/forecast/AiInsightsTab.tsx`: the new Potential Risks panel (part 10).
- `src/components/Sidebar.tsx`: the main scroll area is `relative` (part 11).
- `src/components/reports/forecast/serviceComparison.logic.ts` and `ServiceDemandTab.tsx`: "No recent bookings" instead of "New" (part 12).
- `welinc-backend-bms-analytics-ai`, `src/reports/forecasting/demand-forecast.service.ts`: each day rounded to 0.1 where the daily forecast is built (part 12).
- `welinc-backend-bms-analytics-ai`, `src/reports/forecasting/insights.ts`: readable dates in the AI's input and four new rules in its instructions (part 12).
- `src/components/reports/DemandForecastDashboard.tsx`: no longer passes the AI insight to the Demand Forecast tab (it still loads it for the AI Insights tab and the export).
- `tests-unit/dailyForecast.logic.test.ts` (new), added to `npm run test:unit` in `package.json`.
- Part 6: `src/index.css` (row and header heights, `.approval-data-table` padding), `src/components/ui/StandardTable.tsx` (shared header and cell classes), and the `<td>` / `<th>` padding on the 20 files listed in part 6.

## Testing

- Unit tests: `npm run test:unit` (21 new tests for the display rules: 8 for the Demand Forecast tab, 7 for the Service Comparison, 6 for the Capacity Calendar).
- Manual: open Reports → AI Demand Forecast → Demand Forecast as a BMS Admin and switch between Next 7, 30 and 90 days; for part 6, look over the tables on each role's pages. See [verify.md](verify.md).

## Deploy notes

No migration and no environment variable. Ships with the next `welinc-web-bms` deploy and, for part 12, the next `welinc-backend-bms-analytics-ai` deploy. Either can go out first: the web works with both.
