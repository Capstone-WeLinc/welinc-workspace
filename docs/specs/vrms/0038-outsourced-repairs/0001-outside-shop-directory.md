# 0038-0001. Outside shop directory

## Summary

VMMS owns the list of outside shops (names, active or not, and later contact details). VRMS shows that list read only, next to numbers only VRMS has: how many jobs each shop got, how many are there now, how fast it returns trucks against its promise, what it costs, and how often its paperwork was sent back. A dashboard card shows trucks at outside shops, and Analytics compares in house and outsourced work. Scope row 36.

## Requirements

- **AC-9**: A Settings section **Outside shops** (`/settings/outside-shops`) opens for holders of `ticket.outsource` together with `ticket.view_all` (shop jobs are reached through tickets; 0038 AC-3), and the Settings key list gains it. It lists VMMS's active shops from `GET /vrms/config/outside-shops`, plus any shop that has VRMS jobs but is no longer in VMMS's list, under "No longer listed in VMMS" with its snapshot name. It says "Shops are added and changed in VMMS." There is no add, edit or delete in VRMS.
- **AC-10**: Each shop shows, for a chosen period (This month, Last 3 months as the default, This year, All time), counting jobs whose `sent_at` falls in it: **Jobs sent**; **Average days at shop** (`returned_at` minus `sent_at`, closed jobs) beside **Average promised** (`expected_at` minus `sent_at`, same jobs); **On time** (share of closed jobs with `returned_at` on or before `expected_at`); **Spend** (sum of `final_cost` of closed jobs, shown per 0038 AC-3); **Sent back** (sum of `returned_count`). **At the shop now** (open jobs) ignores the period. A number with no closed jobs shows "No returns yet".
- **AC-11**: When route 8 gives `contactPerson`, `phone` or `address`, the shop shows them; otherwise "Contact details not in VMMS yet".
- **AC-12**: Opening a shop lists its jobs newest first, 20 a page: job order number (opens the ticket), truck plate, state, sent, expected, returned, and final cost (per 0038 AC-3).
- **AC-13**: The dashboard shows an **At outside shops** card to holders of `ticket.outsource` and `ticket.view_all`: the number of tickets in `OUTSOURCED` or `PENDING_APPROVAL`, and how many of them are past their due date (the shop's expected return). It links to the repair list filtered to those statuses. It is worked out from the tickets the dashboard already loads, so it is live through spec 0037.
- **AC-14**: Analytics gains an **In house vs outsourced** section (`analytics.view`) for this month and last month: tickets closed in house against tickets closed with a closed shop job, and, with `ticket.costs.view`, in house spend (`parts_cost + labor_cost`) against outsourced spend (`outsourced_cost`).

Also in this child: `STUB_SHOPS` and its 404 fallback in `outside-shops.service.ts` are removed (done: route 8 answers on staging). A 404 now counts as VMMS being unavailable: the kept list answers for 24 hours, then 503, and the directory shows only shops with VRMS jobs.

## Feature design

**API surface**:

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/vrms/config/outside-shops` (existing) | GET | none | `{ shops: { id, name, contactPerson?, phone?, address? }[], stale }` (optional fields passed through when VMMS sends them) | existing | 503 `VMMS_UNAVAILABLE` |
| `/vrms/outside-shops` | GET | `period`: `month`, `quarter`, `year`, `all` (default `quarter`) | `{ shops: [{ vmmsProviderId, name, listed: boolean, contact, jobsSent, atShopNow, avgDaysAtShop, avgDaysPromised, onTimeShare, spend \| null, sentBack }], stale }` | `ticket.outsource` and `ticket.view_all` | 400 bad period |
| `/vrms/outside-shops/:vmmsProviderId/jobs` | GET | `cursor`, `limit` (1 to 50, default 20) | `{ data: [{ jobId, jobOrderNumber, ticketId, plate, state, sentAt, expectedAt, returnedAt, finalCost \| null }], nextCursor }` | same | 400 |
| `/vrms/analytics/outsourcing` | GET | `from`, `to` (ISO dates, default this month) | `{ inHouse: { tickets, spend \| null }, outsourced: { tickets, spend \| null } }` | `analytics.view` | 400 |

"This month" and the other periods use Asia/Manila calendar boundaries, like the rest of Analytics.

**Value sourcing**:

| Value | Source |
|---|---|
| Shop names, listed flag, contact | route 8 through `OutsideShopsService`; unlisted shops from `outsourced_jobs.shop_name` |
| Every per shop number | `outsourced_jobs` grouped by `vmms_provider_id`, as AC-10 defines |
| Spend visibility | `ticket.outsource.costs` (0038 AC-3) or `ticket.costs.view`; hidden otherwise |
| Dashboard card | the dashboard's loaded tickets, `repairStatus` and `dueAt` |
| Analytics split | closed tickets in the range; "outsourced" when the ticket has a `CLOSED` job |

**Web pieces**: `features/settings/components/OutsideShopsSection.tsx` (list, period switch with `SegmentedControl`, shop detail as a `ResponsiveDialog`), `features/dashboard/components/AtOutsideShopsCard.tsx`, `features/analytics/components/OutsourcingSection.tsx`. Each is self contained for the redesign.

**Critical test scenarios**:
- A shop with two closed jobs (3 and 5 days, promised 4 and 4) shows 4.0 days against 4.0 promised and 50% on time. Verifies **AC-10**.
- A shop deactivated in VMMS with old jobs appears under "No longer listed in VMMS". Verifies **AC-9**.
- A Chief sees spend on this page (default `ticket.outsource.costs`, 0038 AC-3), and doesn't once that key is off; a custom role with `ticket.view_all` but no `ticket.outsource` can't open the section. Verifies **AC-9**, **AC-10**.
- VMMS down with a kept list: the page shows the kept list with the stale note. Verifies **AC-9**.

## Rationale (short)

VMMS owns shop facts (the 2026-11-20 decision), so VRMS adds only what it uniquely knows: how each shop performs on VRMS's jobs. A second copy of contact details in VRMS would drift from VMMS's; asking VMMS for three optional fields keeps one owner. Fleet tools (Fleetio's vendor pages) put spend and history beside each vendor for the same reason: choosing a shop is a performance call.
