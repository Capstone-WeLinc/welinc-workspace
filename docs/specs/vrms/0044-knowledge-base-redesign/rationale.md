# 0044 rationale: Known fixes redesign

## Context

Spec 0007 (2026-10-25) turned the old browser only SOP list into a real library of common issues in welinc-backend-vrms: symptoms, fix steps, plain part names, priority, estimated hours, a safety note, Draft, Active and Inactive, a per field change log, a "From your repairs" card, and a Suggestions page that groups recurring unlinked issues. It is wired into the repair form picker and the ticket's known fix checklist. Spec 0023 later let mechanics add and reword steps on a ticket's copy, and spec 0024 took parts and hours off the ticket. Its follow ups were never picked up: typical parts and hours are hard to find on the entry page, the editor's Move up and Move down don't match the ticket's drag rows, and nobody ever sees the step changes mechanics make on tickets.

Scope row 15 asks for the page redesign. The rule for this redesign phase is that redesigns also fix friction. Today the library is a flat list. Search covers only the name and symptoms. Nothing says whether a fix actually works, an edit goes live the moment it is saved, and the review work is spread over a Suggestions page and nothing else. The names don't agree either: the sidebar says "Knowledge base" and "Guides", the permissions say "fix library", and the ticket says "Known fix".

The forces: a calm, scannable management screen; mechanics on phones in a Filipino garage (Taglish, typos, weak signal); a small editing team (Admin and Chief mechanic); every number must come from real rows (no stored counters, a rule shared with spec 0042); the AI must stay optional (spec 0042 owns it, and every page must work with it off); the Azure credit ends Dec 18, which argues against new infrastructure. The defense needs capstone worthy depth.

Not deciding leaves a library mechanics silently skip, and editors can't tell which fixes are wrong.

## Options considered

### Option 1: Restyle only

Move today's pages onto the new tokens and boards, keeping every behaviour.

**Pros**: smallest change, no migration, low risk before the defense.
**Cons**: none of the friction is fixed. There is no trust signal, edits go live at once, review stays scattered, and search misses steps and Taglish. It fails the "redesigns fix friction" rule.

### Option 2: Redesign in place on spec 0007's tables (chosen)

Keep the live tables as the source the picker, ticket and search already use. Add version snapshots and one server draft beside them, outcome and avoidance facts (offers, feedback, first return), components, Applies to, part lines and synonyms, and redo the pages from picked boards.

**Pros**: everything built on spec 0007 keeps working. Every new number comes from rows. One additive migration, no new service.
**Cons**: eight new tables and a heavier publish transaction. Two meanings of "draft" to word carefully.

### Option 3: Event sourced versions (every edit an event, the live fix rebuilt from events)

**Pros**: complete history by design.
**Cons**: rewrites spec 0007's reads, the picker, the ticket copy and search, for no visible gain over snapshots. Too much risk this close to the deadline.

### Option 4: An external knowledge or search product (a help centre tool, Meilisearch or Typesense)

**Pros**: mature search and article tooling.
**Cons**: another hosted service and data copy while the Azure credit ends Dec 18. It can't join to tickets for outcomes, and it is a poor fit for checklists copied onto tickets.

## Rationale

The real gap is trust and upkeep, not looks. Option 2 closes it with facts the system already produces (closed tickets, verifier returns, spec 0042's repeat repair link, the "Followed the known fix" tick) plus two cheap new signals (offers that were skipped, a one tap reason), all counted on read. That keeps to the no stored counters rule and costs mechanics almost nothing. Snapshots plus one server draft give versions, compare and restore without touching the tables the rest of VRMS reads, and the automatic switch for untouched ticket copies (the MaintainX procedure pattern) keeps tickets current without wiping anyone's ticks.

Industry check, as of my knowledge. The closest match to a VRMS known fix is Identifix Direct Hit's "Confirmed Fixes": symptom, cause and fix, verified by technicians. Tekmetric "canned jobs", Shopmonkey "canned services" and Fleetio "service tasks" are labour and parts templates, which is why part lines with quantities and a usual price are added, but a fix stays a troubleshooting record. Version history and review dates follow help centre practice (Zendesk Guide, ServiceNow knowledge), and the one Review list follows Zendesk's content cues idea. "Knowledge base" is mostly a help centre word, so the page is named for what it holds: Known fixes. The separate publish right uses the custom roles VRMS already has (spec 0011), so a "Senior mechanic" role can draft without publishing. A second approver was turned down as too slow for a two or three person editing team.

Search stays in Postgres: weighted full text search (in both `english` and `simple` configurations, so stemming helps English while Taglish words stay whole), the existing trigram index for typos, and an editor kept synonym list. That beats a separate engine for a library of hundreds of fixes, works with the AI off, and gives spec 0042's meaning search a clean base to sit on.

Decisions taken along the way, all from the design conversation on 2026-12-05:

| Question | Pick |
|---|---|
| What a fix holds | problem and fix, with real part lines and "Add typical parts" on a ticket |
| Grouping | system, then optional component; optional Applies to (truck models, matching the locked library board's Truck model filter, plus optional pinned trucks for odd ones, like Fleetio's specific vehicles) |
| Success | Fixed first time from returns and the shared repeat repair link (built here, word matcher), leaving out uses where the fix wasn't followed; plus skips, not followed reasons and flags; one headline number, the breakdown on Usage |
| Keeping current | numbered versions with compare and restore, a review date, Needs review with reasons in words; Mark reviewed clears the warnings only and restarts the rate and skip windows; Unsafe, mechanic suggestions and ticket changes stay until handled |
| Library | the locked `KB-R3-Library`: system rail, symptom search, Truck model filter, a quick look with symptom, parts and time; no component chips |
| Fix page | E-B tabs: Overview, Usage, History |
| Ticket | one known fix surface per issue, shared with spec 0042 (its AI base leads Best matches); the layout comes from the ticket page redesign boards |
| Search | Postgres full text search, trigram typo help, editor synonym groups |
| Phone | read only Known fixes screen, offline for my open repairs, Use this fix online |
| Editor | server draft of the next version, Publish with a What changed note, the ticket's drag rows |
| Review | one list replacing Suggestions, gold count |
| Permissions | `knowledge.publish` split from `knowledge.edit` |
| Name | Known fixes, `/known-fixes`, old routes redirect |
| Old versions on tickets | untouched copies switch by themselves (logged) only before work starts on the ticket; after that the ticket keeps its version and gets Update checklist |
| Unsafe | a red strip, never hidden; clearing needs a reason; the flagger is told |
| Phone offline | not followed and Flag through the outbox; Use this fix needs a connection |
| Symptom chips | none: the "What is the truck doing?" search box is enough |

Cross check of 2026-12-05 (with spec 0042) applied: one reason list with a subset per surface, stable part line ids, the whole parts list resent on Add typical parts, an offer transition table, a hand built search query, the repeat link and its window setting moved here because this spec builds first, and Applies to as truck models to match the locked library board.
