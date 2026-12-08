# 0043. Analytics: decision record

Back to the build spec: [index.md](index.md).

## Context

Scope row 51 began as a restyle of the Analytics charts. The page shows about ten charts and tables over three tabs, mostly all time totals. It has no garage, issue type or page wide date filter, so it can't answer "are we getting faster" or "which garage is late". Its charts also use gold, which the design rules keep for quiet accents.

Since it was built, three specs created better data. Spec 0041 gave Reports the period and due result rules and took over lists and exports. Spec 0044 links an issue to the earlier one it repeats and records when a verifier sent it back. Spec 0042 records which AI suggestions were shown and used. Analytics reads only the last of these.

The limits: one screen on a laptop, one headline figure at a time, costs some roles must not see, and a few thousand tickets a year, so small groups are common.

## Options considered

### Option 1: Restyle the current page

**Pros**: the smallest change.
**Cons**: still no filters or comparison, and it keeps charts that duplicate Reports and the Dashboard.

### Option 2: New routes beside the old ones, then switch and remove (chosen)

**Pros**: the old page works until the new one is live; one shared source keeps every number in step.
**Cons**: one extra backend pull request at the end for the removal.

### Option 3: Replace the routes in one step

**Pros**: one backend pull request.
**Cons**: the live page breaks between the backend and web deploys.

### Option 4: Send closed repairs to the browser and calculate there

**Pros**: filters feel instant, as on the design board.
**Cons**: cost and row rules would depend on browser code, the same problem spec 0041 removed from exports.

## Rationale

The layout was picked from three boards: one long page, tabs by topic, and pick a number. Pick a number fits one screen and gives each figure its explanation beside it. The old charts go because none of them drives a decision that the new numbers, Reports or the Dashboard don't cover.

Reusing the report rules matters more than any chart choice. "See these repairs" is only trustworthy when the list matches the figure, so the repeat and first time rules live in one SQL file that both sides import.

Decided in the design rounds:
- **Repeat repairs use spec 0044's issue link.** It points at the exact earlier repair. Spec 0029's count rule only says a truck had several.
- **Fixed first time counts every closed issue.** This page measures the shop. A guide's page measures the guide, so it keeps leaving out uses where the guide wasn't followed.
- **Chief Mechanics get the page by default.** They run the shop floor. Spend still follows the cost right.
- **On the phone, a list and then a detail screen.** Two panels don't fit, and this is how phone apps handle them.
- **"Too few repairs" under 5, as a setting.** One late repair out of two is not a 50% problem. It matches the guide minimum but stays separate, because the Knowledge base module can be off.

Smaller calls made while writing (pick, then the runner up):
- **Outside shops become a split in two charts.** Runner up: keep the card, which doesn't fit one screen and ignores the filters.
- **A repair counts under each of its issue types, with its full cost.** Costs are stored per ticket. Runner up: split the cost evenly, which would be made up and wouldn't match Reports.
- **Month presets use whole months.** A half finished month always looks like a drop. Runner up: rolling 30 day blocks.
- **This year compares with the same days last year.** Runner up: the days just before January, which compares different seasons.
- **The three chart tokens change for every page, so the dashboard Pipeline moves to status tokens.** Runner up: new token names only for Analytics, which leaves gold in the chart palette.
- **The AI number follows garage and issue type, its Details don't.** Calls are logged without a ticket's garage.
- **No cache.** The closed date is indexed and the volume is small.
