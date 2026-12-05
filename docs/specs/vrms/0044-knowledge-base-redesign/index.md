# 0044. Known fixes: the knowledge base redesigned as a checked fix library with versions, usage and one review queue

**Date**: 2026-12-05
**Status**: Accepted

## Summary

The knowledge base becomes **Known fixes**: the shop's own library of symptom, cause and fix, the way Identifix Direct Hit's "Confirmed Fixes" work for car shops. You find a fix by typing what the truck is doing. A fix reads like a work order: safety first, then numbered steps, then part lines. Each fix has numbered versions you can compare and restore, a review date, and **one** plain result, "88% fixed first time". The breakdown behind that number sits on a Usage tab. Editors get one **Review** list in place of Suggestions. It gathers fixes that need review (with the reason in words), mechanic suggestions, steps that mechanics keep adding on tickets, and recurring problems.

Spec 0007 built the library. This spec redesigns its pages and adds the non AI features: components and "Applies to", part lines that can fill a ticket's parts, word search with synonyms, versions and drafts, usage signals (skips, "not followed" reasons, flags), a separate right to publish, the ticket's one known fix surface, and a read only Known fixes screen in the shared phone app. Everything AI (meaning search, AI notes, AI drafts, AI flags, the note tidy) belongs to spec 0042. This spec leaves marked slots for it.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Structure

One spec in two files. This `index.md` is the build spec. [rationale.md](rationale.md) holds the context, options and reasoning. The phone part is a section here (*Phone*), built by whoever holds `welinc-mobile-vrms_vmms`.

**Build order**: this spec first, then spec 0042. 0042's migration has a later timestamp and adds nothing this spec already adds.

**Cross spec contract with spec 0042** (written here and in 0042 so neither spec builds it twice):

| Piece | Owner | The other spec |
|---|---|---|
| `KnowledgeOffer` table, its transitions and the skip rule (AC-38) | 0044 | 0042's suggestion card and typing hints write offer rows through the same shape, `offers[{ entryId, rank, source, surface }]`, with `source = AI`. 0042's own accept and used rates come from its suggestion rows, never from offers |
| `FixFeedbackReason` enum, the one reason list, and its note rule (AC-31) | 0044 | 0042's AI Flag uses the same enum and note rule, showing the AI subset |
| `KnowledgeFeedback` (Not followed, Flag on a known fix) | 0044 | 0042 keeps its own flags table for AI notes and AI guesses |
| The repeat repair link (`repair_issues.repeat_of_issue_id`, `repeat_match`), the word matcher in the save path, the history backfill, and the one "Repeat repair window" setting (`tickets.repeat_repair_days`) | 0044 (AC-49) | 0044 reads it for Fixed first time. 0042 adds only the match by meaning, which may replace a word link (0042 AC-17) |
| Search endpoint (`GET /vrms/knowledge/search`) with word ranking (AC-10 to AC-13) | 0044 | 0042 merges its meaning rank into the same endpoint when AI is usable (0042 AC-18). With AI off or paused the endpoint is word only |
| The Review list page, its type filter and its count | 0044 | 0042 adds two item types into the slot: AI flags and AI drafts (AC-28) |
| The one known fix surface on the ticket (AC-36) | 0044 | 0042 supplies its known fix base as the first match, its AI notes folded with their Flag, and the AI guess. Layout comes from the ticket page redesign boards |
| Phone | 0044 builds the read only Known fixes screens (Active fixes only). Editing stays on the web | 0042 builds its phone parity, including the read only preview of an AI draft |
| Wording | both | "Repeat repair" and "Already open". Never "comeback" or "duplicate" on screen |

## Requirements

**User stories**:
- As a mechanic, I want to type what the truck is doing and find the fix that works, so that I don't guess.
- As a mechanic, I want to say quickly why I didn't follow a fix, or flag one that is unsafe, so that a bad fix gets corrected instead of silently ignored.
- As a mechanic on the floor, I want to read the fixes for my open repairs on my phone, even with no signal.
- As a chief mechanic, I want one list of everything in the library that needs my attention, with the reason in plain words, so that I keep the library correct without hunting.
- As a chief mechanic, I want to edit a fix without changing it under the mechanics' hands, and publish it as a new version with a short note, so that every change is traceable.
- As an admin, I want a fix to fill the ticket's parts with the usual quantities and prices, so that costing a repair is quick and consistent.
- As a shop owner, I want to see whether a fix really works (first time, no repeat repair), so that the library earns trust.

**Acceptance criteria**:

*Naming and routes*

- **AC-1**: The feature is called **Known fixes** on every screen: the sidebar item (no separate short label), page titles, breadcrumbs, the phone screen, the ticket's known fix surface ("Known fix"), empty states, toasts and the permission labels in welinc-auth's VRMS catalog ("Read known fixes", "Suggest a known fix", "Write known fix drafts and work the Review list", "Publish known fixes"). Routes move to `/known-fixes`, `/known-fixes/:id`, `/known-fixes/:id/edit`, `/known-fixes/new`, `/known-fixes/review`. Every old `/knowledge-base…` path redirects (`replace`) to its new path, keeping the id and query. The sidebar children for editors are **Library** and **To review** (with the gold count, design.md *Hot counts*), as on the locked `KB-R3-Library` board. The Review page's title is "To review". The module switch `module.knowledge` keeps its key, and its label becomes "Known fixes".

*Data and migration*

- **AC-2**: One welinc-backend-vrms migration (proposed `20261206100000_known_fixes`: after `20261206000000_issue_review_marks`, before spec 0042's `20261206200000_ai_repair_suggestions`; the lead sets the final names) creates the model in *Feature design*: `KnowledgeComponent`, `KnowledgeEntryTruckModel`, `KnowledgeEntryTruck`, `KnowledgeEntryVersion`, `KnowledgeEntryDraft`, `KnowledgeOffer`, `KnowledgeFeedback`, `KnowledgeTicketChangeDecision`, `KnowledgeSynonymGroup`, the new columns on `KnowledgeEntry`, `KnowledgeEntryPart`, `RepairIssue`, `RepairIssueStep` and `RepairPart` (including the repeat repair link, AC-49), the enums, the `search_vector` column with its GIN index, and the new settings. It does not rename tables (the code keeps the `knowledge` names; only screens say Known fixes).
- **AC-3**: The migration backfills: every `ACTIVE` or `INACTIVE` entry gets `version = 1` and one `KnowledgeEntryVersion` (number 1, the full content today with each part line's id, note "First version", `publishedAt` = the entry's `updatedAt`, publisher = `updatedByEmail`). `DRAFT` entries keep `version = null`. Every part gets `quantity = 1`. `reviewBy` = `updatedAt` plus `knowledge.review_months`. Every `RepairIssue` with a `knowledgeEntryId` gets `knowledgeVersion = 1` (whether its copy still equals v1 is decided by comparing texts, AC-34, never assumed). `firstReturnedAt` is filled from the `audit_logs` review mark rows that set `NOT_FIXED` (the earliest per issue). `RepairIssueStep.originalText` stays null on old rows (AC-29). The repeat repair links of closed history are filled by the word matcher (AC-49). `search_vector` is computed for every entry.
- **AC-4**: The seed (spec 0032's realistic data) gives every system 2 to 6 components (Brakes: Brake pads, Brake drums, Air dryer, Slack adjuster, Brake chamber), sets a component on about 80% of the fixes, "Applies to" truck models on about 40% (models from the seeded fleet), 3 fixes pinned to a specific truck with custom parts (one wing van with a non standard lift pump, one of them on a truck since retired), 6 to 10 synonym groups (preno = brakes, aircon = A/C, squeal = squeak = screech, makina = engine, gulong = tire), versions 1 to 4 on the busiest fixes with real "What changed" notes, word search offers, skips, not followed reasons, reworded steps with their `originalText`, the repeat links by the word matcher, and two open flags (one Unsafe), so every screen shows real data on staging. Spec 0042's seed runs after this one and upserts its AI offer rows onto these (AC-38's rules).

*Library `/known-fixes` (the locked board `KB-R3-Library`)*

- **AC-5**: The header reads "Known fixes", with "New fix" for editors. Under it, one large search box: placeholder "What is the truck doing?", `maxLength` 100, a clear button, and the search runs 300 ms after typing stops. There are no symptom buttons or chips under it. Beside it sit the **Truck model** filter (AC-6) and the sort menu (AC-8).
- **AC-6**: Desktop (from 1024 px): a left **system rail** lists "All systems" and every active system, each with its count of fixes in the current view. Editors also get a **To look at** group in the rail: Needs review, Drafts and Inactive, each with its count. Mechanics always see Active fixes only and no To look at group. There are no component chips; the component shows on the row. The **Truck model** filter is a dropdown: "All truck models", then every make and model in the fleet (`Vehicle.make` + `Vehicle.model`, compared trimmed and lowercased, trucks that are not retired), each with its count of fixes that apply to it (AC-43: the model is listed in the fix's Applies to, a truck of that model is pinned, or the fix has no Applies to). The filter lists models only, never plates. Phone and tablet: the rail and the Truck model filter fold into one "Filters" button with a count of active filters (design.md *List rows*).
- **AC-7**: The list has three aligned columns from 1024 px: **Fix**, **Applies to**, **Fixed first time**. Each result is one row that opens the fix (at least 44 px tall, divider rows, no card per row). The Fix cell holds the fix name, the component under it, and for editors a quiet "Needs review" tag with its first reason in words ("3 repeat repairs on Elf NKR", "Often skipped on tickets"). When searching it also shows why it matched ("Matches 'pedal sinks'"), with the matched words highlighted. Applies to lists up to two models then "+N" ("Elf NKR, Elf NLR +1"), adds pinned trucks as a count, never as plates ("Elf NKR +1 truck"; pins only: "1 truck", "2 trucks"), or reads "All trucks". The quick look lists the pinned plates. Fixed first time is the headline (AC-20). A status badge shows on Draft and Inactive rows. Phone rows show the name, component and headline only.
- **AC-7a**: Each row has a **quick look** popup (on hover after 300 ms or the row's info button from 1024 px; a bottom sheet from a long press on phones): the symptom in one sentence, the typical parts in one line, the usual time ("1.5 hours", spec 0039's usual hours), and **Open fix**. It loads from the list row data, with no extra call. Keyboard: focus on the row and Space opens it, Escape closes it.
- **AC-8**: Sort menu: **Most used** (default), **Lowest fixed first time**, **Name, A to Z**, **Recently changed**. While a search is active the menu gains **Best match** and starts on it (search rank, AC-11, then Fixed first time, then uses). **Uses** are issues linked to the fix on tickets that reached `CLOSED`, counted by the ticket's `closedAt`; Most used counts the last 365 days, then name. Lowest fixed first time puts fixes with "Not enough uses yet" last. `q`, `system`, `model`, `view` (`needs-review`, `drafts`, `inactive`), `sort` and `page` live in the URL (the spec 0007 `libraryFilters.ts` pattern), 20 rows per page.
- **AC-9**: The four states: skeleton rows shaped like results; `ErrorState` "Couldn't load known fixes." with Retry; empty library (editors "No known fixes yet. Start from To review, or add one." with "Open To review" and "New fix"; mechanics "No known fixes yet."); no match ("No fix matches '…'" with the active filters as removable chips, Clear all, "Not the one? Try other words, or pick a system on the left.", and "Suggest a fix" for mechanics). When spec 0042 merges meaning into the search, the rows it found by meaning only say "Matches by meaning" in place of the matched words; with AI off nothing changes on this page.

*Search*

- **AC-10**: `KnowledgeEntry.search_vector` (a `tsvector`, a stored list of searchable words) is rewritten by the service on every create, publish, restore and component rename: weight A for the name, B for the symptoms, C for the steps, part names, part numbers, component and system names. Each text goes in twice, once through the `english` configuration (so "squealing" finds "squeal") and once through `simple` (so Taglish words such as "preno" stay whole).
- **AC-11**: The service builds the `tsquery` itself (never `websearch_to_tsquery`, which cannot hold a synonym OR per word):
  - **Words**: the text is lowercased, split on anything that is not a letter or digit, and stop words dropped. Each word becomes a group: its own `english` lexeme, its `simple` lexeme and, when it sits in a synonym group (AC-12), every word of that group (a phrase becomes `a <-> b`), all joined by `|`.
  - **Typed search** (the library, the repair form picker's search, the phone): the word groups are joined by `&` (every word must match, through any of its synonyms). The last word also matches as a prefix (`:*`) so results appear while typing.
  - **Issue text** (Best matches and the picker's matches for an issue, AC-36, AC-38): the server reads the issue's description, keeps its first 20 distinct words, and joins the groups by `|`, so a long description still finds fixes that share its main words. Ranking does the work.
  - Rank = `ts_rank_cd` on the weighted vector, normalised by length (flag 32). When full text search returns fewer than 5 rows, trigram typo matches are added below them: `word_similarity(q, name || ' ' || symptoms) >= 0.3` (the existing `KNOWLEDGE_TUNING.SEARCH_SIMILARITY`, on the existing `pg_trgm` indexes), so "brkae" finds Brakes.
  - Results return `highlight`: a `ts_headline` of the symptoms with `<mark>` around matched words, HTML escaped first.
- **AC-12**: **Synonym groups** live in Settings, Lookups, as a new "Search words" tab for holders of `lookups.manage`. Each group is 2 to 10 words or short phrases (1 to 40 characters each, compared trimmed and lowercased), and a word may sit in only one group (409 "'preno' is already in the group 'brakes, preno'."). Changes write `LookupValueChange` style history (who, when, before, after).
- **AC-13**: `GET /vrms/knowledge/search` serves the library, the ticket's Best matches, the repair form picker's search and the phone. It takes either `q` (typed search) or `issueId` without `q` (issue text mode, AC-11). It works with the AI module off. When AI is usable, spec 0042 merges its meaning rank into this same endpoint (0042 AC-18: reciprocal rank fusion, before the Applies to buckets and paging) and the answer carries `meaning: true`; otherwise `meaning: false`. Mechanics and other readers without `knowledge.edit` get Active fixes only, whatever `view` they send.

*Fix page `/known-fixes/:id` (board `KB-R2-EB-Tabs`: tabs, calm Overview)*

- **AC-14**: The header: a back link "Known fixes" (keeps the library URL), the fix name as the title, a line with "System › Component", the version ("v3, updated 12 Nov"), the suggested priority badge, and a status badge when not Active. Editors see a **Needs review** pill with its reasons in words (AC-27) when any apply. Actions: publishers get "Edit" (primary) and a `⋮` menu with Publish (a Draft), Deactivate or Reactivate, Copy link. Editors without the publish right get "Edit draft". Mechanics get "Suggest a change" and, on a linked issue's context, "Flag".
- **AC-15**: Tabs under the header: **Overview · Usage · History**. Mechanics see Overview only, with no tab bar. The open tab lives in the URL (`?tab=usage`).
- **AC-16**: **Overview**, in work order order, one column on phones: the **safety strip** (one line, warning tint, always visible when `safetyNotes` is set, full text on tap); an **Unsafe strip** above it while an Unsafe flag is open (AC-31); **Fix steps** (numbered, plain rows); **Typical parts** (rows: name, quantity, part number when set; editors also see the usual unit cost, AC-23); **What you see** (symptoms); **Applies to** (truck models, then pinned trucks as plate chips with their model, or "All trucks"; a retired pinned truck shows to editors only, as "ABC 1234, retired"). From 1024 px a right column holds the **result card** (the headline, usual hours "Usually 2.5 h, from 14 repairs", and "See details" opening Usage for editors), **Keeps coming back** and, for editors, **Recent tickets** (both from spec 0007, unchanged rules). On phones the result card follows the parts. The fix page has no AI section (spec 0042's AI notes live on the ticket, per issue).
- **AC-17**: **Usage** (editors): the headline at the top, then the breakdown in a short table, never a dotted line of counts: Suggested (offers), Picked, Skipped (the skip share), Followed (the share of uses where "Followed the known fix" was ticked), Not followed with its reasons as rows with counts, Flags with reasons, Repeat repairs (uses that came back within the window, each a link to both tickets), Returned at verify (uses with `firstReturnedAt`, out of all uses). Every row counts everything in the period, handled or not (a publish or Mark reviewed never empties Usage); only Needs review (AC-27) reads open rows. A period switch: 90 days, 12 months (default), all time. A monthly trend of uses and Fixed first time (spec 0041's chart rules). **Ticket changes** for this fix: steps added or reworded on its tickets, grouped (AC-29), with "Add to next version" and Ignore for editors.
- **AC-18**: **History** (editors): a list of versions, newest first: "v4 by Juan Dela Cruz, 3 Dec", the What changed note, and "Current" on the live one. Each row offers **View** (the version read only, laid out like Overview) and **Compare with current** (steps and parts shown added, removed and reworded; other fields as "From → To"). Publishers get **Restore**, which publishes a new version copying the chosen one, with the note "Restored from v2" (editable, required). Restore re-validates like publish (AC-26). History also lists status changes (Published, Deactivated, Reactivated) from `KnowledgeEntryChange`, and shows "4 open tickets use an older version" with links when any do.
- **AC-19**: States: a skeleton shaped like the page; the spec 0028 drawer scene "This fix isn't available." for 404 (a mechanic opening a Draft or Inactive fix also gets 404); `ErrorState` with Retry; Usage with no uses yet shows "No uses yet. This fills in as tickets link this fix."

*The headline (one plain number)*

- **AC-20**: The headline reads **"{p}% fixed first time"**, or "Not enough uses yet" when counted uses are below `knowledge.rate_min_uses` (5).
  - **Uses** are issues linked to the fix on tickets that reached `CLOSED` within the period (by `closedAt`, 12 months by default).
  - **Counted uses** leave out every use where the mechanic unticked "Followed the known fix" (`followedKnownFix = false`): the fix wasn't really tried, so it neither helps nor hurts the number. Uses where the tick is null (tickets from before spec 0007's tick) count.
  - A counted use was **fixed first time** when (1) the issue has no `firstReturnedAt` (the verifier never returned it), and (2) no later issue points to it through `repeat_of_issue_id` (AC-49: same truck, within `tickets.repeat_repair_days`).
  - **Window lag**: a use closed less than `tickets.repeat_repair_days` ago counts as fixed first time until a repeat repair links to it, so the number can drop for up to that many days after a close. Accepted: waiting out the window would hide the newest uses, and the lag is the same for every fix. The Usage tab says it under the headline ("Uses closed in the last 30 days can still turn into repeat repairs").
  - `p` = fixed first time ÷ counted uses, rounded down to a whole number. It is counted from rows on every read and never stored. The same headline shows in the library row, the result card, the ticket's known fix surface and the phone. Nowhere shows the counts in one line.
- **AC-21**: `firstReturnedAt` is set the first time a verifier marks the issue `NOT_FIXED` (`issue-reviews.ts`), in the same transaction, and never cleared.

*Parts*

- **AC-22**: Fix parts are lines: name (2 to 100), quantity (whole number 1 to 99, default 1), part number (optional, up to 60), estimated unit cost (optional, ₱0.01 to ₱999,999.99, shown to editors and cost holders only). Up to 20 lines. Each line keeps a **stable id** for its whole life: the id travels through the draft, the version snapshot and a restore, and publish **upserts** lines by id (update the kept ones, create the new ones, delete only the removed ones). It never deletes and recreates every line as today's editor does (`knowledge-entry-editor.service.ts`), so `RepairPart.knowledgeEntryPartId`, the usual cost and "Already added" survive every publish. A restore of a version holding a line deleted since then creates it again with a new id.
- **AC-23**: The **usual unit cost** of a part line is the median `RepairPart.unitCost` of the ticket parts that came from that line (`knowledgeEntryPartId`) on tickets closed in the last 12 months, when at least `knowledge.min_samples` exist. Otherwise it is the estimated unit cost. Otherwise there is none. It shows only to holders of `knowledge.edit` or `ticket.costs.edit`.
- **AC-24**: On a ticket, a linked issue's known fix surface (AC-36) offers **Add typical parts** to holders of `ticket.costs.edit` while the ticket is not Closed or Cancelled. It opens a short sheet listing the lines (ticked by default) with quantity and unit cost editable (prefilled with the usual unit cost, else empty and required). `PATCH /vrms/repairs/:id/costs` replaces the whole parts list, so confirming sends the ticket's **current** parts unchanged (each with its own `knowledgeEntryPartId`, kept) plus the new lines (each with `knowledgeEntryPartId` set), and the current labor cost unchanged, with the ticket's `updatedAt` (409 handled with `STALE_TICKET_MESSAGE`). It writes the usual cost audit row. The ordinary cost editor also sends back `knowledgeEntryPartId` for every row it loaded, so editing costs by hand never drops the link. Lines already added from the same fix part on this ticket show "Already added" and start unticked. On a **lump sum** ticket (`isLumpSum`) the sheet does not add lines: it says "This ticket's parts are one lump sum. Switch to itemized parts in Costs to add these lines." with a link to the cost editor.

*Versions and drafts*

- **AC-25**: Editing a never published fix (status `DRAFT`, `version` null) edits it in place through `PATCH /entries/:id`. Editing a published fix creates or continues its one **draft of the next version** (`KnowledgeEntryDraft`, `PUT /entries/:id/draft`); `PATCH /entries/:id` on a published fix answers 409 "This fix is published. Edit its draft." and `PATCH /entries/:id/status` changes only the status. The live fix and the copies on tickets do not change until it is published. The editor header says "Draft of v4, from v3". When a draft exists, the fix page shows editors "v4 draft by Ana Reyes, 2 h ago" with Continue and, for publishers, Discard draft (confirm).
- **AC-26**: **Publish** (needs `knowledge.publish`) takes an optional **What changed** note (up to 300). The note becomes required when the fix has an open Unsafe flag; the dialog then lists those flags with "This version fixes it" ticked. Publishing writes the draft to the live tables in one transaction: `version + 1`, a `KnowledgeEntryVersion` snapshot, `KnowledgeEntryChange` rows per changed field (spec 0007 AC-38 kept), `reviewBy` reset to now plus `knowledge.review_months`, open feedback on this fix **except Unsafe flags** marked handled ("Handled in v4"), the ticked Unsafe flags cleared with the note (an Unsafe flag left unticked stays open, with its strip), the part lines upserted by id (AC-22), the draft deleted, `search_vector` rewritten, then the ticket version rule (AC-34). Publish and restore **re-validate** the content first: a name now taken answers 409 with the field, and a system or component that has been deactivated since the draft answers 400 naming the field ("The component 'Air dryer' is no longer active. Pick another."). A stale draft (its `baseVersion` no longer current, or another editor saved it after you loaded it) returns 409 "Someone else changed this fix. Reload to see their changes." and keeps your typing.

*Needs review (worked out when shown)*

- **AC-27**: A published fix **needs review** when any of these hold, each shown as a plain reason. The **review window** starts at the later of the current version's `publishedAt` and the fix's `lastReviewedAt` (Mark reviewed, AC-28).
  - "Review date passed (1 Dec)": `reviewBy` is in the past.
  - "Fixed first time dropped to 62%": the AC-20 rate over counted uses closed inside the review window is at or below `knowledge.rate_warn_percent` (70), with at least `knowledge.rate_min_uses` of them.
  - "Mechanics often skip this fix": at least `knowledge.skip_min_offers` (5) offers resolved inside the review window, and the skip share among them is at or above `knowledge.skip_warn_percent` (50).
  - "4 said it's out of date" (the reason in words): one reason counted at least `knowledge.reason_repeat_count` (3) times across open (unhandled) Not followed and Flag rows on this fix.
  - "Applies only to retired trucks": the fix's Applies to holds pinned trucks only, and every one of them is retired (AC-43).
  - "Flagged unsafe": any open Unsafe flag. One is enough.

  These are **warnings**. A mechanic's change suggestion and a ticket change group are not Needs review reasons: they are proposals, with their own To review rows (From mechanics, Ticket changes) until someone accepts or dismisses them, and the fix page lists them for editors under the Needs review pill ("Also waiting: 1 suggested change, 1 ticket change"). Nothing is stored. The list filter and the Review count run the same query (`knowledge-review.ts`).

*Review `/known-fixes/review` (replaces Suggestions)*

- **AC-28**: One list for editors with a type filter: **All · Needs review · From mechanics · Ticket changes · Recurring problems**, plus spec 0042's two types in the slot, **AI flags** and **AI drafts** (shown only while the AI module is on). `knowledge-review.ts` takes a list of review sources; 0042 registers its two, so `/review` and `/review/count` serve them with no AI route of their own. Each row shows the type tag, the fix name or the problem, the reason in words, a count and the age ("3 d"). Unsafe items (known fix Unsafe flags and 0042's Unsafe AI flags) sort first, then by age. Selecting a row opens a side panel (a sheet on phones) with the details and its actions:
  - Needs review: Open fix, Edit, **Mark reviewed** (publishers). Mark reviewed clears the **warnings** only, in one transaction: `reviewBy` set to now plus `knowledge.review_months` (review date); `lastReviewedAt` set to now, which restarts the rate and skip windows (low fixed first time, often skipped; AC-27); open non-Unsafe Not followed and Flag rows marked handled, "Reviewed on 5 Dec" (reason counts). It never touches an Unsafe flag, a mechanic's change suggestion or a ticket change group. It writes a `KnowledgeEntryChange` row and no new version. The confirm dialog reads: "Mark 'Brake pads worn' as reviewed? This clears its warnings: review date passed, low fixed first time, often skipped, and 4 not followed reasons. Rates start counting again from today. Still waiting: 1 unsafe flag, 1 suggested change, 1 ticket change." (only the lines that apply). An open Unsafe flag keeps the fix in Needs review until it is cleared or a version fixes it (AC-32).
  - From mechanics: today's Accept, Create fix and Dismiss.
  - Ticket changes: Add to next version, Ignore.
  - Recurring problems: today's Create fix and Dismiss, showing the chief checked "What fixed it" text (spec 0042's tidy rule) where it exists.
  - Unsafe flag: Open fix, Edit, Clear flag (a written reason, 10 to 300, required).
  - AI flags and AI drafts: the panel and actions spec 0042 defines (Keep showing or Hide; open the draft in the editor).
- **AC-29**: **Ticket changes** groups steps on issues linked to the fix by their normalised text (trimmed, lowercased, inner spaces collapsed), across tickets:
  - **Added**: `RepairIssueStep.origin = ADDED`, grouped by the new text. "Added on 6 tickets: Check air dryer purge valve".
  - **Reworded**: a copied step with `editedAt` set, grouped by (original text, new text). `RepairIssueStep.originalText` (new column) is set to the step's text on its **first** edit and never changed again; the ticket's Edit steps (spec 0023) writes it. "Reworded on 4 tickets: 'Torque to 450 Nm' (was 'Torque to spec')". Rows edited before this spec have no `originalText`: they group by the new text alone and show no "was".
  - A group enters Review at `knowledge.reason_repeat_count` tickets, and its row stays on Usage below that. **Add to next version** opens the fix's draft (creating one from the live version if needed) with the step highlighted: an Added group is appended at the end; a Reworded group **replaces** the step whose normalised text equals its original text (when none matches, or the group has no original, it is appended and the editor says "Couldn't find the step it rewords. Added at the end."). **Ignore** records a `KnowledgeTicketChangeDecision`. A decided group never returns to Review, while new tickets with the same text add to its count on Usage.
- **AC-30**: The sidebar To review count is the number of rows under All (spec 0042's types included while the AI module is on), except Recurring problems (its grouping query is too heavy for every page load; spec 0007 AC-36 kept). It is gold when above 0, and `/vrms/nav/counts` serves it as `knowledgeReview`, replacing `suggestions`.

*Flags, Unsafe and not followed*

- **AC-31**: **Flag** (anyone with `knowledge.suggest`, on the fix page, the ticket's known fix surface and the phone): a reason from the one list, plus a note (optional; 5 to 300 characters when given; required for Other). **The one list** (`FixFeedbackReason`, shared with spec 0042) and the subset each surface shows:

  | Reason (enum) | Label | Known fix Flag and Not followed | AI Flag (spec 0042) |
  |---|---|---|---|
  | `WRONG_PROBLEM` | Wrong problem | yes | yes |
  | `STEPS_DIDNT_FIT` | Steps didn't fit | yes | no |
  | `STEP_MISSING` | Step missing | yes | no |
  | `WRONG_PARTS` | Wrong parts | yes | yes |
  | `TOO_VAGUE` | Too vague | yes | yes |
  | `OUT_OF_DATE` | Out of date | yes | no |
  | `UNSAFE` | Unsafe | yes (Flag only; Not followed has no Unsafe) | yes |
  | `OTHER` | Other | yes | yes |

  The server refuses a reason outside the surface's subset (400). One open flag per person per fix (a second one updates the first). An open Unsafe flag shows a red strip on the fix, on every ticket's known fix surface linking it, and on the phone: "Flagged unsafe on 5 Dec: under review", with the reason and note. The fix stays visible and linkable.
- **AC-32**: Clearing an Unsafe flag (a publisher, from Review or the fix page) needs a written reason. Publishing a version that fixes it (AC-26) also clears it. Either way, the person who flagged it gets an in app notification through spec 0031: type `KNOWLEDGE_FLAG_OUTCOME`, target `KNOWLEDGE_ENTRY`. The text is "Your unsafe flag on 'Brake pads worn' was fixed in v4: {note}" or "… was cleared: {reason}".
- **AC-33**: **Not followed**: the ticket's known fix surface and the phone show "Didn't follow it? Say why" on a linked issue for the people working it. It records one `NOT_FOLLOWED` feedback row per issue (a second tap updates it) with a reason from the same list (AC-31's subset; someone who finds a fix unsafe uses Flag). Send for verification (spec 0007 AC-30, and the phone's send flow) asks the same one tap reason when "Followed the known fix" is unticked, prefilled from that row. It is optional, and `resolutions[].notFollowedReason` saves it.

*Tickets on older versions*

- **AC-34**: After a publish (or restore), every issue linked to this fix with an older `knowledgeVersion` is checked. It switches to the new version automatically only when **both** hold:
  - **Work has not started on its ticket**: the ticket is not Closed or Cancelled and its `workStartedAt` is null (spec 0018: set on the first move into In progress or Outsourced, never cleared). Once work starts, the ticket keeps the version it started with.
  - **Its checklist is untouched**: no ticked step, no `ADDED` step, and its step texts, in order, equal the step texts of the `KnowledgeEntryVersion` snapshot its `knowledgeVersion` names (so a reordered, reworded or shortened copy, or a backfilled copy that no longer matches v1, counts as touched).

  The switch happens in the same transaction: the steps are replaced, `knowledgeVersion` is set, `checklistVersion` is raised (spec 0023 lock), and the ticket Activity gets "Known fix updated to v4" (actor SYSTEM, the publisher in the note). Every other issue keeps its copy and gets AC-35's choice.
- **AC-35**: An issue on an older version that did not switch shows "Newer version v4" on its known fix surface, with **Update checklist** for the people working it (on a Closed or Cancelled ticket it shows only the note). Update checklist asks first, with spec 0023 AC-14's prompt ("Replace the checklist? 3 ticked steps will be cleared. 1 step added on this ticket will be lost."), then calls the link endpoint with `refresh: true`. The ticket detail sends `knowledgeLatestVersion` per linked issue.

*The known fix on the ticket (one surface per issue)*

- **AC-36**: The ticket detail shows **one known fix surface** per issue, shared with spec 0042: there is no second AI card. This spec fixes its behaviour and content. Its placement and look come from the **ticket page redesign boards** (being drawn now; `KB-R3-TicketPanel` is an input to them, not the final layout), so `/develop` builds it from whichever ticket board is locked.
  - **Linked issue**: the fix name (links to the fix page), "v3", the headline, the safety strip, the Unsafe strip when flagged, then the actions: Update checklist (AC-35), Add typical parts (AC-24), "Didn't follow it? Say why" (AC-33), Flag (AC-31), Change or Remove link (spec 0007 AC-29). When AI is usable, spec 0042's AI notes for this issue sit folded at the bottom, each labelled "AI note", with their own Flag.
  - **Unlinked issue**: **Best matches**, at most 3, each with its headline and **Use this fix**, plus "Search all fixes":
    - When spec 0042 holds a current **Known fix** suggestion for the issue, its base fix is match 1, with its match percentage and its AI notes folded under it. The word matches fill the remaining places, without repeating it.
    - When spec 0042's suggestion is an **AI guess**, the word matches show, and the guess sits below them labelled "AI guess, check it" (spec 0042 AC-10).
    - With AI off, paused or not ready yet, the word matches show alone: the top results of `/search` in issue text mode (AC-11, AC-13). Nothing on the surface errors because AI is missing.
  - Showing the matches writes offer rows (AC-38).
- **AC-37**: Use this fix links the fix through the existing `PATCH …/issues/:issueId/knowledge` (`ticket.work` or `ticket.administer`). It copies the live version's steps and sets `knowledgeVersion`, with the usual relink prompt when the issue already has steps. From spec 0042's match 1 it also sends that suggestion's `suggestionId` (spec 0042 AC-11); from a word match it sends none.

*Offers and skips*

- **AC-38**: Every surface that shows a ranked suggestion of fixes for a specific issue records it: the ticket's Best matches, the phone's Known fixes opened from an issue, and the repair form picker's matches. Spec 0042 does the same for its typing hints and its match 1 (`source = AI`, surfaces `AI_TYPING` and `AI_SUGGESTION`, rank 1 for the suggestion). One shape everywhere: `offers[{ entryId, rank, source, surface }]`, sent by the client when the matches are on screen through `POST /vrms/knowledge/offers` (body `{ issueId, offers[] }`), or inside the create ticket, add issue and edit issue bodies for issues not saved yet. The server stamps `entryVersion` with the live version.
  - **One row per (issue, fix)**. A second showing keeps the best (lowest) rank and the first source and surface; it never changes the outcome. The skip rule (AC-27) counts rows, whatever their source. Spec 0042's own rates never read offers (0042 AC-26).
  - **Who records**: only callers who can link a fix on that issue (`ticket.work` on a ticket they work, or `ticket.administer`) on a ticket that is not Closed or Cancelled. Anyone else viewing (an admin browsing, a viewer) writes nothing (204, no row). Rows are written only for what was shown on screen.
  - **Transitions** (each sets `resolvedAt`):

  | Event | Offer rows on that issue |
  |---|---|
  | Shown | none yet: create `PENDING`; existing: rank only |
  | The issue links fix X (Use this fix, the picker at ticket creation, a relink) | X's row → `PICKED` (from `PENDING` or `SKIPPED`); every other `PENDING` row → `SKIPPED`. A fix linked without ever being offered gets no row |
  | The link moves from X to Y, or is removed | X's `PICKED` row → `SKIPPED`; Y as above |
  | Sent for verification, or Closed by any path (status override included), with the issue unlinked | `PENDING` → `SKIPPED` |
  | Closed by any path with the issue linked | as "links fix X" for the linked fix |
  | Ticket cancelled | `PENDING` → `VOID`; `PICKED` and `SKIPPED` stay |
  | Issue deleted | its rows go with it (cascade) |

  `VOID` is final. A ticket that reopens does not reopen its rows.

*Editor `/known-fixes/new`, `/known-fixes/:id/edit`*

- **AC-39**: A full page form (React Hook Form with zod, `entryFormSchema.ts` grown) in the fix page's order: **Basics** (name; system; component, filtered by system, optional; suggested priority; estimated hours), **Safety** (safety note), **Fix steps**, **Typical parts**, **What you see** (symptoms, description template), **Applies to**, in two parts: **Truck models** (chips, picked from the fleet's make and model pairs, up to 10) and, folded under "Add specific trucks (optional)", **Specific trucks** (a plate search over trucks that are not retired, each shown as a plate chip with its model, up to 10; helper text "For a truck that differs from its model, like one with custom parts."). Pinning a truck whose model is already listed shows a quiet note, "Elf NKR already covers ABC 1234", and is allowed. Both empty means All trucks. Field limits are spec 0007 AC-18's, plus AC-22.
- **AC-40**: Steps and parts use the same rows as the ticket's Edit steps (spec 0023): borderless inline rows, a drag handle (`@dnd-kit/sortable`, keyboard reorder too), Enter adds a row below, Backspace on an empty row removes it, and pasting several lines into a row splits them into rows. Move up and Move down go.
- **AC-41**: Buttons: a new fix has "Save draft" and "Publish" (publishers only). A published fix's draft has "Save draft" and "Publish v4" (publishers only). **Preview** opens a sheet showing the mechanic's Overview of the draft. Saving sends `lastUpdatedAt`, and a 409 behaves as AC-26. Leaving with changes asks through `useLeaveGuard`. A draft is never saved field by field (the suite *Saving and drafts* rule).

*Components and Applies to*

- **AC-42**: **Components** are a new tab in Settings, Lookups (`lookups.manage`): grouped by system, each with name (2 to 50, unique per system ignoring case), active and order (drag), with history like the other lists. Deactivating a component with Active or Draft fixes is refused ("Move or clear its {n} fixes first."). Tickets, repeat alerts, due dates and reports keep using only the system.
- **AC-43**: **Applies to** lists truck models and, optionally, **pinned trucks** (specific vehicles, as in Fleetio's "specific vehicles"):
  - A **model** is a make and model pair as the fleet holds them (`Vehicle.make`, `Vehicle.model`), stored trimmed and lowercased (make empty when the truck has none).
  - A **pinned truck** is one vehicle, by id, for an odd truck such as one with custom parts. It follows the vehicle, not the plate text, so a plate correction from the VMMS sync or a move to another garage (`Vehicle.garageId`) changes nothing: the pin and its match stay.
  - **Retired** here means the VRMS copy of the truck has `isActive = false` or `deletedAt` set (spec 0029's VMMS sync, or a retirement request), the same rule as "not retired" in the Truck model filter and the picker.
  - **Matching**, when a truck is known: `/search` orders results in four buckets, **pinned to this truck, then its model listed, then neutral (no Applies to), then mismatch**, and by rank inside each bucket, before paging. A mismatch is pushed down but never hidden. The truck is known from `issueId` (its ticket's vehicle) or from `vehicleId` (the new ticket form, before the issue exists). A fix pinned to a truck and also listing that truck's model sorts as pinned.
  - **Library filter** (AC-6): a model keeps fixes listing it, fixes with a pinned truck of that model, and neutral fixes.
  - **Retired pinned truck**: the pin stays, so the fix's history and versions stay true, but it never matches, is shown only to editors ("ABC 1234, retired"; the editor lets them remove it), and is left out of the row label and the phone. A fix whose Applies to holds only retired pins is not neutral: it is a mismatch for every truck and shows "Applies only to retired trucks" in Needs review (AC-27). If the truck comes back (active again), its pin works again. Retiring a truck changes no fix row; everything above is worked out on read.
  - Publish and restore keep a retired pin and never fail on it (AC-26); the picker only offers trucks that are not retired.

*Permissions*

- **AC-44**: welinc-auth's VRMS catalog gains `knowledge.publish` ("Publish known fixes": publish a version, restore, deactivate and reactivate, mark reviewed, clear an Unsafe flag, discard someone's draft). Its defaults are Admin and Chief mechanic on, Mechanic off. The permission sync (spec 0011) brings it to backend-vrms and web-vrms. `knowledge.edit` keeps drafts, the editor, Review, costs and the Usage and History tabs. `knowledge.publish` works only together with `knowledge.edit`: welinc-auth's catalog has no dependency rule between keys (checked in `prisma/catalog/vrms.ts`), so none is added there. Instead every publish route in backend-vrms requires **both** keys, web-vrms shows publish actions only to holders of both, and the permission's catalog description says "Needs Write known fix drafts too." Every new endpoint answers 403 for a missing key.

*Phone (shared app `welinc-mobile-vrms_vmms`, the phone board when drawn, spec 0035's app patterns)*

- **AC-45**: A **Known fixes** screen, reached from the Repairs tab's search and from a linked or unlinked issue on a ticket. It offers search (AC-13, online), system chips, and rows with the name, component and headline. It lists **Active fixes only**, for every role (no Drafts, Inactive or Needs review on the phone).
- **AC-46**: The fix screen shows the safety strip, the Unsafe strip, the steps, the part lines (no costs), What you see, Applies to and the headline. Applies to reads as one short line, models first, then pinned trucks that are not retired as plate chips ("Elf NKR, Forward FRR · ABC 1234"), or "All trucks". When the screen is opened from an issue whose truck is pinned, a quiet line says "Made for this truck". Its actions: **Use this fix** (opened from an unlinked issue, needs a connection, AC-37; offline the button reads "Needs a connection"), "Didn't follow it? Say why" and **Flag** (both queued through the outbox as the new kinds `knowledge.not_followed` and `knowledge.flag`, child 0001's retry and 409 rules), and "Suggest a change" (the existing `knowledge.suggestion` kind). **Editing stays on the web**: the phone has no known fix editor, no draft and no publish.
- **AC-47**: Fixes linked to issues on my open tickets are cached with the ticket (the next cache version) and readable offline, including "v3" and the headline as last fetched with "As of {time}". Others show "Needs a connection" offline. This spec builds nothing for AI on the phone. Spec 0042 builds its own phone parity (its card on the issue screen, Flag, the tidy pick, the AI flags review and the **read only preview of an AI draft**, 0042 AC-31 to AC-34); this spec only leaves a marked place for the issue screen's AI notes and a To review entry point.

*Repeat repair link (built here, works with AI off; spec 0042 adds the match by meaning)*

- **AC-49**: Each issue may point to an earlier issue it repeats: `repair_issues.repeat_of_issue_id` (self FK, set null) and `repeat_match` (float, null for a word match). The window is the one shared setting `tickets.repeat_repair_days` (Tickets group, works with every module off). This spec builds the **word matcher** and runs it in the save path, always (whatever the AI state):
  - **Candidates**: issues on the **same vehicle**, on a ticket that reached `CLOSED` within the window before this issue's `createdAt`, never on this issue's own ticket.
  - **Match**: first a candidate linked to the same known fix as this issue; else a candidate in the same category whose description has `similarity()` with this one at or above `KNOWLEDGE_TUNING.GROUP_SIMILARITY` (0.4). Among several, the one whose ticket closed most recently wins, then the higher similarity.
  - **When it runs**: on issue create, on a description edit, and on a link change (link, relink, unlink), including on Closed tickets (a link set on a closed issue still matters for the headline). It replaces or clears the earlier word link. A link set by meaning (`repeat_match` not null, spec 0042) is left alone by a description edit; spec 0042's job re-checks it.
  - **Backfill**: the migration and the seed run the matcher over closed history in `createdAt` order, so the headline counts past repeats.
  - The issue row shows a "Repeat repair" badge linking the earlier ticket, and the verifier sees it at sign off (spec 0042 AC-17 shows the same link).

*Quality*

- **AC-48**: Lint, typecheck and build pass in the touched repos (welinc-backend-vrms, welinc-web-vrms, welinc-auth, welinc-mobile-vrms_vmms). Jest covers the headline (AC-20, with `firstReturnedAt`, the repeat link and the not followed exclusion), the word repeat matcher (AC-49), the Needs review rules and Mark reviewed (AC-27, AC-28), the offer transitions (AC-38), the stable part line ids (AC-22), the version switch (AC-34), publish and restore (AC-26, AC-18), ticket change grouping (AC-29), synonyms and search ranking with the four Applies to buckets and retired pins (AC-11, AC-43) and the new permission checks (AC-44). The UI checks (axe at 375 and 1280 px, `/check verify`, `/test`) wait for lock in, per the team rule.

## Decision

**Chosen option**: Option 2: Redesign in place on spec 0007's tables, adding versions, usage signals and one Review list (rationale.md).

Keep spec 0007's relational library as the live source for the picker, ticket and search. Add version snapshots and a server draft beside it, count every rate from rows when shown, and redo the pages from the locked boards under the name Known fixes.

**Implementation skills**: `nestjs-best-practices` (`kadajett/agent-nestjs-skills`, `.claude/skills/nestjs-best-practices/`) · `prisma-client-api` (`prisma/skills`, `.claude/skills/prisma-client-api/`) · `prisma-cli` (`prisma/skills`, `.claude/skills/prisma-cli/`) · `react-hook-form` (`.claude/skills/react-hook-form/`) · `web-dnd-dnd-kit` (`.claude/skills/web-dnd-dnd-kit/`) · `shadcn` (`shadcn-ui/ui`, `.claude/skills/shadcn/`) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`) · `ask-sonner` (`.claude/skills/ask-sonner/`)

## Feature design

**Repos touched**: welinc-backend-vrms (`src/modules/knowledge/`, `src/modules/vrms/` for the ticket, costs, issue reviews, nav counts and send flow, `src/settings/catalog.ts`, schema, one migration, seed), welinc-web-vrms (`src/features/knowledge-base/` renamed in place to Known fixes screens, `src/features/repair/` panel and send dialog, `src/features/settings/` Lookups tabs, routes and nav), welinc-auth (one catalog key and labels in `prisma/catalog/vrms.ts`, no schema change), welinc-mobile-vrms_vmms (the Known fixes screens, two outbox kinds, the cache version).

### Data model sketch (Prisma, welinc-backend-vrms)

```prisma
enum OfferSource { WORD_SEARCH AI }
enum OfferSurface { TICKET_PANEL REPAIR_FORM PHONE AI_SUGGESTION AI_TYPING }
enum OfferOutcome { PENDING PICKED SKIPPED VOID }
enum FeedbackKind { NOT_FOLLOWED FLAG }
enum FixFeedbackReason { WRONG_PROBLEM STEPS_DIDNT_FIT STEP_MISSING WRONG_PARTS TOO_VAGUE OUT_OF_DATE UNSAFE OTHER } // shared with spec 0042
enum TicketChangeDecision { ADDED_TO_DRAFT IGNORED }

model KnowledgeComponent {            // Settings, Lookups, "Components"
  id         String  @id @default(uuid()) @db.Uuid
  categoryId String  @map("category_id") @db.Uuid      // the system
  name       String  @db.VarChar(50)
  nameKey    String  @map("name_key") @db.VarChar(50)  // trim + lowercase
  isActive   Boolean @default(true) @map("is_active")
  sortOrder  Int     @default(0) @map("sort_order")
  createdAt, updatedAt
  @@unique([categoryId, nameKey])
}

model KnowledgeEntry {                 // added fields only
  componentId    String?   @map("component_id") @db.Uuid      // must belong to categoryId
  version        Int?                                       // null until first publish
  reviewBy       DateTime? @map("review_by") @db.Timestamptz(6)
  lastReviewedAt DateTime? @map("last_reviewed_at") @db.Timestamptz(6) // Mark reviewed (AC-28); starts the review window (AC-27)
  searchVector   Unsupported("tsvector")? @map("search_vector") // GIN index in the migration SQL
}

model KnowledgeEntryTruckModel {       // Applies to: truck models (AC-43), up to 10 per fix
  entryId   String @db.Uuid               // cascade
  makeKey   String @map("make_key") @db.VarChar(100)   // trimmed, lowercased, '' when the truck has no make
  modelKey  String @map("model_key") @db.VarChar(100)  // trimmed, lowercased
  label     String @db.VarChar(201)       // "Isuzu Elf NKR" as picked, for display
  @@id([entryId, makeKey, modelKey])
  @@index([makeKey, modelKey])
}

model KnowledgeEntryTruck {            // Applies to: pinned trucks (AC-43), up to 10 per fix
  entryId   String @map("entry_id") @db.Uuid    // cascade
  vehicleId String @map("vehicle_id") @db.Uuid  // Vehicle, restrict (vehicles are retired, never deleted)
  @@id([entryId, vehicleId])
  @@index([vehicleId])
}

model KnowledgeEntryPart {             // added fields; the id is stable across drafts, versions and restores (AC-22)
  quantity          Int      @default(1)
  partNumber        String?  @map("part_number") @db.VarChar(60)
  estimatedUnitCost Decimal? @map("estimated_unit_cost") @db.Decimal(10, 2)
}

model KnowledgeEntryVersion {
  id             String   @id @default(uuid()) @db.Uuid
  entryId        String   @map("entry_id") @db.Uuid
  number         Int
  content        Json     // full snapshot: name, category, component, priority, hours, safety, symptoms, template, steps[], parts[] (each with its line id), truck models, pinned vehicle ids
  note           String?  @db.VarChar(300)
  publishedById  String?  @db.Uuid; publishedByName String? ; publishedByEmail String
  publishedAt    DateTime @default(now()) @db.Timestamptz(3)
  @@unique([entryId, number])
}

model KnowledgeEntryDraft {            // one per published fix
  entryId       String   @id @map("entry_id") @db.Uuid
  baseVersion   Int      @map("base_version")
  content       Json     // same shape as KnowledgeEntryVersion.content
  highlightStep Int?     // set by "Add to next version", cleared on save
  updatedByName String?; updatedByEmail String
  createdAt; updatedAt   // updatedAt is the 409 lock
}

model KnowledgeOffer {
  id            String       @id @default(uuid()) @db.Uuid
  repairIssueId String       @db.Uuid   // cascade with the issue
  entryId       String       @db.Uuid
  entryVersion  Int?                    // live version when shown
  source        OfferSource
  surface       OfferSurface
  rank          Int                     // 1 = top
  outcome       OfferOutcome @default(PENDING)
  shownById     String?      @db.Uuid
  shownAt       DateTime     @default(now())
  resolvedAt    DateTime?               // set on every transition (AC-38)
  @@unique([repairIssueId, entryId])      // one row per (issue, fix); first source and surface kept
  @@index([entryId, outcome, resolvedAt])
}

model KnowledgeFeedback {
  id            String            @id @default(uuid()) @db.Uuid
  entryId       String            @db.Uuid
  entryVersion  Int
  repairIssueId String?           @db.Uuid   // set for NOT_FOLLOWED and for flags raised from a ticket; SetNull
  kind          FeedbackKind
  reason        FixFeedbackReason
  note          String?           @db.VarChar(300)
  createdById   String            @db.Uuid; createdByName String?; createdByEmail String
  createdAt     DateTime          @default(now())
  handledAt     DateTime?                    // publish of a newer version (not Unsafe unless ticked), Mark reviewed (not Unsafe), or Clear (Unsafe)
  handledById   String?           @db.Uuid; handledByName String?
  handledNote   String?           @db.VarChar(300)  // required to clear UNSAFE
  // partial unique indexes in SQL: one NOT_FOLLOWED per issue; one open FLAG per (entry, createdById)
  @@index([entryId, handledAt])
}

model KnowledgeTicketChangeDecision {
  id        String @id @default(uuid()) @db.Uuid
  entryId   String @db.Uuid
  textKey   String @db.Char(64)        // SHA 256 of the normalised new text (ADDED), or of "original → new" (REWORDED)
  kind      String @db.VarChar(10)     // ADDED or REWORDED
  label     String @db.VarChar(400)    // the group's text as shown, for the decision list
  decision  TicketChangeDecision
  decidedByName String?; decidedByEmail String; decidedAt DateTime @default(now())
  @@unique([entryId, kind, textKey])
}

model KnowledgeSynonymGroup {
  id        String   @id @default(uuid()) @db.Uuid
  words     String[]                  // normalised, 2 to 10; uniqueness of each word checked by the service under a lock
  createdByEmail String; updatedByEmail String; createdAt; updatedAt
}

model RepairIssue {                    // added
  knowledgeVersion Int?      @map("knowledge_version")        // the version its steps were copied from
  firstReturnedAt  DateTime? @map("first_returned_at") @db.Timestamptz(6)
  repeatOfIssueId  String?   @map("repeat_of_issue_id") @db.Uuid  // AC-49; self relation, SetNull; index
  repeatMatch      Float?    @map("repeat_match")                 // null = word match (AC-49); set by spec 0042's meaning match
}

model RepairIssueStep {                // added
  originalText String? @map("original_text") @db.VarChar(500) // set on the first edit of a copied step, never changed (AC-29)
}

model RepairPart {                     // added
  knowledgeEntryPartId String? @map("knowledge_entry_part_id") @db.Uuid // SetNull when the part line is removed
}
```

**Settings** (`src/settings/catalog.ts`, group "Known fixes"):

| Key | Label | Default | Range |
|---|---|---|---|
| `knowledge.review_months` | Review every | 6 months | 1 to 36 |
| `knowledge.rate_min_uses` | Uses before Fixed first time shows | 5 | 3 to 50 |
| `knowledge.rate_warn_percent` | Needs review when Fixed first time is at or below | 70% | 10 to 99 |
| `knowledge.skip_min_offers` | Suggestions before the skip rule counts | 5 | 3 to 50 |
| `knowledge.skip_warn_percent` | Needs review when skipped at least | 50% | 10 to 100 |
| `knowledge.reason_repeat_count` | Same reason or ticket change before review | 3 | 2 to 20 |

One more setting in the **Tickets** group (no module, works with AI off), shared with spec 0042:

| Key | Label | Default | Range |
|---|---|---|---|
| `tickets.repeat_repair_days` | Repeat repair window | 30 days | 7 to 180 |

The existing `knowledge.repeat_window_days` (365, "Keeps coming back") is relabelled "Keeps coming back window" so it can't be confused with it.

### State transitions

- Fix: `DRAFT` (never published, `version` null) → Publish → `ACTIVE` v1. `ACTIVE` ⇄ `INACTIVE` (Deactivate, Reactivate; no new version). An Active or Inactive fix may hold one draft of the next version: Save draft (any editor), Publish (publisher: version + 1), Discard (publisher or the draft's author). Restore publishes version + 1 copying an old snapshot.
- Offer: `PENDING` → `PICKED` | `SKIPPED` | `VOID`; `SKIPPED` → `PICKED` when the fix is linked later; `PICKED` → `SKIPPED` when the link moves or is removed. `VOID` is final (AC-38's table).
- Feedback: open (`handledAt` null) → handled. Non Unsafe rows: by a publish or Mark reviewed. Unsafe flags: only by Clear with a reason, or a publish that ticks "This version fixes it". A handled row never reopens; a new tap makes a new row.
- Ticket issue copy: on version N → automatic switch to the new version only before work starts and when untouched (AC-34), otherwise Update checklist (AC-35).

### API surface (all under `/vrms/knowledge` unless noted; `knowledge` module switch applies)

| Endpoint | Method | Key inputs | Key outputs | Permission | Key errors |
|---|---|---|---|---|---|
| `/search` | GET | `q` (1 to 100) or `issueId` alone (issue text mode, AC-11), `system?`, `model?` (make and model), `view?` (editors), `issueId?` or `vehicleId?` (Applies to buckets, AC-43), `sort?`, `limit` (≤ 20), `page` | rows: id, name, system, component, Applies to labels, `highlight`, `matchedBy` (`WORDS` or `MEANING`, spec 0042), headline, usual hours, symptom sentence and part names (quick look), first Needs review reason (editors); `meaning` | knowledge.view | 400 |
| `/entries` | GET | as today plus `model`, `view`, `sort` (`used`, `lowest_rate`, `name`, `updated`) | rows as `/search` without highlight; rail counts per system and per To look at item; Truck model list with counts | knowledge.view | 400 |
| `/entries/:id` | GET | `period?` (90d, 12m, all) | live fix, `version`, `draft` summary (editors), headline, usual hours, part usual costs (cost holders), needsReview reasons (editors), keeps coming back, recent tickets (editors), open Unsafe flag | knowledge.view | 404 |
| `/entries/:id/usage` | GET | `period` | breakdown (AC-17), monthly trend, ticket change groups | knowledge.edit | 404 |
| `/entries/:id/versions` | GET | none | versions list, status changes, open tickets on older versions | knowledge.edit | 404 |
| `/entries/:id/versions/:number` | GET | `compare=current?` | snapshot, plus the diff when asked | knowledge.edit | 404 |
| `/entries` | POST | entry fields (AC-39, AC-22), `publish` boolean, `linkIssueIds?` (spec 0007) | the fix | knowledge.edit (publish true needs knowledge.publish) | 400, 403, 409 name |
| `/entries/:id` | PATCH | fields, `lastUpdatedAt` | DRAFT fix: edits in place | knowledge.edit | 400, 409 stale, 409 published (use the draft) |
| `/entries/:id/draft` | PUT | content, `baseVersion`, `lastUpdatedAt?` | the draft | knowledge.edit | 400, 409 stale |
| `/entries/:id/draft` | DELETE | none | 204 | knowledge.publish, or the draft's author | 404 |
| `/entries/:id/publish` | POST | `note?`, `fixesFlagIds[]`, `lastUpdatedAt` (of the draft or DRAFT fix) | the fix with its new version; `switchedIssues` count | knowledge.edit + knowledge.publish | 400 note required, 400 inactive system or component, 409 name taken, 409 stale |
| `/entries/:id/restore` | POST | `number`, `note` | the fix with its new version | knowledge.edit + knowledge.publish | 404, 400 and 409 as publish, 409 (draft exists: discard first) |
| `/entries/:id/status` | PATCH | status only | as today | knowledge.edit + knowledge.publish | 400, 409 |
| `/entries/:id/reviewed` | POST | `lastUpdatedAt` | `reviewBy`, `lastReviewedAt`, what was cleared (AC-28) | knowledge.edit + knowledge.publish | 409 |
| `/offers` | POST | `issueId`, `offers[{ entryId, rank, source, surface }]` (1 to 5) | 204 (no row when the caller can't link on that issue, AC-38) | knowledge.view + ticket read | 404 |
| `/feedback` | POST | `entryId`, `kind`, `reason` (AC-31 subset), `note?`, `issueId?` | the row (upserted per AC-31, AC-33) | knowledge.suggest (NOT_FOLLOWED also needs ticket.work on the issue) | 400 |
| `/feedback/:id/clear` | POST | `note` (10 to 300) | handled row (UNSAFE flags only; others are handled by publish or Mark reviewed) | knowledge.edit + knowledge.publish | 400 |
| `/review` | GET | `type?`, `page` | rows (AC-28) from every registered source, spec 0042's included: type, entry, reason text, count, age, payload for the panel | knowledge.edit | none |
| `/review/count` | GET | none | `{ count }` | knowledge.edit | none |
| `/ticket-changes/decide` | POST | `entryId`, `kind`, `textKey`, `decision` | the decision; for ADDED_TO_DRAFT the draft | knowledge.edit | 409 decided |
| `/components` | GET, POST, PATCH `:id` | name, categoryId, isActive, sortOrder, `lastUpdatedAt` | rows | config.read / lookups.manage | 400 in use, 409 |
| `/synonyms` | GET, POST, PATCH `:id`, DELETE `:id` | `words[]` | groups | config.read / lookups.manage | 409 word taken |
| `/vrms/repairs/:id/issues/:issueId/knowledge` | PATCH | today's body plus `refresh?: true` | ticket | ticket.work, ticket.administer | 409 stale |
| `/vrms/repairs` (create), `/vrms/repairs/:id/issues` (add), `/vrms/repairs/:id/issues/:issueId` (edit) | POST, POST, PATCH | issues gain `offers?[{ entryId, rank, source, surface }]` (5 at most per issue); create also takes the ticket's `vehicleId` for the Applies to buckets | as today | as today | 400 |
| `/vrms/repairs/:id/status` | PATCH | `resolutions[]` gain `notFollowedReason?` | as today; closing resolves offers (AC-38) | as today | 400 |
| `/vrms/repairs/:id/costs` | PATCH | the whole parts list as today; each part gains `knowledgeEntryPartId?` | as today | ticket.costs.edit | 400 part not on this ticket's linked fixes |
| `/vrms/repairs/:id` | GET | none | linked issues add `knowledgeVersion`, `knowledgeLatestVersion`, `knowledgeHeadline`, `knowledgeUnsafe`; every issue adds `repeatOf` (issue, ticket, repair number, closedAt, days) | as today | as today |
| `/vrms/nav/counts` | GET | none | `knowledgeReview` replaces `suggestions` | as today | none |

The old `/suggestions*` routes stay and are used inside Review. `/suggestions/count` is removed after web-vrms moves to `/review/count` in the same release.

### Value sourcing

| Action | Value | Source |
|---|---|---|
| Uses, Most used | count | `repair_issues` linked to the fix on tickets with status `CLOSED`, by the ticket's `closed_at` (period, or 365 days for Most used) |
| Headline | counted uses, fixed first time, `p` | uses minus `followed_known_fix = false`; `first_returned_at`; `repeat_of_issue_id` (AC-49); `knowledge.rate_min_uses` |
| Usual hours | median hours | spec 0007 and spec 0039 AC-26's `stats.typicalHours` (unchanged) |
| Usual unit cost | median | `repair_parts.unit_cost` where `knowledge_entry_part_id` = line, on tickets closed in 12 months, else `estimated_unit_cost` (AC-23) |
| Review window start | date | later of the current `KnowledgeEntryVersion.published_at` and `knowledge_entries.last_reviewed_at` |
| Skip share (Needs review) | skipped / (picked + skipped) | `knowledge_offers` resolved since the review window start |
| Skip share (Usage) | skipped / (picked + skipped) | `knowledge_offers` resolved in the period |
| Followed share | ticked / resolved uses | `repair_issues.followed_known_fix` (spec 0007) |
| Reason counts (Usage) | per reason | every `knowledge_feedback` row created in the period, handled or not |
| Reason counts (Needs review) | per reason | `knowledge_feedback` where `handled_at` is null |
| Needs review reasons | text and date | AC-27 warning rules over the above, `review_by`, open Unsafe flags, retired pins |
| "Also waiting" on the fix page | counts | open `knowledge_suggestions` of kind `CHANGE`; ticket change groups at the threshold minus decisions |
| Truck model filter | make and model pairs, counts | distinct trimmed, lowercased `vehicles.make`, `vehicles.model` of trucks not retired; fixes matching or neutral per AC-43 |
| Repeat repair badge | earlier ticket, days | `repeat_of_issue_id`, then its ticket `repair_number` and `closed_at` |
| "v3, updated 12 Nov" | number, date | `knowledge_entries.version`, the current `KnowledgeEntryVersion.publishedAt` |
| "v4 draft by Ana, 2 h ago" | author, time | `knowledge_entry_drafts.updated_by_name`, `updated_at` |
| Open tickets on older versions | count, links | `repair_issues.knowledge_version` < live version, ticket status not CLOSED or CANCELLED |
| Applies to buckets | the truck's id, make and model | the ticket's `Vehicle` (via `issueId`), or the `vehicleId` sent by the new ticket form; pins from `knowledge_entry_trucks` joined to `vehicles` where `is_active` and `deleted_at` is null |
| "Elf NKR +1 truck" | models, pin count | `knowledge_entry_truck_models.label`; count of pins whose truck is not retired |
| Flag outcome notice | recipient, text | `knowledge_feedback.created_by_id`, the publish note or clear note |
| "As of {time}" on the phone | time | the phone cache row's fetch time |

### Key invariants

- The live tables always equal the latest `KnowledgeEntryVersion` of an Active or Inactive fix. Publish and restore write both in one transaction.
- Version numbers per fix are 1, 2, 3… with no gaps, and a version row is never updated or deleted.
- At most one draft per fix. A ticket copy never changes except through AC-34's switch (before work starts, untouched), Update checklist, or relink.
- A part line's id never changes while the line exists (AC-22).
- At most one offer row per (issue, fix), and a repeat link points only to an issue on the same vehicle whose ticket closed within the window before this issue was created.
- Rates and reasons are never stored. Only facts are: offers, feedback, `first_returned_at`, versions.
- A component always belongs to the fix's system (checked on every write).
- One synonym word, one group.

### Security model

Readers (`knowledge.view`) see Active fixes, steps, parts without costs, the headline, Applies to and open Unsafe strips. Editors (`knowledge.edit`) also see Drafts, Inactive fixes, costs, Usage, History and Review, and save drafts. Publishers (`knowledge.publish`) change what is live. Cost fields appear only for `knowledge.edit` or `ticket.costs.edit`, enforced in the response mapper, not only hidden in the UI. Feedback and offers are tied to a ticket the caller can see (`ticket.view` rules, a mechanic only on assigned tickets). The flagger's notification never includes costs. No personal data beyond names and emails already in audit rows.

### UI (for the boards and `/develop`)

Build from the boards in `/Users/sam/Documents/welinc-worktrees/design/boards/`. Library: **`KB-R3-Library`** (locked: system rail with To look at, the "What is the truck doing?" search, the Truck model filter, the sort menu, three columns, the quick look popup with symptom, parts and time; no component chips, no symptom buttons). Fix page: `KB-R2-EB-Tabs`. The known fix on the ticket: the **ticket page redesign boards** (being drawn now; `KB-R3-TicketPanel` is their input), so AC-36 fixes behaviour only. The rules below hold whatever those boards settle:

- Calm management screen (root `design.md`, `docs/context/vrms/design.md`). Colour only for status, priority, safety and the Unsafe strip. Divider rows, no card per row, no boxes inside boxes.
- **One headline number** wherever a fix appears. Breakdowns live only on Usage.
- Needs review reasons are sentences, never codes or icons alone.
- Tabs follow the suite tab style. The Review side panel follows spec 0016's side sheet, and is a bottom sheet on phones.
- Every screen has the four states (AC-9, AC-19, To review "Nothing needs review. The library is up to date.").
- Phone screens follow the app's modern patterns (spec 0035 child 0002): little text per row, native sheets for Flag and the reason picker, a haptic on Use this fix.

### Critical test scenarios

- Happy path: search "preno squeal", find Brake pads worn (synonym and stemming), Use this fix on the ticket's known fix surface, close the ticket with no return: the headline counts a success. Verifies **AC-11**, **AC-20**, **AC-37**, **AC-38**.
- Repeat repair: the same truck comes back within the window with the same linked fix, and the word matcher links the new issue to the old one, with AI off: the headline drops. A use where "Followed the known fix" was unticked changes neither count. Verifies **AC-20**, **AC-49**.
- Versions: an editor saves a draft, a second editor's save on a stale draft gets 409, a publisher publishes v4. An untouched ticket not yet started switches with an Activity row; an untouched ticket already In progress, and a ticket whose steps were reordered, show "Newer version v4". The fix's part line ids are unchanged, and a ticket part added from v3 still shows "Already added". Verifies **AC-22**, **AC-25**, **AC-26**, **AC-34**, **AC-35**.
- Mark reviewed: a fix with a passed review date, two open "Out of date" rows, a skip share of 60%, one open Unsafe flag, one open change suggestion and one ticket change group. Mark reviewed handles the two rows, restarts the windows and leaves Needs review showing only "Flagged unsafe"; the suggestion and the ticket change stay as their own To review rows. Usage still counts the two rows. Verifies **AC-17**, **AC-27**, **AC-28**.
- Offers: a word match shown, then skipped at send for verification, then linked after a send back: the row ends `PICKED`. An admin only viewing the ticket writes no row. Verifies **AC-38**.
- Unsafe: a mechanic flags Unsafe offline (outbox). The strip shows on the fix and tickets, Review lists it first. Clearing without a reason gets 400, and clearing with one notifies the mechanic. Verifies **AC-31**, **AC-32**, **AC-46**.
- Skips: five offers, three skipped since v3: the fix needs review with "Mechanics often skip this fix". Publishing v4 resets the count. Verifies **AC-27**, **AC-38**.
- Permission: a custom role with `knowledge.edit` only can save a draft, and gets 403 on publish, restore and clear Unsafe. A mechanic gets 403 on `/review`. Verifies **AC-44**.

## Build plan

Row 15's approach is Facade (UI first on today's data). This feature still needs a migration, so the plan leads with the screens on spec 0007's data, then thickens each part end to end.

1. **Rename and routes on today's data**: Known fixes labels, `/known-fixes` routes and redirects, sidebar Library and Review, catalog labels in welinc-auth (text only). Satisfies **AC-1**.
2. **Library and fix page shells (Facade)** from `KB-R3-Library` and `KB-R2-EB-Tabs` on today's API: rail, rows, the search box (today's search), the quick look, the tabs with Overview filled from today's fields, the four states. Satisfies **AC-5**, **AC-6**, **AC-7**, **AC-7a**, **AC-9**, **AC-14**, **AC-15**, **AC-16**, **AC-19**.
3. **Migration and seed**: the whole data model (the repeat link columns included), backfill, settings, `firstReturnedAt` writing in `issue-reviews.ts`, `originalText` writing in Edit steps, the seed additions. Satisfies **AC-2**, **AC-3**, **AC-4**, **AC-21**.
4. **Components, Applies to, synonyms**: Lookups tabs, entry fields, the truck model picker. Satisfies **AC-12**, **AC-42**, **AC-43**.
5. **Search**: `search_vector` writing, the hand built `tsquery`, the `/search` endpoint in both modes, ranking, buckets, highlight, wired into the library, repair form picker and ticket. Satisfies **AC-8**, **AC-10**, **AC-11**, **AC-13**.
6. **Editor, drafts, versions**: drag rows, part lines with stable ids, Preview, the draft endpoints, publish and restore with re-validation, History with compare. Satisfies **AC-18**, **AC-22**, **AC-25**, **AC-26**, **AC-39**, **AC-40**, **AC-41**.
7. **Permission split**: `knowledge.publish` in welinc-auth's catalog, sync, both-key guards, web gating. Satisfies **AC-44**.
8. **Repeat link, usage signals and the headline**: the word repeat matcher and its backfill, offers (endpoint, create, add and edit bodies, transitions), feedback, Not followed in the send dialog, the headline everywhere, Usage tab. Satisfies **AC-17**, **AC-20**, **AC-31**, **AC-33**, **AC-38**, **AC-49**.
9. **Review and Needs review**: `knowledge-review.ts` with its source list, the To review page with the side panel, Mark reviewed, ticket change groups and decisions, Unsafe clearing and its notification, nav count. Satisfies **AC-27**, **AC-28**, **AC-29**, **AC-30**, **AC-32**.
10. **The known fix on the ticket and parts**: the one surface per issue (layout from the locked ticket page board; until it is locked, inside the issue row), Best matches, Use this fix, Add typical parts, the version switch and Update checklist. Satisfies **AC-23**, **AC-24**, **AC-34**, **AC-35**, **AC-36**, **AC-37**.
11. **Phone**: Known fixes screens (Active only, read only), the two outbox kinds, the cache version, the two marked places for spec 0042. Satisfies **AC-45**, **AC-46**, **AC-47**.
12. **Sweep**: backend tests, lint, typecheck and build in every touched repo. UI verify and tests wait for lock in. Satisfies **AC-48**.

## Migration plan

**Strategy**: one additive migration (new tables, nullable columns, defaults), deployed with the backend before the web release that uses it.
**Phases**:
1. Migration plus backfill (AC-3). Old screens keep working: every new column is nullable or defaulted, and the old routes still answer.
2. Backend release with the new endpoints, while the old `/suggestions/count` stays.
3. Web release (Known fixes screens, redirects). Then remove `/suggestions/count`.
4. welinc-auth catalog key (sync adds it with the defaults). Until it lands, backend-vrms treats `knowledge.publish` as held by every `knowledge.edit` holder (a one line fallback in the permission check, removed in task 7).
5. Spec 0042's migration and release follow this one (build order in *Structure*).
6. Phone release (new APK per spec 0035's release rule).

**Rollback**: the web can be redeployed to the previous build (the old routes are only redirected, never removed in the backend). The migration is additive, so the previous backend still runs on the new schema.
**Risks**: the backfill of `firstReturnedAt` from audit JSON may miss rows written before spec 0035 child 0002 (those issues count as never returned, which errs toward a higher headline for old data). A publish on a heavily used fix updates many untouched tickets in one transaction (fine at our volume of hundreds of open tickets).

## Consequences

**Positive**:
- The library becomes a trusted, checked source with a clear audit story (versions, notes, who published).
- Mechanics' silent avoidance (skips, not followed, flags) reaches the chief as plain reasons.
- Part lines connect the library to costing, and the ticket's known fix surface puts the fix next to the work.
- Search works in Taglish with typos, without AI.

**Negative / tradeoffs**:
- Nine new tables and a heavier publish transaction. More to test.
- Rates computed on read cost a few aggregate queries per page (acceptable at hundreds of fixes; an index on `knowledge_offers(entry_id, outcome, resolved_at)` and `knowledge_feedback(entry_id, handled_at)` keeps them cheap).
- Words that only spec 0042's meaning search would catch stay unfound with AI off.
- Two kinds of "draft" exist: a never published fix and a draft of the next version. The UI words them differently ("Draft", "v4 draft").

**Neutral**:
- Table and code names keep `knowledge`, only the screens say Known fixes.
- `knowledge.repeat_window_days` is relabelled. Spec 0007's Keeps coming back rule is unchanged.
- Jira and the docs rename to Known fixes (the lead's PM list).

## Follow-up

- [ ] Lead: when the ticket page redesign board is locked, name it in *UI* and AC-36.
- [ ] Lead, PM list: rename "Knowledge base" to "Known fixes" in Jira (WL-702, WL-704 and the row texts) and the docs; new Jira items for versions, To review, usage signals, part lines, Applies to truck models, the repeat repair link and the phone screen.
- [ ] Check contract 0001 for any listing of VRMS permission keys, and add `knowledge.publish` there if it lists them.
- [ ] Scope row 15's intent is out of date ("Knowledge articles on the new tokens"). The lead updates it with the box text this spec's run sends.
