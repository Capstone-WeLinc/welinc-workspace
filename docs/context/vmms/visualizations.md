# VMMS visualization catalog

Checked against the VMMS web source on 2026-12-10. This catalog covers the
graphs and proportional bars currently rendered by Fuel Management, Fuel
Reports, Dashboard, Maintenance Reports, and Analytics.

## How to read the captures

The local protected pages did not render in the headless browser session, so
the images below are **component-level reference captures**, not authenticated
screenshots of a live VMMS session. They follow the chart structures and visual
language in the source code. The dashboard and maintenance status figures and
fuel-spend values are taken from screenshots supplied in this conversation;
other values are illustrative and are labeled in their captures. Use the
actual page and its hover details for operational decisions.

## Fuel Management

### Efficiency over time — line chart

![Reference capture: weighted fuel efficiency by month](assets/visualizations/fuel-efficiency.png)

**Why this chart fits:** a line shows the order and direction of a time series.
It makes changes between adjacent periods visible, while the dashed fleet
average provides a stable comparison reference. Efficiency is computed from
valid full-tank cycles and weighted by liters, so larger fuel cycles contribute
according to the fuel used.

**How to defend it:** “We use a line because the question is how fuel efficiency
changes over time. The average line distinguishes month-to-month movement from
the overall period level. We leave periods without valid cycles blank instead
of inventing a zero, and expose cycle counts so the sample behind each point is
visible.” The vertical axis is intentionally zoomed; read its tick labels and
do not interpret small vertical differences as large fleet-wide changes.

**Source:** [EfficiencyTrendsWithFilters.tsx](../../../welinc-web-vmms/src/pages/FuelManagement/components/EfficiencyTrendsWithFilters.tsx)

### Vehicle efficiency vs fleet — diverging bars

![Reference capture: each vehicle's difference from the fleet average](assets/visualizations/vehicle-efficiency.png)

**Why this chart fits:** vehicles are independent categories. Centering each
bar on the same fleet-average reference makes above-average and below-average
vehicles directly comparable, including the direction and size of the gap.
The numeric km/L and difference remain visible so the chart does not rely on
color alone.

**How to defend it:** “A centered diverging bar answers whether each vehicle is
above or below the same-period fleet benchmark and by how much. A ranked list
alone hides the benchmark; a pie chart is unsuitable because these values are
not parts of a whole.” The current view is descriptive, not adjusted for model,
route, load, or driver. The valid-cycle count is important context when
comparing vehicles.

**Source:** [EfficiencyTrendsWithFilters.tsx](../../../welinc-web-vmms/src/pages/FuelManagement/components/EfficiencyTrendsWithFilters.tsx)

## Fuel Reports

### Monthly fuel spend — horizontal bars

![Reference capture: monthly spend relative to the highest month](assets/visualizations/fuel-spend.png)

**Why this chart fits:** horizontal bars support quick magnitude comparisons
across ordered months, and the common zero baseline makes relative spend
readable. Values are labeled directly; hover details add fill-up count and
liters. Each bar is scaled to the highest month in the selected report period.

**How to defend it:** “We use bars because monthly fuel spend is an amount to
compare across discrete periods. The shared baseline avoids the distortion of
a truncated axis, while the labels preserve the exact peso amount.” A shorter
bar in a partial reporting period (for example, an incomplete current month)
must not be read as a full-month saving without checking the period and
fill-up count.

**Source:** [FuelReports.tsx](../../../welinc-web-vmms/src/pages/FuelReports/FuelReports.tsx)

## Dashboard and Maintenance Reports

### Maintenance status breakdown — count-scaled bars

![Reference capture: dashboard status counts, percent of total, and relative bar lengths](assets/visualizations/dashboard-status.png)

**Why this chart fits:** status is categorical, so one horizontal row per status
keeps labels readable. The count is the primary measure; percent of the total
adds composition context. Bar length is scaled to the largest status count,
not to 100% of all orders. That lets the user compare each status magnitude
without implying that the bars form a stacked whole.

**How to defend it:** “The count answers how much work is in each operational
state. The percentage shows its share of the current population. Scaling every
row to the largest count preserves easy comparison while keeping the count and
share explicit.” Keep the denominator and population in the subtitle. This
dashboard snapshot excludes Cancelled; its date filter applies to period
activity, not this current-status snapshot.

**Source:** [Dashboard.tsx](../../../welinc-web-vmms/src/pages/Dashboard/Dashboard.tsx), [dashboardModel.ts](../../../welinc-web-vmms/src/pages/Dashboard/dashboardModel.ts)

### Work Order Status Summary — donut chart

![Reference capture: work orders by status with count and proportion](assets/visualizations/work-order-donut.png)

**Why this chart fits:** the donut gives a compact overview of how a selected
population is split across mutually exclusive statuses. The center total
provides the denominator; the adjacent legend supplies exact counts, and hover
details give each status share. The ring is a summary, while the legend carries
the precise comparisons.

**How to defend it:** “We use a donut for the high-level composition of the
selected work-order population and retain a labeled count for every segment.
It is not used to compare close values by angle; use the legend counts for
that.” If the status count is the main operational task, the dashboard bar
breakdown is the more precise view.

**Source:** [MaintenanceReports.tsx](../../../welinc-web-vmms/src/pages/MaintenanceReports/MaintenanceReports.tsx)

## Analytics

### Monthly Maintenance Cycles — grouped columns

![Reference capture: scheduled and completed work by month](assets/visualizations/analytics-trend.png)

**Why this chart fits:** grouped columns place scheduled and completed counts
side by side within each month. The shared vertical scale supports direct
comparison between the two series and reveals whether completions are keeping
pace with scheduled work across time.

**How to defend it:** “Grouped columns let us compare two discrete monthly
counts without stacking them and hiding one inside a total. This is suitable
for throughput comparison; it does not prove that a particular month’s
completed orders came from that same month’s scheduled orders.” Hover details
also expose active and overdue counts. Month labels must include year when a
range spans more than one year.

**Source:** [AIAnalytics.tsx](../../../welinc-web-vmms/src/pages/AIAnalytics/AIAnalytics.tsx)

### Current Maintenance Status — 100% proportional stacked bar

![Reference capture: live schedule counts distributed across status categories](assets/visualizations/analytics-status.png)

**Why this chart fits:** one stacked bar communicates the composition of a
single whole. Segment width is each status’s share of live, non-cancelled
schedules; the rows beneath provide status names and exact counts. This
complements the dashboard’s count-scaled bars: use the stacked bar for
proportion, and the dashboard bars for absolute count comparisons.

**How to defend it:** “A proportional bar makes the distribution across all
current statuses visible at a glance. We pair it with counts because very small
segments are hard to compare by area alone.” Do not compare absolute workload
between periods from this chart unless the total population is also shown.

**Source:** [AIAnalytics.tsx](../../../welinc-web-vmms/src/pages/AIAnalytics/AIAnalytics.tsx)

## Status visualization consistency

The Dashboard status bars and Maintenance Reports donut intentionally answer
different questions and can have different totals:

| View | Population and calculation | Cancelled | Best question to answer |
|---|---|---:|---|
| Dashboard breakdown | Current visible schedules/work orders; status counts use the effective status, including current odometer rules. The dashboard date filter does not change this snapshot. | Excluded | “How much work is in each current state?” |
| Maintenance Reports donut | Schedules whose reference date falls in the selected report period; effective status is recalculated from the matching vehicle odometer. | Included | “What status mix appears in this report period?” |

Therefore, the charts should share status names, ordering, and color semantics,
but their totals should only match when the reporting period/population and
cancellation policy are the same. When investigating a difference, first align
those scopes; then compare the status counts. The screenshots shown here came
from separate supplied views and are not a claim that the populations match.

## Pages without a chart

Maintenance Costing currently presents cost by maintenance type and current
garage assignment as tables. Those are exact category-to-value lookups; the
table makes currency and record counts precise. No chart is currently rendered
there, so this catalog does not invent a visualization for it.
