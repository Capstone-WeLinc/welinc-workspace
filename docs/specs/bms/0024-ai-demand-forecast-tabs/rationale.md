# 0024. Day-by-Day Forecast chart on the Demand Forecast tab: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

The Demand Forecast tab of the AI Demand Forecast showed only a small part of what the forecast API returns. Its one chart is weekly, while Operations decides trucks, drivers and helpers day by day. The API already sends a forecast per day (`demand.daily`), together with the bookings already on the calendar for that day, and names the peak day or peak weekday. Before this change the per-day figures reached people only through the PDF/CSV export.

These were the first two of six additions proposed for the tab (the others: busiest weekdays, forecast accuracy, a "how this forecast was made" note, and more Forecast Summary rows). The user chose the day-by-day chart first, then the "already booked" progress line.

After the chart was built, the user asked whether it repeats the Forecast Period picker (Next 7 / 30 / 90 days). It doesn't: the picker chooses how far ahead to forecast, and the chart shows each day inside that period (it follows the picker). The real overlap is with the weekly line chart, mostly for the 7-day period, where the weekly chart has only one or two forecast points. Merging both into one chart with a Weekly / Daily switch was offered as the alternative; the user kept the separate panel.

## Options considered

### How to show "already booked" next to the forecast

- **Two bars side by side per day** (forecast, booked). Pros: simple. Cons: 60 to 180 thin bars for 30 or 90 days, and the reader has to compare two heights to see what is left.
- **Booked bar drawn over the forecast bar.** Pros: one bar per day. Cons: needs a hidden second axis in Recharts, and the overlap is hard to read when booked equals the forecast.
- **One stacked bar: already booked + still expected (chosen).** Pros: one bar per day whose height is the forecast; the booked part and what remains are both visible at once. It works because the API never forecasts a day below its bookings (`forecast = max(prediction, booked)`). Cons: none found; a defensive clamp keeps "still expected" at 0 if that rule ever changed.

### How to mark the peak

- **A reference line or label above the peak bar.** Cons: with a weekday pattern there can be 4 to 13 peak dates, and labels would collide.
- **A deeper colour on the peak bars (chosen).** Works for one date or many, and the legend explains it. The legend entry is hidden when there is no peak, so it never describes something that isn't on the chart.

### Where the logic lives

- **Inside the component.** Cons: can't be unit-tested without a React test setup.
- **A small pure module (chosen)**, like `monthlyReport.logic.ts`: date labels, rows, peaks, axis spacing and the screen-reader text, tested with `node --test`. Dates are read as calendar dates (UTC parts), so a viewer's timezone can't move a bar to the wrong day.

### Where the "already booked" figure goes

- **A fifth stat card.** Cons: the card row is four wide by design, and the figure is only meaningful next to the forecast it is a share of.
- **A row in the Forecast Summary.** Pros: no new element. Cons: a bare number ("14") doesn't say what share of the period it is, or what is still to come.
- **At the top of the Day-by-Day panel.** Pros: right above the bars it sums up, same blue / gold. Cons: it pushes the chart down, and a period-level figure sits inside a per-day panel. This was the first place it went (first as one sentence over a thin bar, then as a strip of three figures, after the user found the sentence easy to miss).
- **In its own panel beside the Day-by-Day chart (chosen).** The user asked whether it really had to be inside the chart's panel, then asked for it on the left with the chart on the right. One column for Booking Progress and two for the chart mirrors the row above (weekly chart two columns, Forecast Summary one), so the tab keeps one rhythm. It still sits next to the bars it sums up and shares their colours. In a narrow column the three figures read better as rows under a big percentage than side by side.

Either way it is a share of the Forecasted Bookings card's figure, so the two always agree. Putting it in the Forecast Summary box was also offered; the user preferred the side-by-side row.

### The AI Insight box in the Forecast Summary

The user asked for it to be removed. Looking at what it said ("Total forecast bookings are 9 with a daily average of 1.3", "Demand is Moderate and up 80.8%", "Peak day is 2026-11-30 with 1.5 bookings", "Needed resources on the peak day are 2 trucks, 2 drivers, and 2 helpers"), it restated figures from the cards and from the Resource Planning tab in sentence form, and it showed raw dates like 2026-11-30. The full AI reading has its own tab, so nothing is lost.

- **Keep loading the AI insight (chosen).** The AI Insights tab and the PDF/CSV export use it, so it still loads once per forecast; only the Demand Forecast tab stops showing it.
- **Load it only when the AI Insights tab is opened.** Would save a call when nobody opens that tab, but the export would then wait for it or go without it. Not worth changing here.

### Which rows to add to the Forecast Summary

This was proposal 6. The figures were already in the API response but not on the tab:

- **Average per Day** and **Busiest Day** turn the period total into something to plan with (how busy a normal day is, and the single busiest day). The "Busiest Day" reads "Mon, Nov 30 · ~1.5" rather than a raw date.
- **Previous … Days (Actual)** gives the "vs. previous" percentage a real number: "+80.8%" alone doesn't say whether that is 5 → 9 or 50 → 90.
- **Usual Daily Average** is what the Expected Demand card (High / Moderate / Low) compares against, so the card can be checked.

Rows were added to the existing box instead of new cards: the card row is four wide by design, and the box had room once the AI Insight was gone.

### KPI card hover

The forecast's `StatCard` wraps the shared `KPICard` but forced it to stay still on hover ("the forecast keeps its cards still"). No other page does that: every other KPI card in BMS lifts on hover. The user asked for the forecast tabs to behave like the rest of the system.

- **Remove the override (chosen).** One line, and the forecast cards now match every other page with no new styles.
- **Make every page still instead.** Would touch about ten pages to match one module; the user asked for the opposite.

### Service Demand: what to add

The user found the Service Demand tab thin too. Six additions were proposed: (1) a service comparison table, (2) previous vs. forecast bars in the existing chart, (3) a "Fastest Growing" card, (4) a note about bookings with no service type, (5) bookings per service per month (needs a backend addition), (6) busiest weekday per service (needs a backend addition). The user chose (1) only.

A caution was given with the proposal and still holds: the per-service forecast is the total forecast split by each service's recent, recency-weighted share of bookings, not a separate model per service. That is sound for a comparison table, but a per-service day-by-day chart would only be the same curve scaled down, so it was not proposed.

### Service Comparison: how to present it

- **A table (chosen).** Five figures per service (forecast, previous, change, trend, share) are easiest to compare in columns; the charts above already give the visual. It uses the shared BMS table styles, like the Monthly Report's table.
- **Cards per service.** Four cards with five figures each are harder to compare across services and take more room.
- **Colour the change by its sign.** Rejected: the API calls a change Growing / Declining only at 10% or more **and** at least one booking, so +8% would be green next to a "Steady" badge. The change takes the trend's colour instead, and the note under the table explains the rule.
- **Full width vs. sized to its contents.** Built full width with the shared table styles, like the Monthly Report's table. A version where the panel hugged a narrower table was tried, then undone at the user's request; the whitespace was tackled system-wide instead (next section).
- **Include the unmapped bookings as a row.** Rejected: the API gives them a forecast but no previous count or trend, so the row would be mostly blank, and the share column is of the four services. A one-line note says how many are left out instead (and only when there are any).

### Compact tables across BMS

The user asked for less whitespace in the Service Comparison table (shorter rows, less vertical padding, less cell spacing, same alignment and typography, not cramped) and for the same compact styling everywhere.

Most of the whitespace did not come from the table itself but from spec bms/0017's global rule: every body row at least 64px tall, every header 44px. A one-line row is about 20px of text, so 64px rows were two-thirds empty. Cell padding (10–12px vertical, 16px horizontal) added to it.

- **Tighten one table only.** Rejected: the user asked for consistency, and spec 0017 had just made every table share one standard.
- **Lower the standard everywhere (chosen):** 48px rows, a 40px header, 8px vertical and 12px horizontal padding. 48px still leaves room for the tallest common cell content (badges, small buttons, avatars, about 32px) plus padding, so rows don't feel cramped; anything taller still grows the row. 12px horizontal keeps columns clearly apart at 14px text.
- **How to apply it:** the heights live in one global rule and the shared table classes, but most pages write their cell padding directly on `<td>` / `<th>`. Those were changed with a script that only touches padding inside table-cell tags (`px-4` → `px-3`, `py-2.5` / `py-3` → `py-2`), checked with a word-level diff to confirm no other class changed. Empty-state rows (`py-8` and up) and non-table elements were left alone.
- **A global CSS override instead of editing pages.** Rejected: page utility classes win over element selectors, so it would need `!important` and would hide the real padding from anyone reading the page.

### Resource Planning: what replaces the Recommendation panel

The user removed the Recommendation panel and asked for a component to add. It had carried three things: shortages (still on the Potential Shortage card), maintenance due in the period, and vehicles expected back from repair. The last two were shown nowhere else.

- **Fleet & Crew Availability (chosen).** Brings the maintenance and return information back as tables instead of sentences, explains the cards ("6 available" — which 2 trucks are out, why, and until when), and gives Operations something to act on (which plate to follow up). No backend change: `unavailableVehicles`, `maintenanceInWindow` and each resource's `rosterTotal` / `unavailableNow` were already in the response.
- **Daily needed-vs-usable chart.** Useful, but a second day-by-day chart after the Demand Forecast tab's.
- **"What one booking needs" note** (e.g. about 1 truck, 1 driver, 2 helpers per booking). Background, rarely acted on.

Details: trucks out on a job count as in service (they're busy, not broken); a return date before the forecast starts is flagged as overdue; maintenance on the trucks' busiest day is tagged, as the old recommendation text did.

After the Capacity Calendar was added, the user asked for the Fleet & Crew Availability panel to be removed. It was deleted with its code and tests; the tab now ends with the Capacity Calendar, and out-of-service trucks and upcoming maintenance are not shown on it.

### Resource Planning: a second addition

Asked for more ideas, four were offered: (1) a capacity calendar (heatmap), (2) a busiest-day snapshot (needed / already assigned / available), (3) a resource summary table, (4) a "how the estimate is made" note. The user chose (1).

- **Why a calendar:** the only figure on the tab that adds *when and where* it's tight. The cards and Resource Breakdown cover one day (the busiest); the trend chart shows weekly maximums, so a short weekday hides behind a busier Saturday.
- **Why these levels:** "Short" is exactly the planner's shortage rule (needed > usable), so the calendar and the Potential Shortage card can't disagree. "Tight" from 70% marks days with little slack; at exactly 100% a day is tight, not short, because everyone needed is there.
- **Why squares, not a chart per resource:** three rows of squares fit 7 to 90 days in one panel and can be scanned at a glance; three line or bar charts would repeat the trend chart's shape.
- **Accessibility:** colours alone don't carry meaning: they differ in lightness as well as hue, every square has hover text, and screen readers get the same information as a list.

### AI Insights: what to add

Before adding anything, the user asked to confirm that Key Insights and Recommended Actions cover all three tabs (they do; see index part 10) and to change nothing if so. Three additions were proposed, all from data the AI already returns: (1) Potential Risks, shown only in the export; (2) the AI summary, which no longer appears on screen since the Demand Forecast tab's AI Insight box was removed (part 3); (3) a "where this came from" note (model, time, statements removed as unverified). The user chose (1).

- **Why risks:** they answer "what could go wrong?", which neither existing panel does, and they were already generated and checked, just not shown.
- **Sorted by severity** so the most serious risk is read first; **colour plus a written tag** (High / Medium / Low) and a different icon shape per severity, so severity doesn't rely on colour alone.
- **Look:** first built as grey cards with a thick left border, two per row; the user didn't like it. It now uses the Key Insights layout (divided rows, round icon, tag on the right), so the tab's panels read as one set, with a count of each severity in the header.

### Double scroll bar

- **Fix the shell (chosen):** make the main scroll area `relative`, so absolutely positioned content is contained by it. One class, fixes every page, including the other 16 places that use screen-reader-only text.
- **Remove the screen-reader text.** Rejected: it is what makes the colour-only parts (Capacity Calendar, severity tags) readable without sight.

### AI summary

The user wanted an AI summary on the AI Insights tab unless it was redundant. The AI is told to write the summary in a fixed order (total and daily average; demand level and change; peak day and weekday; trucks and crew), and to write Key Insights about demand change, the top service, the peak period and operational challenges. Three of the summary's four points are Key Insights' subjects, on the same screen, so it was left out. (The "where this came from" note from the earlier proposal would not repeat anything, if it's wanted later.)

### Accuracy fixes

- **Round the days once, at the source (chosen)**, rather than spreading the rounding so the days add up to the old total (largest remainder). Spreading would give identical weekdays different bars (some Mondays 1.5, some 1.4), which looks like a real difference. Rounding once keeps identical days identical and makes every figure on the screen come from the same numbers; the total can move by about one booking over 90 days, within the forecast's own precision.
- **"No recent bookings" in the web, not a new API value.** The API value `new` is shared with the AI and the export; only the label people read was wrong.
- **Fix the AI's input, not only its instructions.** The AI copied the ISO dates it was given; giving it readable dates is more reliable than asking it to convert them. The new rules target the three mistakes found; the existing check that drops any statement with an unverified number stays.

### Backend

No backend change. Everything the chart needs is in the existing response, so the forecast, the AI insight calls and their cost stay as they are.

## Rationale

The stacked daily bar answers the two planning questions the tab couldn't, "which days will be busy?" and "how much of that is already booked?", in one chart. The progress line above it gives the same answer for the whole period at a glance. Both use data the page already receives, with no new API or AI cost.
