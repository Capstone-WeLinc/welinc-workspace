# 0051. Comebacks per part and truck model, parts list, keep on hand hints, guide usage

**Date**: 2026-12-16
**Status**: In Progress (built and on staging 2026-12-17)
**Scope**: Panel ask 1 from the final defense (2026-12-12). The panel found the per guide comeback rate ("78% didn't come back, 18 of 23 trucks") misleading: a guide for an issue that recurs by nature looks bad, a guide for a rare issue looks good, so the number measures the issue, not the guide. They asked to measure **comebacks per part and per vehicle** instead, plus parts replaced per truck model and stock recommendations. No scope row yet (the lead adds one, see Follow-up). It changes the guide page (spec 0044), the Analytics page (spec 0043) and the lookup lists (spec 0016).
**Builds on**: [0016](../0016-new-ticket-assignment/index.md) (lookup lists), [0043](../0043-analytics-refresh/index.md) (Analytics), [0044](../0044-knowledge-base-redesign/index.md) (guide headline, Usage tab, repeat links), [0049](../0049-on-hold-for-parts/index.md) (hold parts), [0041](../0041-reports/index.md) (Completed repairs), [0046](../0046-branches/index.md) (garage scope), [0035](../0035-mechanic-mobile-app/index.md) (phone app)

## Summary

Three changes, one story: judge parts and trucks by comebacks, not guides.

1. **Guides stop showing a comeback rate.** The guide header, the library list, the Usage tab, the ticket's guide panel, the new ticket form and the phone show how much a guide is used ("Used on 23 repairs, last used 3 Dec") instead of "78% didn't come back". The Usage tab keeps the list of repairs that used the guide and says nothing about comebacks. The Needs review rule built on the rate goes. AI suggestions never ranked guides by the rate; library search used it only as a tie break, which becomes uses.
2. **Comebacks per truck model.** Analytics gets a **Truck model** filter beside Garage and Issue type, and the Comeback rate pane gets a **By truck model** list beside its existing **Most comebacks** trucks list. Same rule and window as today's Comeback rate.
3. **Parts.** A **Parts** list in Settings (free text still allowed, exact names link by themselves) lets VRMS count parts. Analytics gets an eighth number, **Parts replaced**, with parts per garage and per truck model, the most replaced parts with **Needed again** (the same part fitted again on the same truck within the comeback window), and the **Keep on hand** card (last 90 days, parts used on 2 or more repairs, about N a month, hold waits). AI suggestions used stays as it is.

## Requirements

**User stories**:
- As a manager, I want to see which parts and which truck models come back, so I can change supplier, part brand or how we fix a model.
- As an Admin or Chief Mechanic, I want to see which parts each truck model uses most and what to keep on hand at my garage, so fewer repairs wait for parts.
- As a guide editor, I want the guide page to tell me how much the guide is used and list the repairs that used it, without a score or a comeback note that blames the guide for the issue.
- As an Admin, I want one list of part names, so the same part is not counted under five spellings; as a mechanic, I want to keep typing a part that is not on the list.

**Acceptance criteria**:

*Guides: usage instead of a comeback rate*
- **AC-1 (header)**: The guide header's headline stat (spec 0044 AC-14, AC-20) becomes **Used on N repairs**: closed repairs whose issue links the guide (`loadUses`, every use, followed or not) in the header's period (12 months, as today). Under it, muted: "Last used 3 Dec" (the newest such `closed_at`). With no use: "Not used yet". No percent, no "N of M trucks", no minimum number of uses. Tooltip: "Closed repairs that used this guide in the last 12 months." Usual hours stays beside it.
- **AC-2 (library)**: The library's third column (spec 0044 AC-7, today "Didn't come back") becomes **Used**: the 12 month use count that Most used already sorts by, with "last used 3 Dec" muted under it, or "Not used yet". The sort "Most came back" (`lowest_rate`) leaves the menu. The API still accepts `sort=lowest_rate` and sorts as `used`, so saved links work.
- **AC-3 (search order)**: Best match (`knowledge-search.service.ts`, also the ticket's Best matches and the phone search) orders by the fused match rank, then uses, then last used (today: rank, then the rate, then uses). The AI pipeline and hints are unchanged: they pick guides by meaning distance only (`suggestion-pipeline.ts`, `hints.service.ts`), never by the rate.
- **AC-4 (Usage tab)**: The Usage tab (spec 0044 AC-17) keeps one period for the whole tab and shows:
  - the funnel **Suggested → Picked → Followed to the end** (the "Didn't come back" tile goes);
  - **Uses** per day, week or month: one series, no came back stack;
  - **Repairs that used it** (replaces "Repairs that came back"): newest first, 4 shown, "Show all" up to 50; each row: ticket number (link), truck plate and model, garage, closed day. The heading counts "N in this period". No rate, no "came back" total, no comeback note on any row (a comeback on a guide would still blame the guide for a recurring issue).
  - **Steps mechanics changed on tickets**, unchanged.
- **AC-5 (Needs review)**: The `LOW_RATE` reason ("Fixed first time dropped to N%", spec 0044 AC-27) is removed; every other reason stays. The settings `knowledge.rate_min_uses` and `knowledge.rate_warn_percent` leave the catalog (`settings/catalog.ts`) with their Settings help and examples; stored rows are ignored by the settings service, so no migration.
- **AC-6 (ticket and new ticket form)**: On a ticket, a linked issue's guide line (`GuidePanel.tsx`, from `knowledgeHeadline.label`) reads "Used on 23 repairs, about 2 h" (or "Not used yet, about 2 h"). The new ticket form's suggested guide (`Step2Issues.tsx`) shows "Used 23 times" where it showed "88% first time", and nothing when unused.
- **AC-7 (phone)**: In the phone app (`welinc-mobile-vrms_vmms`), the Known fixes list row (`KnownFixesScreen.tsx`) and the fix screen header (`KnownFixScreen.tsx`) read "Used on 23 repairs" or "Not used yet" (`headlineText` becomes `usesText`). The cache version goes to 5 (`cacheRules.ts`) so cached guide copies refetch. A phone build without this change reads the missing percent as "Not enough uses yet" and does not crash (optional fields, checked).
- **AC-8 (API)**: `GET /vrms/knowledge/entries/:id`: `headline` becomes `{ uses, lastUsedAt, period, label }` (`percent`, `ratedUses`, `fixedFirstTime`, `fixedFirstTimeCount`, `minUses`, `repeatWindowDays` go). List and search rows: `uses`, `lastUsedAt` (`fixedFirstTime`, `fixedFirstTimeCount`, `ratedUses`, `repeatWindowDays` go). Ticket issues: `knowledgeHeadline` becomes `{ uses, label }`. `GET /vrms/knowledge/entries/:id/usage`: `funnel` and `trend[]` lose `fixedFirstTime` and `cameBack`; `headline`, `ratedUses`, `fixedFirstTimeCount`, `repeatWindowDays`, `repeatRepairs` and `returnedAtVerify` go; `repairs: { count, rows[] }` comes, each row `ticketId`, `number`, `plate`, `make`, `model`, `garage`, `closedAt`.

What does not change: the repeat links themselves (spec 0044 AC-49; the guide's Usage tab just stops showing them) and `firstReturnedAt`; Analytics **Fixed first time** and **Comeback rate** (ticket level, every issue, guide or not); **AI suggestions used** and its Details ("used and then came back", `outcomes.service.ts`); the Completed repairs Comeback and Fixed first time filters; the dashboard's guides on open trucks (no rate). Spec 0043 AC-6's sentence "A guide's own page keeps its own rate" no longer holds.

*The parts list*
- **AC-9**: A new lookup list `part` (title "Parts") joins `LOOKUP_LISTS` (`lookups/lookup-lists.ts`). It is managed like `transfer_reason`: create, rename, retire and bring back under `lookups.manage`, read under `config.read`, names 1 to 100 characters, unique by `nameKey` (spec 0016 AC-19). Settings, Lookup lists, gains a **Parts** panel (`LookupsSection.tsx`) after Transfer reasons. The migration seeds no values (AC-14, AC-15 and AC-35 fill it).
- **AC-10**: `RepairPart` and `TicketHoldPart` each gain `partId` (nullable uuid, FK to `lookup_values`, `onDelete: Restrict`, indexed). The typed text stays stored as it is (`description`, `name`); `partId` only says which list value it is.
- **AC-11 (linking on write)**: Every write of a part line resolves its link with one shared helper (`parts/part-link.ts`, `resolvePartLinks(tx, lines)`), used by `PATCH /vrms/repairs/:id/costs` (`updateCosts`), hold start (`POST /vrms/repairs/:id/holds`) and the hold parts add route (spec 0049 AC-18):
  - a line that sends `partId` must name an active value of list `part`, or a value a line of the same ticket already had (a line kept while its value was retired); else 400 `VALIDATION_FAILED` "Pick a part from the list, or type it". A picked value's line stores the list name as its text when the text was left empty or differs only in case and spaces;
  - a line with no `partId` links to the active `part` value whose `nameKey` equals `lookupNameKey(text)`, else stays unlinked. No fuzzy matching;
  - the hold parts add route copies the hold part's `partId` onto the new `RepairPart`.
- **AC-12**: `RepairPartDto` (`dto/update-costs.dto.ts`) and `HoldPartDto` (`dto/holds.dto.ts`) gain optional `partId` (uuid). `TicketPartView` and the hold part view gain `partId` (string or null). The cost editor sends back the `partId` of every line it loaded, as it does for `knowledgeEntryPartId`, so a hand edit never drops a link. The cost save's audit row is unchanged.
- **AC-13 (picking on the web)**: In the ticket cost editor (`CostsSection.tsx`) and the Put on hold dialog, the part name field becomes a combobox over the active Parts list: typing filters it; picking fills the name and sets `partId`; text that matches no value is kept as typed, with a muted line "Not in the parts list". Editing a part's name sets its link again; any other edit keeps it. Add typical parts (spec 0044 AC-24) sends guide part names as text and links through AC-11. The phone app sends text and links through AC-11 (no phone change for parts).

*Old rows*
- **AC-14 (link on list change)**: When Admin creates, renames or brings back a `part` value, the same transaction links every unlinked `repair_parts` and `ticket_hold_parts` row whose `lower(btrim(text))` equals the value's `nameKey`. Linked rows never move. Retiring a value leaves its links.
- **AC-15 (start the list from history)**: `npm run parts:from-history` (backend script, dry run by default) lists every unlinked part text used on at least 2 tickets, with its ticket count. With `--apply` it creates each as a `part` value (one `LookupValueChange` `CREATE` each, actor "System") and links per AC-14. Names over 100 characters are skipped and listed. Safe to run twice.
- **AC-16 (part groups)**: Every part count in this spec groups a linked line by its list value (current name, retired or not) and an unlinked line by `lower(btrim(text))`, shown with its most used spelling and the tag "Not in the parts list". Nothing is lumped into "Other". A part's key is `p:<partId>` or `t:<text key>`.

*Truck model*
- **AC-17 (what a model is)**: A truck model is make plus model as people read it, the rule of `MAKE_MODEL` (`report-definitions/ticket-sql.ts`) and `makeModel` (`vrms/vehicle-model.ts`), grouped by its lowercased form (the model key). A truck with no make groups by model alone. Vehicle type (truck size, spec 0016) is not the model.
- **AC-18 (Truck model filter)**: The Analytics filter row (spec 0043) gains **Truck model** ("All truck models") after Issue type. Its choices come from `GET /vrms/analytics/choices` (new `models[]`: `id` = model key, `name` = the most common spelling, `trucks` = active trucks of that model in the viewer's garages), sorted by name. The address parameter is `model` (spec 0043 AC-4 rules; an unknown key falls back to All). It narrows every number, AI suggestions used included, to tickets of trucks of that model; Keep on hand follows it too. Choosing a row in a **By truck model** list sets it, as a garage bar sets Garage (spec 0043 AC-10). Reset clears it with the others.
- **AC-19 (drill with a model)**: "See these repairs" carries `model` to Completed repairs. `GET /vrms/reports/completed-repairs` accepts `model` (a model key; it narrows to trucks whose model key matches) and keeps it in reruns, saved reports and schedules (`FILTER_NAMES`). The report page shows it as a removable chip "Truck model: Isuzu Forward FRR" when present; it gets no picker of its own in this spec.

*Comebacks per truck model and per truck*
- **AC-20 (By truck model)**: The **Comeback rate** pane (key `repeat`, spec 0043) adds a **By truck model** list after By issue type: per model, comeback tickets ÷ closed tickets in the dates, with the same rule as the headline (a ticket with an issue linked to an earlier issue as a comeback, `isRepeatTicketSql`; the link only forms within `tickets.repeat_repair_days`, 30 by default, of the earlier repair's close). Each row shows the rate (one decimal, as Comeback rate) and "2 of 14 repairs", a tooltip "N trucks of this model", and "Too few repairs" in place of the rate under `analytics.min_repairs` (5). Rows sort worst first, too few last; top 7, then the rest in the text table.
- **AC-21 (trucks that came back most)**: The pane's existing **Most comebacks** list (top 7 trucks by comeback tickets, with model, garage and repairs) stays and follows the Truck model filter, so "which Isuzu Forwards came back most" is one filter away.

*Analytics: Parts replaced*
- **AC-22**: The Analytics number list (spec 0043 AC-2) gains **Parts replaced** (key `replaced`, kind total, good neither) after Fixed first time and before AI suggestions used. Eight rows; the list must still fit a 1366 × 768 laptop without scrolling On short screens the value moves beside the label and the trend line shrinks under it. (Checked on staging 2026-12-17: the eight rows fit 1366 × 768.)
- **AC-23**: Parts replaced counts part units (`SUM(quantity)`) on itemized part lines of `CLOSED` tickets whose `closed_at` is in the dates, with the page's Garage, Issue type and Truck model filters and the viewer's ticket scope (spec 0043 AC-5, `scopeSql`; spec 0046 garage rules). The list row shows the total and the change from the period before; the pane draws columns per step (spec 0043 AC-9 totals rule). Being a total, it always shows.
- **AC-24**: The pane shows, in order: the headline and "on N repairs"; the columns; **By garage** (units per garage; a bar sets Garage); **By truck model** (units per model, "N trucks" in a tooltip, top 7; a row sets Truck model); **Most replaced parts** (AC-25); and the **Keep on hand** card (AC-27).
- **AC-25 (Most replaced parts and Needed again)**: Top 10 part groups by units: name with the AC-16 tag, units, repairs, and **Needed again**:
  - a repair *needed the part again* when, after that closed repair fitted part P on truck T, T got P again on another ticket that is not cancelled and was opened within `tickets.repeat_repair_days` days after the first repair closed (the comeback window in Settings, 30 by default);
  - the column shows "2 of 9" (repairs needed again of repairs with the part) always, and the share ("22%") only when the part was on at least `analytics.min_repairs` (5) repairs, the page's rule for every rate;
  - the column header has the tooltip "The same truck got this part again within 30 days." (the setting's number);
  - while the dates reach into the last `tickets.repeat_repair_days` days, the list adds "Repairs from the last 30 days can still come back." (spec 0043's wording for Fixed first time).
- **AC-26 (what Needed again cannot see)**: The later ticket must have itemized lines; a later lump sum ticket cannot show a part. Two lines of P on the same ticket are one use, not a comeback. The rule ignores issue links on purpose (rationale: a part is judged by whether it had to be fitted again, not by whatever else came back).
- **AC-27 (Keep on hand)**: The card reads the **last 90 days** ending today, not the page's dates (it says so: "Last 90 days, whatever the dates above"), with the Garage, Issue type and Truck model filters and the viewer's scope. A part shows when it was used on at least 2 closed repairs in that window. Each row shows:
  - the part name and the AC-16 tag;
  - **About N a month**: `ceil(units × 30 ÷ window days)`, window days being 90, or the days since the first closed repair in scope when that is newer, but never under 30;
  - "Used U times on R repairs", and the models it went on (up to 3, then "and 2 more") when no model is picked;
  - when a spec 0049 hold that started in the window listed this part (by `partId`, else by the AC-16 text key): a chip "Waited for it N times, D days" (D = whole days on hold, an open hold counted to now).
  Rows sort by About N a month, then days waited, then name; at most 10. Under the list: "From what was used, not a forecast. VRMS doesn't count what's on the shelf." With no part used twice: "No part was used on more than one repair in the last 90 days."

  The days since the first closed repair count every garage the viewer sees, whatever the filters. Rejected holds count too. The card also shows when no repair closed in the page's dates.

- **AC-28 (lump sums)**: When closed tickets in the dates (or, for Keep on hand, the window) were saved as a lump sum with a parts cost above zero, the pane says "N repairs with parts as one lump sum aren't counted." under the headline (or under the card).
- **AC-29**: No peso figure appears in Parts replaced, Needed again or Keep on hand, so they need only `analytics.view`. Counts follow the viewer's scope like every other number.
- **AC-30**: "See these repairs" opens Completed repairs with the same dates, garage, issue type and model (AC-19). Part rows link nowhere in this spec.
- **AC-31**: Loading, failure and retry follow spec 0043 AC-18; every bar list has its text table (AC-19 of 0043). Below 768px the pane is its own screen (spec 0043 AC-17); the Keep on hand card stacks under the lists.

*API*
- **AC-32**: `GET /vrms/analytics/numbers` and `GET /vrms/analytics/numbers/:key` accept `model`. `numbers` adds row `replaced`. The detail adds `models[]` for `repeat` and `replaced` (`key`, `label`, `trucks`, `value`, `sample`, `count`: for `repeat` the rate or null, closed tickets and comeback tickets; for `replaced` units, repairs and 0), and for `replaced`: `topParts[]`, `keepOnHand[]`, `lumpSumRepairs`, `keepOnHandLumpSumRepairs`, and `repeatDays` (sent today only for `first`).

*Demo data*
- **AC-33**: The demo seed creates the Parts list from the unique part names in `prisma/seeds/catalog.ts` and links seeded `repair_parts` and hold parts by name; it types 3 lines with a spelling of its own, which show "Not in the parts list".
- **AC-34**: The seed picks 3 existing closed repairs and adds the same part to a later ticket on the same truck, opened within 30 days (two trucks of one model), so Needed again and By truck model show real rows. The existing repeat links (`known-fixes.seed.ts`) are untouched; they keep feeding Comeback rate and Fixed first time.
- **AC-35**: On staging, `npm run parts:from-history --apply` (or a reseed) fills the list after the deploy.

## Decision

**Chosen option**: guides show use, not a comeback rate or any comeback note; comebacks are counted per truck model with today's rule, and per part as "needed again" (same part, same truck, within the comeback window); a Parts lookup list with an optional `partId` (free text kept, exact names link) feeds Parts replaced and Keep on hand as an eighth Analytics number. Reasons and the options turned down in [rationale.md](rationale.md).

**Decided (2026-12-16)**:
1. **What a guide shows instead of its comeback rate: the alternative, no comeback anywhere on the guide.** A guide shows only "Used on N repairs, last used D" (header, library, phone). The Usage tab keeps the list of repairs that used the guide and drops the "Came back after N days" note; the comeback rate Needs review rule and the "Most came back" sort go. Reason: a comeback shown on a guide still blames the guide for a recurring issue; comebacks are judged per part and per truck model instead. (The recommendation was to keep the per repair note.)
2. **The rule for a part's comeback: the recommendation.** **Needed again**: the same truck got the same part again within the comeback window (30 days). It is about the part and anyone can check it on two tickets. "The truck came back after a repair that fitted the part" was turned down: a ticket with five parts blames all five for one comeback.

**Defaults this spec takes** (each can be overturned):
1. Truck model is a page filter for every number (not only the parts and comeback panes), carried into Completed repairs as a `model` parameter with a chip, no picker there.
2. Comeback per truck model reuses Comeback rate's rule, window and minimum exactly; no new setting. The existing Most comebacks trucks list is the "trucks that came back most" list.
3. Small counts: counts always show ("2 of 9"); a share shows only from `analytics.min_repairs` (5, Admin can lower it to 3), the rule every Analytics rate already follows.
4. Parts list, free text, exact name links, `parts:from-history`, Keep on hand (90 days, 2+ repairs, about N a month, hold waits, "not a forecast"): as decided, unchanged.
5. Parts replaced is added, not swapped: AI suggestions used stays.
6. Counts use closed tickets (`closed_at`), part units (`SUM(quantity)`), never a part line's `createdAt` (every cost save recreates lines).
7. The two guide rate settings are removed from the catalog, not hidden; their stored rows stay unused.
8. The API keeps accepting `sort=lowest_rate` (as `used`).

**Implementation skills**: `nestjs-best-practices` · `prisma-client-api` · `prisma-cli` (migration) · `shadcn` (combobox, select) · `react-hook-form` (cost editor field).

## Feature design

**Data model** (migration `20261217100000_parts_list`):

| Table | Change |
|---|---|
| `repair_parts` | `part_id uuid NULL REFERENCES lookup_values(id) ON DELETE RESTRICT`, index `(part_id)` |
| `ticket_hold_parts` | `part_id uuid NULL REFERENCES lookup_values(id) ON DELETE RESTRICT`, index `(part_id)` |
| `lookup_values` | none (list `part` is a new value of the `list` column); relations `repairParts`, `holdParts` in Prisma |

No backfill in the migration; AC-14, AC-15 and AC-33 link rows. The guide and truck model changes need no schema change.

**Where the per guide comeback shows today, and what changes**:

| Place | File | Change |
|---|---|---|
| Guide header stat | `knowledge-detail.ts` (`headline`), web `GuideHeader.tsx`, `guideHeadline.ts` | uses and last used (AC-1, AC-8) |
| Library column and sort | `knowledge-rows.ts` (`rowView`, `compareRows` `lowest_rate`), web `EntryRow.tsx` (`FixedFirstTime`), `EntryResults.tsx`, `libraryFilters.ts` | Used column; sort gone, alias kept (AC-2) |
| Search Best match tie break | `knowledge-search.service.ts` (`best`) | uses, then last used (AC-3) |
| Usage tab | `knowledge-usage.ts` (`funnel`, `periodTrend`, repeat query), web `UsageTab.tsx`, `usageView.ts` | three step funnel, uses bars, Repairs that used it (AC-4) |
| Needs review | `knowledge-needs-review.ts` (`LOW_RATE`), `settings/catalog.ts`, web `settingHelp.ts`, `settingExamples.ts` | rule and two settings go (AC-5) |
| Ticket guide line | `knowledge-ticket-view.ts` (`knowledgeHeadline`), web `GuidePanel.tsx` | "Used on N repairs" label (AC-6) |
| New ticket form | web `useNewTicketData.ts`, `Step2Issues.tsx`, `types.ts` | "Used N times" (AC-6) |
| Phone | `vrms/logic/knownFixes.ts`, `KnownFixesScreen.tsx`, `KnownFixScreen.tsx`, `types.ts`, `cacheRules.ts` | uses text, cache 5 (AC-7) |
| AI suggestions, hints | `suggestion-pipeline.ts`, `hints.service.ts` | none: meaning distance only |
| Analytics, Reports | `outcomes.service.ts`, `issue-outcome-sql.ts` | none: ticket level, not per guide; no guide report exists |
| Seed | `known-fixes.seed.ts` | none (its returned issues and repeat links feed the ticket numbers) |

Found while checking: the header's "within N days" reads `knowledge.repeat_window_days` (365, the repeat vehicle look-back), while the repeat link forms within `tickets.repeat_repair_days` (30). The text goes with AC-1, so the mismatch goes too.

**API surface**:

| Route | Change |
|---|---|
| `GET /vrms/knowledge/entries/:id`, `/entries`, `/search` | headline and row fields (AC-8); `sort=lowest_rate` as `used` |
| `GET /vrms/knowledge/entries/:id/usage` | funnel, trend, `repairs` (AC-8) |
| ticket detail | `knowledgeHeadline` `{ uses, label }`; `partId` on part lines |
| `GET/POST /vrms/lookups/part`, `GET /vrms/lookups/part/all`, `PATCH /vrms/lookups/part/:id` | the new list; create, rename and reactivate run AC-14 |
| `PATCH /vrms/repairs/:id/costs`, `POST /vrms/repairs/:id/holds`, hold parts add | `partId` (AC-11, AC-12) |
| `GET /vrms/analytics/choices` | `models[]` (AC-18) |
| `GET /vrms/analytics/numbers`, `/numbers/:key` | `model` parameter; row `replaced`; `models[]`, `topParts[]`, `keepOnHand[]`, lump sum counts, `repeatDays` (AC-32) |
| `GET /vrms/reports/completed-repairs` | `model` filter (AC-19) |

New detail rows (`analytics-numbers.ts`):

```ts
interface AnalyticsModelRow { key: string; label: string; trucks: number; value: number | null; sample: number; count: number }
interface AnalyticsPartRow { key: string; name: string; listed: boolean; units: number; repairs: number; neededAgain: number; neededAgainShare: number | null }
interface KeepOnHandRow { key: string; name: string; listed: boolean; units: number; repairs: number; perMonth: number; models: string[]; holds: number; heldDays: number }
```

**Value sourcing**:

| Value | Source |
|---|---|
| Guide uses, last used | `loadUses` (linked issues on `CLOSED` tickets, the period): count and max `closed_at` |
| Guide repair rows | the same uses joined to ticket, vehicle, garage; no comeback lookup |
| Model key and label | `lower(MAKE_MODEL)`; label = most common `MAKE_MODEL` spelling |
| Model filter | `factsSql` and `aiFactsSql` add `lower(MAKE_MODEL) = $model` on the ticket's vehicle; Completed repairs the same |
| Comeback by model | `factsSql` rows grouped by model key: `COUNT(*) FILTER (WHERE is repeat)` ÷ `COUNT(*)` |
| Part units, repairs | `repair_parts` of `CLOSED` tickets in the dates and filters; repairs = distinct tickets |
| Needed again | per (ticket t, part key k): `EXISTS` a ticket `lt` on `t.vehicle_id`, `lt.id <> t.id`, not `CANCELLED`, `lt.created_at > t.closed_at` and `<= t.closed_at + tickets.repeat_repair_days`, with a line of key k |
| Keep on hand window | `LEAST(90, GREATEST(30, days since the first closed repair in scope))` |
| Hold waits | `ticket_hold_parts` of holds with `started_at` in the window, same scope; days = `COALESCE(ended_at, now()) − started_at` per part group |
| Lump sum note | closed tickets with `is_lump_sum` and `parts_cost > 0` in the same dates or window |

**Key invariants**:
- One comeback window everywhere: `tickets.repeat_repair_days` (repeat links, Comeback rate, by model, Needed again, the "can still come back" note).
- One part key rule (`p:<partId>` else `t:<lower(btrim(text))>`) in the write helper, the list hook, the script, the seed and every count.
- A part line's text is never rewritten by a later rename; counts show the current list name through `partId`.
- No guide surface shows a comeback rate, a comeback total or a per repair comeback note.

**Security model**: no new permission keys. List edits need `lookups.manage`; reading it `config.read`; cost and hold writes keep their keys; Analytics needs module `analytics` and `analytics.view`; guide pages keep spec 0044's keys (Usage tab for editors). Rows follow `scopeSql` and spec 0046. No money in the new outputs.

**Configuration required**: none new. Two settings leave the catalog (AC-5).

**Critical test scenarios** (backend unit and db tests; UI checks wait for lock in):
- A guide with 3 closed uses, one of them with a later comeback link: detail `headline.uses` 3 and `lastUsedAt` the newest close; no `percent`; usage `repairs.rows` has 3 rows, none with a comeback field. Verifies **AC-1**, **AC-4**, **AC-8**.
- `sort=lowest_rate` answers 200 sorted as `used`; Best match ties break on uses. Verifies **AC-2**, **AC-3**.
- A guide whose uses all came back gets no Needs review reason from it. Verifies **AC-5**.
- A cost save with "front brake pad set " and no `partId` links to "Front brake pad set"; "brake pads front" stays unlinked; a `partId` of a `hold_reason` value answers 400; a retired value kept on its line is accepted, a new line naming it is 400. Verifies **AC-11**.
- Admin creates "Air filter": 4 unlinked rows typed "air filter" link, a row linked elsewhere stays. `parts:from-history` dry run changes nothing; `--apply` twice creates each name once. Verifies **AC-14**, **AC-15**.
- Two trucks "Isuzu" + "Forward FRR" and "Isuzu" + "Isuzu Forward FRR" group as one model; `model` narrows `closed`, `repeat`, `replaced` and `ai` and Completed repairs to the same tickets. Verifies **AC-17** to **AC-19**.
- A model with 6 closed tickets, 2 of them comebacks, shows 33.3% and "2 of 6"; a model with 3 shows "Too few repairs". Verifies **AC-20**.
- Truck T, "Clutch disc" on ticket A closed Dec 1; ticket B on T opened Dec 20 with "clutch disc": A counts as needed again; B opened Jan 5 (window 30): not; B cancelled: not; B on another truck: not; two clutch lines on A alone: not. Verifies **AC-25**, **AC-26**.
- Parts replaced equals the sum of quantities of the Completed repairs' itemized lines for the same filters; a cancelled and a lump sum ticket add nothing, the lump sum one counts in `lumpSumRepairs`. Verifies **AC-23**, **AC-28**.
- Keep on hand: a part used 6 times on 5 repairs in 90 days shows "About 2 a month"; a part used once does not show; with 45 days of data the window is 45; a typed 8 day hold for "Clutch disc" gives "Waited for it 1 time, 8 days". Verifies **AC-27**.
- A Chief limited to one garage gets only that garage's units, models, comebacks and holds. Verifies **AC-23**, **AC-29**.
- `numbers` lists `replaced` and still `ai`. Verifies **AC-22**.

## Needs VMMS/BMS

Nothing. VMMS keeps no parts list (its PMS checklist stores free text `partsUsed` per item) and BMS has none. The VRMS read VMMS calls (`partsUsed: "<text> xN"`) is unchanged. The phone change (AC-7) is in VRMS's own screens of the shared app.

## Build plan

Repos: welinc-backend-vrms, welinc-web-vrms, welinc-mobile-vrms_vmms (VRMS screens only). Not touched: welinc-auth (no keys), VMMS, BMS.

| Step | Work | Size | Satisfies |
|---|---|---|---|
| 1. Backend, guides | detail, rows, ticket view, usage (`repairs`), search tie break, `lowest_rate` alias, drop `LOW_RATE` and the two settings, tests | half a day | AC-1 to AC-8 (API side) |
| 2. Web, guides | header, library column and sort, Usage tab, ticket guide line, new ticket form, Settings help | half a day | AC-1 to AC-6 |
| 3. Phone, guides | uses text on two screens, cache 5, tests | 2 hours | AC-7 |
| 4. Backend, model filter and comebacks by model | `model` in analytics query, facts and AI facts, choices `models[]`, `models[]` for `repeat`, Completed repairs `model`, tests | half a day | AC-17 to AC-21, AC-32 (part) |
| 5. Web, model filter | Truck model select, address parameter, By truck model list in Comeback rate, report chip | half a day | AC-18 to AC-21 |
| 6. Backend, parts list and links | migration, `LOOKUP_LISTS`, `resolvePartLinks` in costs and holds, lookups hook, DTO and view fields, `parts:from-history`, seed (AC-33, AC-34), tests | half a day | AC-9 to AC-16, AC-33, AC-34 |
| 7. Backend, `replaced` | key and row, series, garages, models, top parts with Needed again, Keep on hand, lump sums, tests | one day | AC-22 to AC-29, AC-32 |
| 8. Web, parts | Settings Parts panel, cost editor and hold dialog combobox; Parts replaced pane, Needed again column, Keep on hand card, fixture | one day | AC-13, AC-22 to AC-31 |
| 9. Staging | deploy, then `parts:from-history --apply` or reseed, in a staging turn | | AC-35 |

Order: backend before web in each strand. Strands A (1 → 2, 3), B (4 → 5) and C (6 → 7 → 8; 7 can start on text grouping before 6 lands) run in parallel; 4 and 7 both touch `analytics-facts.ts`, so 7 rebases on 4. Total about 5 working days of work, about 2 to 3 days with three builders.

Before Dec 22 (picks made Dec 16, everything merged before the freeze 2 h before the defense): strand A and B first, because they answer the panel directly (no rate on guides; comebacks per model) and need no migration. Then C. If time runs short, step 7 and 8's pane ship on text grouping alone (AC-16 works with an empty list) and the Settings panel and combobox (6, 8 first half) follow after the defense.

## Consequences

**Positive**:
- The guide page stops making any comeback claim the data cannot support; editors still see every repair that used the guide.
- Comebacks get judged where they can be acted on: a part that had to be fitted again, a truck model that comes back more.
- One comeback window for every comeback number; the header's 365 day text mismatch goes.
- The parts list cleans the data going forward without blocking anyone; Keep on hand ties parts to holds.

**Negative**:
- Editors lose the quick "is this guide working" number; usage and the repair list are weaker signals, on purpose.
- Needed again misses parts fitted again on a lump sum ticket, and misdiagnoses where a different part fixed it.
- Typos split part counts until Admin adds the name (shown, not hidden).
- Eight Analytics rows instead of seven.
- Phone builds without step 3 show "Not enough uses yet" on guides until updated.

**Neutral**:
- Spec 0043 AC-2 (eight rows), the filter row (Truck model) and AC-6's guide sentence change; spec 0044 AC-7, AC-8, AC-14, AC-17, AC-20, AC-27, AC-46 and AC-47 change as above.

## Follow-up

- Scope: the lead adds a row for this panel ask (text in the report), a note on row 51 (Analytics) and on the knowledge base row (guide headline).
- Later steps, not in this spec: a **Parts used** report (part by model rows, Needed again, spend for cost holders, files and schedules); a Truck model picker in Reports; By truck model on every Analytics number; guide fix parts picked from the Parts list; a parts catalog with part numbers and usual prices; "Add to the parts list" from a "Not in the parts list" row; real stock levels only if the scope ever takes in parts inventory (out of scope in the BRD).

## Rationale

See [rationale.md](rationale.md).
