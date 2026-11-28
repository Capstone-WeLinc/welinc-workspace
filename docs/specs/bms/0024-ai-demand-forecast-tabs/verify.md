# Verify: Day-by-Day Forecast, Booking Progress and Forecast Summary · spec 0024

Steps derived from [index.md](index.md). Ticked items were checked on 2026-11-29 on the local stack. Unticked items still need checking.

## Automated

- [x] `npm run test:unit`: 8 new tests in `tests-unit/dailyForecast.logic.test.ts` pass (labels by calendar date, booked/still-expected split, never negative, peak choice, axis spacing, screen-reader text, the progress line's wording and its 100% / nothing-expected limits)
- [x] `npm run test:unit`: 7 new tests in `tests-unit/serviceComparison.logic.test.ts` pass (forecast with "~" and one decimal, signed change and "—", "<1%" share, sort order, input left unchanged, a label for every trend, totals); 35 unit tests in total
- [x] `npm test` (session tests and unit tests) passes. On Windows, run it from a path that starts with an uppercase `C:\`: from a lowercase `c:\` path vitest loads twice and every session test fails with "Cannot read properties of undefined (reading 'config')"

## Web (manual, BMS Admin)

Reports → AI Demand Forecast → Demand Forecast:

- [ ] Below the weekly chart and the Forecast Summary, a new row: "Booking Progress" on the left (one third), "Day-by-Day Forecast" on the right (two thirds), both the same height
- [ ] Next 30 days: one bar per day, axis labels every 3rd day; the subtitle names the forecast window
- [ ] Next 7 days: every day labelled. Next 90 days: weekly labels, bars still readable
- [ ] A day with bookings already on the calendar shows a blue bottom part; its height matches "Already booked" in the tooltip
- [ ] The tooltip shows the weekday and date, Expected, Already booked and Still expected; Expected = Already booked + Still expected
- [ ] The peak day (or every date of the peak weekday) is in the deeper colours and its tooltip says "Peak day"; the "Peak day" legend entry shows only when there is a peak
- [ ] Booking Progress shows the forecast window, "Z% of expected bookings already booked", a bar (blue for Z%, light gold for the rest) and three rows: Already booked (blue dot), Still to come (gold dot, "~N"), Expected in this period
- [ ] Expected matches the Forecasted Bookings card, and Already booked + Still to come = Expected
- [ ] Already booked matches the sum of the blue parts of the daily bars (hover a few days to spot-check)
- [ ] Booking Progress updates when switching Next 7 / 30 / 90 days
- [ ] With nothing expected or no daily forecast, Booking Progress is gone and the Day-by-Day panel takes the full width
- [ ] Phone width: Booking Progress stacks above the Day-by-Day Forecast, with no sideways page scroll
- [ ] With no booking history (e.g. a vehicle or service with no bookings, if the filters allow it) the panel shows the empty message instead of a chart
- [ ] Forecast Summary: no AI Insight box; eight rows in order: Total Forecasted Bookings, Average per Day, Busiest Day ("Mon, Nov 30 · ~1.5"), Previous N Days (Actual), vs. Previous N Days, Usual Daily Average, Most Active Service, Expected Demand Trend
- [ ] "N Days" in the two "Previous" rows follows the period (7, 30 or 90)
- [ ] Busiest Day matches the tallest bar in the Day-by-Day Forecast (hover it)
- [ ] The weekly chart still lines up with the Forecast Summary's height
- [ ] AI Insights tab: the AI reading still loads and shows as before; the PDF/CSV export still includes it
- [ ] KPI cards on Demand Forecast, Service Demand and Resource Planning lift slightly with a bigger shadow on hover, the same as the KPI cards on the Admin Dashboard and the Monthly Report
- [ ] Otherwise the stat cards and the Resource Planning tab look and behave as before
- [ ] Phone width: the panel fits with no sideways page scroll

Reports → AI Demand Forecast → Service Demand:

- [ ] Under the bar chart and the Service Share donut, a "Service Comparison" table with a row per main service, busiest forecast first
- [ ] Column headings name the period ("Next 30 days", "Previous 30 days") and follow the period picker
- [ ] Each service's "Next N days" matches its bar in "Forecasted Demand per Service" and its Share matches the donut (with "Include unmapped" off)
- [ ] Change is green for Growing, red for Declining, plain for Steady; "—" for a service with no recent bookings
- [ ] The total row "All four services" shows the same change as the Service Demand Trend card
- [ ] The note under the table explains Growing / Declining / New; when some bookings have no service type it says how many are not in the table
- [ ] Phone width: the table scrolls sideways inside its panel, not the page
- [ ] The Service Share panel has no "Key Takeaway" note under the donut
- [ ] The donut and its legend sit in the vertical middle of the Service Share panel, with even space above and below (desktop and phone)
- [ ] The cards, bar chart, donut and "Include unmapped" behave as before

Reports → AI Demand Forecast → Resource Planning (part 7):

- [ ] No "Recommendation" / "Recommendations" panel at the bottom; the four cards, the Resource Requirements Trend and the Resource Breakdown look as before
- [ ] With a shortage, the Potential Shortage card still names it
- [ ] No "Fleet & Crew Availability" panel (part 8 was removed); the Capacity Calendar is the last panel on the tab

Capacity Calendar (part 9):

- [x] `npm run test:unit`: 6 new tests in `tests-unit/capacityCalendar.logic.test.ts` pass (the 70% / 100% boundaries, none usable = short, nothing needed = no demand, hover text with the gap or % used, per-resource rows and summaries, unknown availability, date label spacing)
- [ ] Under the trend / Resource Breakdown row, a "Capacity Calendar" with Trucks, Drivers and Helpers rows and one square per day of the period
- [ ] Colours follow the legend: green OK, amber Tight (70–100%), red Short, grey No demand
- [ ] Hovering a square shows the resource, weekday and date, needed and available, and the gap or % used
- [ ] A red day matches the Potential Shortage card's date and amount for that resource
- [ ] Each row's summary ("N short · N tight" / "All OK") matches the squares
- [ ] Next 7 days: every date labelled; Next 30: every 3rd with weekday letters; Next 90: weekly labels and the calendar scrolls sideways inside the panel
- [ ] With availability unreachable, the panel says days can't be rated

Reports → AI Demand Forecast → AI Insights (part 10):

- [ ] Under Key Insights and Recommended Actions, a "Potential Risks" panel
- [ ] Risks are a divided list like Key Insights, sorted High, then Medium, then Low; each row has a red octagon / amber triangle / grey info icon, the risk in bold with its detail, and a High / Medium / Low tag on the right
- [ ] The header counts them ("1 high · 2 medium") and the counts match the rows
- [ ] The risks match the "Potential risks" list in the PDF/CSV export for the same forecast
- [ ] While the AI loads, the panel shows the placeholder; when the AI is unavailable, the rule-based risks show
- [ ] With no risks, it says "No risks were found for this forecast."
- [ ] Key Insights and Recommended Actions look and behave as before

Accuracy check and fixes (part 12), checked on 2026-11-29 against the local stack as the seed admin `bms.admin2`, for Next 7, 30 and 90 days:

- [x] Demand Forecast: Forecasted Bookings = sum of the bars exactly; Average per Day = total ÷ days; Already booked = non-cancelled bookings in the window (booking DB), total and per day; Previous N Days = booking DB; vs. previous % follows both averages; Busiest Day = highest bar; weekly chart Actual = booking DB per week and Forecast = the bars; Booking Progress = the card and the blue parts; Usual Daily Average matches the demand level ratio
- [x] Service Demand: shares add to 100%; each service's Previous = booking DB; total row = sum; Top Service = first row; every trend label follows the 10% / 1-booking rule
- [x] Resource Planning: drivers 12 and helpers 20 = dispatch; usable on the peak = available crew; each card = the most needed on any day; shortage = biggest daily gap; Resource Breakdown % = needed ÷ usable; Capacity Calendar red days = shortage days, one square per day; trend chart = weekly maximum
- [x] AI Insights: status ok, nothing removed as unverified; no YYYY-MM-DD dates, no "new service", no promotion of the top service, no shortage risk when there is no shortage
- [x] 126 of 126 checks pass
- [x] `welinc-backend-bms-analytics-ai`: `npm run build`, `typecheck`, `lint:ci`, `npm test` (24 tests) pass
- [ ] Service Comparison over Next 7 days: a service with no bookings in the previous 7 days shows "○ No recent bookings"
- [ ] `welinc-backend-bms-analytics-ai` CI passes on `BMS/ai-demand-forecast-tabs`

One scroll bar (part 11):

- [ ] AI Insights and Resource Planning tabs: only one vertical scroll bar (the page's), none on the browser window
- [ ] Other pages (e.g. Booking, Approvals, the dashboards) still scroll normally; the top bar stays fixed at the top; the notification and account menus still open in the right place

Compact tables (part 6), on every role's pages:

- [x] Only padding inside table cells changed: a word-level diff of the 20 page files shows only `px-4` → `px-3` and `py-2.5` / `py-3` → `py-2` (222 cells)
- [ ] Admin: Booking, Approvals, Activity Logs, Sales Report, Team Management, Post Service, Scheduling, Reports (Monthly Report table, Service Comparison): one-line rows are about 48px, the header about 40px; columns still line up, text isn't cut off and nothing feels cramped
- [ ] Customer Service: Bookings, Daily Sales, Dashboard, Post Service, My Submissions (including its submission tables)
- [ ] Operations: Dashboard, Job Orders, Scheduling
- [ ] Rows with badges, buttons or two lines grow to fit instead of clipping
- [ ] "No records found" and loading rows are still tall; date pickers and the "requested change" table in My Submissions look as before
- [ ] Menus, buttons and toasts that use `px-4 py-2.5` are unchanged

## Commands

- [x] `npm run typecheck`
- [x] `npm run lint`: 0 errors (30 warnings, all in files this change doesn't touch)
- [x] `npm test`
- [x] `npm run build:prod` with the CI's `VITE_API_BASE_URL` / `VITE_PORTAL_URL`
- [ ] `welinc-web-bms` CI passes on `BMS/ai-demand-forecast-tabs`
