# 0047. Dashboard by garage: one endpoint, sections by permission

**Date**: 2026-12-10
**Status**: Accepted
**Supersedes**: [0002](../0002-dashboard-attention-first/index.md) and [0022](../0022-chief-mechanic-mechanics-view/index.md)

## Summary

The dashboard becomes the three locked boards (Admin garages, Chief garage pulse, Mechanic my work), served by one backend call that builds only the sections your permissions allow, for the garage picked in the top bar. Everything a manager must act on sits in one "Need you" list, oldest first. The page refreshes when the live ticket stream says something changed, and each card fails on its own if its part breaks.

## Requirements

**User stories**:
- As an Admin, I want each garage's load on one scale and every stuck item in one list, so that I see where to step in.
- As a Chief Mechanic, I want my garage's trucks by where they stand, my team, and what waits on me, so that I run the floor from one screen.
- As a Mechanic, I want the truck I'm on with its clock, my other trucks and the guides for them, so that I start work in one click.

**Acceptance criteria**

*Endpoint and refresh*
- **AC-1**: `GET /vrms/dashboard?garageId=` answers `{ generatedAt, garage: { id, name } | null, sections }`. `garageId` absent = the person's default (one handled garage, or all with `garages.all`, else all their handled garages). Only sections the caller's keys allow are present (AC-3). Guard: any VRMS user.
- **AC-2**: `garageId` naming a garage the caller doesn't handle answers 403 `OTHER_GARAGE` (spec 0046). The web then clears the saved pick, falls back to the default, and refetches once.
- **AC-3**: Sections by key, never by role code: `pulse` and `chart` need `ticket.view_all`; `team` needs `mechanics.view`; `needYou` is present when at least one of its kinds (AC-12) is allowed; `myWork` needs an active, assignable Mechanic row (in the roster) and no `ticket.view_all`.
- **AC-4**: Sections build in parallel, each with a 5 s limit. A failed or timed out section answers `{ error: true }` in its place; the card shows "Couldn't load this." with Try again (refetches the whole call). The whole call fails only on auth or AC-2.
- **AC-5**: The web refetches the whole call on a `ticket` event of the live stream (spec 0037, `useLiveRefresh`), debounced 2 s, and every 60 s while the tab is visible. Its own 3 s fallback poll while the stream is down stays as today.
- **AC-6**: A person with no section at all sees one card "Nothing here for your role." with buttons to the pages their keys open (Repairs, Guides, Reports, Analytics), no error.
- **AC-7**: A Chief with no handled garage sees the spec 0046 AC-6 no garage message instead of the sections.

*Shared rules*
- **AC-8**: Late = status open, not `PENDING_APPROVAL`, `dueAt` before now; also late: an outsourced ticket whose active `OutsourcedJob` (`AT_SHOP`) is past `expectedAt`. One helper (`isLate` in the backend) used by every section, and by the Repairs list `overdue=1` filter so the "N late" link and the list agree.
- **AC-9**: Ages: under 5 min "Just now", under 1 h "35 min", under 48 h "45 h", then "2 days" in red.
- **AC-10**: Days and weeks are Manila days; a week starts Monday 00:00 Manila.
- **AC-11**: A mechanic is free when they hold no ticket in `ASSIGNED`, `IN_PROGRESS` or `ON_HOLD` (the assign picker's rule).

*Need you (Admin and Chief)*
- **AC-12**: One row per truck (ticket), each from one reason, kinds and keys: Late (`ticket.view_all`; shown only for the shop case, "Late, no word from the shop"); BMS request not answered (`integration.respond`, `ExpediteRequest` `WAITING`: "BMS needs it by Thu"); VMMS report not answered (`integration.respond`, `Referral` `WAITING`, garage = the truck's home garage: "VMMS inspection found a brake problem" or "VMMS found a fuel problem", from `source` and the first finding's system in lower case, "and N more"); shop quote to approve (`ticket.outsource.approve`, `OutsourcedJob` `AWAITING_APPROVAL`: "Shop quote ₱12,750.00 to approve" from `finalCost`); waiting for your approval (approvers, `PENDING_APPROVAL`); costs to add (`ticket.verify`, `FOR_VERIFICATION`, no costs by the ticket page's `hasCosts` rule, only while `tickets.require_costs_to_close` is on); ready to sign off (`ticket.verify`: "Pedro finished, ready to sign off"; for a `garages.all` holder only once waiting `dashboard.signoff_wait_hours` or more, "waiting for sign off"); wants to hand it off (`ticket.assign`, `TransferRequest` `PENDING`); no mechanic (`ticket.assign`, `OPEN` with no assignment: "No mechanic, came in 2 h ago", or "Moved here from Pulilan, no mechanic").
- **AC-13**: When a truck has several reasons, the row shows the most serious in this order: late, BMS, VMMS, shop quote, approval, costs, sign off, hand off, no mechanic. The age is how long that reason has waited (its request's `receivedAt`/`createdAt`, the job's AWAITING_APPROVAL time, the ticket's `statusChangedAt`, or `createdAt` for no mechanic). Rows sort oldest first. The card shows "N need you" and scrolls inside itself. A row opens its ticket (or the request's page for a VMMS report with no ticket).
- **AC-14**: Empty: "Nothing needs you right now."

*Pulse: Admin with All garages*
- **AC-15**: One bar per garage the caller handles, on one scale, each open truck (open = not `CLOSED`, `CANCELLED`, `PENDING_APPROVAL`) counted once in the first part that fits: Late (red, label always fits) > Waiting (`OPEN`, `ASSIGNED`) > Being worked on (`IN_PROGRESS`, `ON_HOLD`, `OUTSOURCED`) > To sign off (`FOR_VERIFICATION`). The headline is the total ("19 trucks in repair"). Under each garage name: "2 of 8 free" (AC-11, its roster by home garage). Hover shows the part's breakdown by status; the To sign off part adds "oldest 20 h". Every part opens that garage's Repairs list with the matching filter.

*Pulse: one garage picked (a Chief, or an Admin who picked one)*
- **AC-16**: Headline "14 trucks in repair now" plus "3 late >" (opens the late list). "Where they stand" bar: No mechanic (`OPEN`), Not started (`ASSIGNED`), In repair (`IN_PROGRESS`), On hold (`ON_HOLD`), To sign off (`FOR_VERIFICATION`), Outside shops (`OUTSOURCED`); late trucks stay in their status part. The parts the viewer acts on (No mechanic with `ticket.assign`, To sign off with `ticket.verify`) are plum with the legend "Next step is yours". Each part opens the filtered list.

- **AC-26**: The Repairs list takes `stage=`, combinable with every other filter: `waiting` (`OPEN`, `ASSIGNED`), `working` (`IN_PROGRESS`, `ON_HOLD`, `OUTSOURCED`) and `signoff` (`FOR_VERIFICATION`) leave late tickets out, like the Admin bar parts; `noMechanic`, `notStarted`, `inRepair`, `onHold` and `outside` are one status each with late included, like the Chief's parts. An unknown value is 400. Each bar part links with its stage (the late part with `overdue=1`), so the count you click equals the list you get.

*Chart*
- **AC-17**: "Came in and finished", last 14 Manila days including today, for the picked scope: came in = tickets created that day (not `CANCELLED`); finished = tickets closed (`verifiedAt`) that day. The line above reads "Last 14 days: 6 more came in than finished" (or "finished than came in", or "as many finished as came in").

*Team (one garage picked)*
- **AC-18**: Everyone in the roster whose home garage is the picked one, plus any mechanic from another garage holding a ticket here ("from Pulilan"); the viewer reads "You". State: "On NBT 6340 now" (their running `TimeEntry`'s ticket; ", 1 more" when they hold others), else "N trucks", else "Free" (AC-11). Order: on now, N trucks, free, each by name. A person opens Repairs filtered to them.

*My work (Mechanic)*
- **AC-19**: On now: the ticket of the caller's running `TimeEntry` (plate, model, issue, due, steps done of total), its clock ticking in the browser from `startedAt`, Pause clock and Open ticket (one click each, the time log routes of spec 0039). No running clock: the next truck to start (sent back first, then in progress, then not started) with Start clock. No trucks: "Nothing assigned to you."
- **AC-20**: My other trucks, in groups: open ones (Sent back with the Chief's reason, then In progress, then Not started "4 steps", each with its due day); With the Chief (`FOR_VERIFICATION`, "Waiting for sign off, 20 h", no date); Signed off this week (closed since Monday, newest first, up to 5, then "N more in Done" linking to the Done tab; none: "N finished this month").
- **AC-21**: This week: logged hours Monday to Saturday from the caller's time entries (not removed), the running clock counted up to `generatedAt`, as "9 h 24 m" with a bar per day.
- **AC-22**: Guides for your trucks: up to 5 `ACTIVE` guides linked (`KnowledgeEntryTruckModel` make and model keys) to a truck on the caller's open tickets, most applied first, each "For NBT 6340, used 41 times" (used = `KnowledgeOffer` with outcome `PICKED`, all time, the guide page's number). None: "No guides for your trucks yet" with a link to Guides.
- **AC-23**: Phone app card: a QR of `dashboard.phone_app_url` with "Use the phone app on the floor. Get it". The setting defaults to the GitHub latest release APK link of `welinc-mobile-vrms_vmms`; empty hides the card.

*Settings*
- **AC-24**: Two new settings: `dashboard.signoff_wait_hours` (number, default 24, 1 to 168, Thresholds group) and `dashboard.phone_app_url` (URL text, default as AC-23, empty allowed).

*States*
- **AC-25**: Loading shows the board's layout as skeletons; every board fits one laptop screen (1280 by 800) with no page scroll; phone width stacks the cards.

## Decision

**Chosen option**: one server built endpoint with sections by permission keys, over the client assembling lists from `/vrms/repairs` (today's 0002 approach).

**Implementation skills**: `nestjs-best-practices`, `prisma-client-api`, `vercel-composition-patterns`.

## Rationale

See [rationale.md](rationale.md).

## Feature design

**Data model**: no new tables. Settings rows only (AC-24). Indexes to check and add in one migration if missing: `repair_tickets (garage_id, repair_status)`, `repair_tickets (garage_id, created_at)`, `repair_tickets (garage_id, verified_at)`, `time_entries (mechanic_id, started_at)`.

**Response shape** (`DashboardResponse`, each section optional, each may be `{ error: true }`):
- `pulse`: `{ mode: 'garages', total, garages: [{ id, name, free, size, parts: { late, waiting, working, signoff }, breakdown, oldestSignoffAt }] }` or `{ mode: 'garage', total, late, parts: { noMechanic, notStarted, inRepair, onHold, signoff, outside }, yours: ('noMechanic' | 'signoff')[] }`.
- `chart`: `{ days: [{ day: 'YYYY-MM-DD', cameIn, finished }] }` (14 entries).
- `needYou`: `{ total, rows: [{ ticketId | null, referralId | null, plate, garageName, kind, text, since }] }`.
- `team`: `{ people: [{ userId, mechanicId, name, initials, fromGarage | null, you, state: 'on' | 'trucks' | 'free', onPlate, more, trucks }] }` (`mechanicId` opens Repairs filtered to that mechanic).
- `myWork`: `{ onNow, otherTrucks: { open[], withChief[], signedOff[], signedOffMore, monthCount }, week: { totalMinutes, days[] }, guides[], appUrl | null }`.

**Value sourcing**:
| Value | Source |
|---|---|
| Garage scope | `garageId` param, checked by spec 0046's `pickedGarages`; default from `PersonGarage` / `garages.all` |
| Late | `isLate` (AC-8): `dueAt`, status, `OutsourcedJob.expectedAt` |
| Free, size | roster (`Mechanic` active, assignable, `garageId`) and `TicketAssignment` on open statuses |
| Need you texts | AC-12 sources; mechanic first name from the assignment's `Mechanic.name`; BMS weekday from `neededBy` (Manila); peso amount `finalCost` with centavos |
| Need you age | AC-13 timestamps; shop quote: the job's `AWAITING_APPROVAL` change in `AuditLog`, else `returnedAt` |
| Moved here from | the ticket's last `ticket.moved_garage` audit row (spec 0046) |
| Sign off threshold | setting `dashboard.signoff_wait_hours`; applies when the caller holds `garages.all` |
| Costs rule | setting `tickets.require_costs_to_close`; costs: `partsCost`, `laborCost`, `totalCost`, any `repairParts` row |
| Chart | `createdAt`, `verifiedAt`, Manila day bucketing in SQL |
| On now, week hours | `TimeEntry` (`endedAt` null and `removedAt` null = running) for the caller's `Mechanic` |
| Steps done | ticket checklist rows (done of total) |
| Sent back reason | the ticket's `lastRejection` remarks |
| Guides, used count | `KnowledgeEntryTruckModel` keys against `Vehicle.make`/`model` keys; `KnowledgeOffer` `PICKED` count |
| App link | setting `dashboard.phone_app_url` |
| Generated at | server clock; ticking clock and ages computed in the browser from it |

**Key invariants**: every count on the page comes from one `generatedAt`; a section never shows data from a garage the caller doesn't handle; layout never reads a role code.

**Security model**: any signed in VRMS user may call; each section and each Need you kind checks its key server side (AC-3, AC-12); garage lock per spec 0046; a Mechanic's `myWork` reads only their own entries and tickets; money (shop quote amounts) appears only for `ticket.outsource.approve` holders.

**Critical test scenarios**:
- Admin, All garages: pulse per garage, needYou with only 24 h sign offs, chart summed, verifies **AC-3**, **AC-12**, **AC-15**, **AC-17**.
- Chief, own garage: one bar, team with a borrowed mechanic, needYou with every sign off, verifies **AC-16**, **AC-18**.
- Mechanic: running clock on now, week hours include it, guides by model, verifies **AC-19** to **AC-22**.
- Chief with `garageId` of another garage: 403 `OTHER_GARAGE`, verifies **AC-2**.
- One section throws: others answer, it returns `{ error: true }`, verifies **AC-4**.
- Ticket both late at the shop and ready to sign off: one row, the late reason, verifies **AC-13**.
- A custom role with only `knowledge.view`: empty card with a Guides button, verifies **AC-6**.

## Build plan

Facade per the UI refresh phase: the boards are built first on fixtures of the response shape, then the endpoint fills them.

1. Web: the response type, three boards from the locked designs on fixtures (Admin garages, garage pulse with Team, Mechanic my work), loading, error per card, empty and one screen fit. Satisfies **AC-4**, **AC-6**, **AC-9**, **AC-14** to **AC-23**, **AC-25**.
2. Backend: `GET /vrms/dashboard` with the garage check, section selection by key, parallel build with limits, `isLate` shared with the Repairs filter, the two settings. Satisfies **AC-1** to **AC-4**, **AC-8**, **AC-10**, **AC-11**, **AC-24**.
3. Backend sections: pulse (both modes), chart, team, needYou (every kind and the reason order), myWork; indexes; unit and db tests. Satisfies **AC-12**, **AC-13**, **AC-15** to **AC-22**.
4. Web wiring: replace `useDashboardData` and its per list fetches with the one call, live refresh and 60 s poll, the AC-2 fallback, delete the old components and `attention.ts`; seed check that every Need you kind and pulse part appears on the demo data. Satisfies **AC-2**, **AC-5**, **AC-7**.
5. Phone build routine: upload each native build's APK as a GitHub release so the default link stays current. Satisfies **AC-23**.

## Consequences

**Positive**: one call instead of six to eight, every number agrees, sections follow permissions (custom roles and role ceilings, suite spec 0024), money never reaches a mechanic's dashboard.

**Negative / tradeoffs**: the backend owns presentation rules (texts, reason order); a slow section costs up to 5 s before its card errors; the build routine gains a release upload.

**Neutral**: 0002's client attention helpers and 0022's Chief view are removed; scope row 10 points to this spec.

## Follow-up

- [ ] PM list: Jira lines for the dashboard rebuild and the new settings.
