# 0051 rationale: comebacks per part and truck model, parts list, keep on hand hints, guide usage

## Context

At the final defense (2026-12-12) the panel questioned **guide effectiveness**: each guide's comeback rate, shown as the guide header's headline and on its Usage tab (spec 0044), for example "78% didn't come back, 18 of 23 trucks, within 30 days". Their point: an issue that recurs by nature (worn brake pads on trucks that brake all day) makes its guide look bad, and a rare issue makes its guide look good, so the number measures the issue, not the guide. They suggested counting **comebacks per part and per vehicle** instead, plus parts replaced per truck model and stock recommendations.

What the code shows:

- **The comeback rule.** An issue *repeats* an earlier one when it is on the same truck, on another ticket that closed within `tickets.repeat_repair_days` (Settings "Comeback window", 30 days) before the issue was created, and either links the same guide or sits in the same category with a similar description (`repeat-matcher.ts`), or matches by meaning when AI is on (`repeat-by-meaning.ts`). The link is `repair_issues.repeat_of_issue_id`. Analytics **Comeback rate** and the Completed repairs Comeback filter read it per ticket (`issue-outcome-sql.ts`); **Fixed first time** adds "sent back at verification" (`first_returned_at`).
- **Where the per guide rate shows.** `knowledge-headline.ts` (`headline`) feeds the guide header (`knowledge-detail.ts`), the library column and its "Most came back" sort (`knowledge-rows.ts`), the Best match tie break (`knowledge-search.service.ts`), the ticket's guide line (`knowledge-ticket-view.ts`), the new ticket form's suggested guide, the Needs review rule `LOW_RATE` (`knowledge-needs-review.ts`), the Usage tab (`knowledge-usage.ts`) and the phone's two Known fix screens. The AI pipeline and hints pick guides by meaning distance only and never read the rate. Reports have no guide report.
- **A mismatch.** The header says "within N days" with `knowledge.repeat_window_days` (365, the repeat vehicle look-back), while the link forms within `tickets.repeat_repair_days` (30).
- **Per truck already exists.** The Comeback rate pane lists **Most comebacks** (top 7 trucks). Nothing groups by truck model.
- **Parts are free text.** `RepairPart.description` is typed (varchar 255), `TicketHoldPart` too; every cost save recreates the lines (so `createdAt` is the last save); lump sum tickets have no lines. No parts list exists in VRMS, VMMS (free text `partsUsed` per checklist item) or BMS. Parts inventory is out of scope (BRD).
- **Truck model** is make plus model (`MAKE_MODEL`, `makeModel`), the suite's meaning; vehicle type is truck size.

Constraints: six days to the integration defense, a small fleet (three garages, tens of trucks), mechanics on phones.

## Options considered

### 1. What a guide shows instead of its comeback rate

- **A. Use only: "Used on N repairs, last used D"; the Usage tab keeps the list of repairs that used the guide, with no comeback note** (chosen). Use is a fact about the guide (people find and pick it). A comeback shown on a guide, even as a plain note, still blames the guide for a recurring issue; comebacks are judged per part and per truck model, where someone can act on them. The rate's Needs review rule goes with the rate, since a rule on a misleading number is misleading too.
- **B. Keep a plain "Came back after N days" note per repair on the Usage tab** (the first recommendation). Turned down: it lets editors read what went wrong, but it keeps a comeback signal on the guide. Editors still reach the repair itself from the list.
- **C. A fairer rate**, for example the guide's comeback rate against the same issue category's rate without the guide. Turned down: with tens of trucks the comparison groups are a handful of repairs, and it needs explaining on screen. The panel asked to stop judging guides by comebacks, not to fix the formula.
- **Pick rate in the header** (picked ÷ suggested). Turned down for the header: it says more about the matching than the guide; it stays in the Usage funnel.

### 2. A part's comeback

- **A. Needed again: the same truck got the same part again on a ticket opened within the comeback window** (chosen). It is about the part (wrong part, bad fit, poor quality, a fix that did not hold), it needs no fuzzy issue link, a ticket with five parts blames only the part that was fitted again, and anyone can check it on two tickets. Same window as every comeback number.
- **B. Any comeback after a repair that fitted the part** (the issue link). Turned down: it repeats the guide problem, since a part on a recurring issue looks bad and every part on a multi issue ticket shares one comeback.
- **C. Both, with the issue link and the same part.** Stricter than A and rarer still in a small fleet; misses a part fitted again under an issue the matcher did not link.
- Known gaps of A, said on screen or in the spec: a later lump sum ticket hides its parts; a misdiagnosis fixed by a different part is not a comeback of the first part (it still shows in Comeback rate).

### 3. A vehicle's comeback

- **Per model: Comeback rate's rule grouped by truck model** (chosen). No new rule to explain; the number on the list and the model rows agree. The model filter answers "which Isuzu Forwards came back most" with the existing Most comebacks list.
- **A new "trucks that came back most" list.** Not needed: Most comebacks already is that list.
- **The model filter on every number vs only two panes.** A page filter is one rule ("everything on this page is for this model"), costs one `WHERE` in the facts, and matches Garage and Issue type. Completed repairs gets the same `model` parameter so "See these repairs" stays honest; a picker there waits for a later step.

### 4. Where the numbers show

- **Analytics** (chosen): managers already read comebacks and spend there, with garage, issue type and dates. Parts replaced is an eighth number (AI suggestions used stays, as decided), Needed again sits as a column of Most replaced parts, and By truck model joins the Comeback rate pane. No new page, no new card style (design.md: calm, one pane at a time).
- **A Parts page or a report.** More room, but a new page in six days; the Parts used report is the later step.

### 5. Small counts

Counts always show ("2 of 9"), so nothing hides. A share shows only from `analytics.min_repairs` (5, Admin may lower it to 3), the rule every Analytics rate follows, so the page never shows "100%" from one repair.

### 6. Parts list and Keep on hand (decided, kept)

- A lookup list `part`, an optional `partId`, free text kept, exact name links on every write and on list changes, and `parts:from-history` for old rows. A parts catalog (part numbers, prices) is the later step; pick only lists would block mechanics; fuzzy matching would merge different parts.
- Keep on hand: the last 90 days of closed repairs, parts used on 2 or more repairs, "About N a month", the spec 0049 hold waits as a chip, labelled "not a forecast" because VRMS keeps no stock levels. A real forecast needs more data than tens of trucks give and stock levels that are out of scope.

## Decision

1A (use only, no comeback note), 2A (Needed again), 3 (per model with a page filter), 4 (Analytics), 5 and 6, as written in [index.md](index.md). 1A and 2A were picked on 2026-12-16; the rest are defaults listed there.

## Fit for VRMS

- No new permission key, setting or cross system contract; two guide settings go.
- One comeback window for every comeback number, and the header's 365 day text goes.
- It reuses the repeat links (spec 0044), the Analytics pane and filters (spec 0043), lookup lists (spec 0016), the report model rule (spec 0041) and holds (spec 0049).
- The phone change is in VRMS's own screens of the shared app; VMMS and BMS need nothing.
- It stays inside the BRD: hints from repair history, no stock levels or purchase orders.
