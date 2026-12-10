# 0042. AI repair suggestions: known fix first, AI notes per issue, typing hints, search by meaning, note tidy, drafted fixes and outcomes

**Date**: 2026-12-05
**Status**: Accepted

## Summary

Every issue on a repair ticket gets one AI suggestion, shown inside the issue's one known fix surface that spec 0044 owns (there is no separate AI card). The suggestion is built on the closest known fix (its steps, parts and a "Use this fix" button), which leads the issue's Best matches. The AI adds short notes about this truck, marked "AI note". When no known fix matches, the AI suggests causes, parts and hours alone, marked "AI guess, check it". The suggestions are made in the background, so they are ready when a mechanic opens the ticket.

**Build order**: spec 0044 first, then this spec. The shared pieces (offers, the reason list, the repeat link and its window, the search endpoint, To review, the ticket surface, the phone) are listed once in spec 0044's *Cross spec contract*; this spec builds only its side of each.

The same AI also does the following:
- shows known fixes while someone types an issue;
- warns "Already open" and "Repeat repair";
- searches by meaning (finding "truck won't stop" under brake fixes) in spec 0044's known fix search and in Repair history;
- groups issues with no known fix by meaning (spec 0044's Recurring problems);
- drafts new known fixes for a person to publish;
- tidies the "What fixed it" note for the chief to check at sign off.

Feedback comes from outcomes ("Use this fix" counts as accepted, a repeat repair counts as a failure) plus a small Flag link.

Gemini stays the hosted provider, and Ollama (a model that runs on your own computer) can be switched on with one setting. When AI is down, VRMS pauses AI calls for a few minutes, keeps showing known fixes, and every search falls back to words, so the app always works.

The phone app gets the same features after the mock defense. The old per ticket "AI diagnosis" card and its thumbs and stars are removed.

## Requirements

**User stories**:
- As a mechanic, I want the right known fix waiting on each issue when I open my ticket, so I can start from a proven procedure instead of guessing.
- As a mechanic, I want to know when the AI is only guessing, so I check it before I trust it.
- As a chief mechanic or admin creating a ticket, I want known fixes to appear while I type an issue, and a warning when the issue is already open or keeps coming back on this truck.
- As a chief mechanic signing off, I want a tidy version of the mechanic's "What fixed it" note to pick, edit or ignore, so the library only learns from checked text.
- As a knowledge editor, I want AI to draft a known fix from repairs that have none, so the library grows from real work.
- As a chief mechanic, I want to see which suggestions get used and which lead to repeat repairs, and to review flagged AI notes, so the AI stays trustworthy.
- As an admin, I want every AI threshold and limit as a setting, and the app to keep working when AI is off or down.

**Acceptance criteria**:

*Provider, limits and resilience*
- **AC-1**: `AI_PROVIDER` picks the provider: `gemini` (default) or `ollama`. Both implement the same `AiProvider` seam. Only `src/modules/ai/` talks to a provider.
  - Ollama uses `OLLAMA_URL`, `OLLAMA_MODEL` and `OLLAMA_EMBED_MODEL`, the last giving 768 values per text like today.
  - Stored vectors carry their model, so after a switch the old ones count as stale and are never compared with new ones. `npm run ai:embed-all` embeds everything again for the new model.
  - With Gemini and no `GEMINI_API_KEY`, every AI path behaves as "AI unusable" (AC-3) and the app still starts. Ollama is never checked at startup (no latch): the app starts either way, and whether Ollama answers is judged call by call through the pause (AC-2).
- **AC-2**: A shared pause (a circuit breaker, a switch that stops calls to a failing service). After `ai.pause_after_failures` provider failures in a row, counted across every server copy, VRMS stops calling the provider for `ai.pause_minutes`.
  - **What counts**: every provider call (generation, embedding, hint, search). A failure is a timeout, a network error, a 5xx or a provider 429. A success from any call resets the count. A reply that comes back but fails validation counts as neither: the call is logged FAILED for the numbers, and the count is unchanged.
  - While paused, every AI call is skipped and logged `SKIPPED_PAUSED`. Manual runs answer 503 `AI_PAUSED` with `retryAfterSeconds`.
  - **One trial**: when the pause ends, the first caller takes `ai_provider_state`'s row lock and sets `trial_until` (now plus the call's timeout); every other caller, on any server copy, treats the provider as paused until that trial ends. Success resets the count and clears the pause; failure starts a new pause.
- **AC-3**: Two levels of "AI unusable". In both, issue saves, sign off and every page work, no page shows an error banner for it, and the ticket's known fix surface shows spec 0044's word **Best matches** (Use this fix from them sends no `suggestionId`).
  - **AI module off** (`module.ai`): nothing from this spec shows. Every `/vrms/ai/*` route answers 403 `MODULE_DISABLED` and the web does not call them: no AI notes, guesses or hints, no warnings from the hint call, no AI flags or drafts in To review. Search and grouping are spec 0044's word versions. The repeat link and its badge still work (spec 0044 AC-49).
  - **Module on, provider unusable** (no key, provider down, or paused): the suggestions GET answers `aiUsable: false` and no AI part (stored AI notes and guesses hide until AI is back); hints and warnings answer by words (`meaning: false`, AC-15); search and grouping use words only; "Suggest again", "Suggest for all issues" and "Draft with AI" are disabled with the reason on hover ("AI is paused, try again in N minutes" or "AI isn't set up").
- **AC-4**: Each person gets `ai.manual_runs_per_day` manual AI runs a day, counted in Manila time. Manual runs are "Suggest again", "Suggest for all issues" and "Draft with AI".
  - The next run past the limit answers 429 `AI_RATE_LIMITED` with `retryAfterSeconds` until Manila midnight.
  - Background jobs, typing hints and searches never count. Only runs that came back OK count.
  - This replaces the hard coded 20 runs an hour.
- **AC-5**: Every provider call writes one `ai_calls` row:
  - feature, trigger (background or manual) and person (null for background);
  - model, result (OK, FAILED, RATE_LIMITED, SKIPPED_PAUSED), time taken, and tokens in and out when the provider reports them.

  A nightly job deletes rows older than `ai.usage_log_days`.

*Per issue suggestions*
- **AC-6**: A background SUGGEST job is queued for the ticket, only while the AI module and `ai.background_suggestions` are on. It is queued when:
  - a ticket is created, or an issue is added;
  - an issue's text changes (its text fingerprint differs);
  - an issue's known fix link is set, changed or removed;
  - a known fix that is the base of a current suggestion is deactivated or publishes a new version (one job per open ticket concerned);
  - the embed model changes (`ai:embed-all` queues the open tickets whose suggestions were made with the old model).

  At most one waiting job per ticket and kind. On a Closed or Cancelled ticket the job does only the repeat link step (AC-17), never a generation.
  - **Out of date** means any of: the input hash differs from the issue's current text; the issue now links a fix other than the suggestion's base; the base fix is no longer Active or has a newer version than `base_entry_version`; the suggestion was made with another embed model.
  - **The worker:** runs every 5 seconds. It **claims** a job in a short transaction (`FOR UPDATE SKIP LOCKED`, status `RUNNING`, `locked_until` = now plus 3 minutes, longer than any call timeout) and commits before calling the provider; no transaction stays open over a provider call. It handles every issue of the ticket whose current suggestion is missing or out of date, in one generation call.
  - **Results are written only if still valid**: in the write transaction, each issue's result is stored only when the issue still exists and its input hash still equals the hash the job read; otherwise that result is dropped and the issue stays out of date for the next job.
  - **Crash recovery**: a `RUNNING` job whose `locked_until` has passed is reclaimed by the next worker tick as a retry.
  - **Retries:** a failed job retries twice (after 30 seconds, then 2 minutes), then is marked `FAILED`; a failed job changes nothing until the next trigger above or "Suggest again". While the pause (AC-2) is on, jobs wait without using a retry. When a retry would go back to `PENDING` while another `PENDING` job for the same ticket and kind exists, the retry is merged into it (marked `DONE`, the waiting job covers it).
- **AC-7**: The known fix base for each issue. If the issue already links a known fix, that fix is the base (`match_by = LINKED`, no percentage shown). Otherwise:
  - The job embeds the issue first when it has no current embedding for the active embed model (a failed embedding fails the job, AC-6 retries).
  - VRMS finds the closest Active known fix by meaning (same embed model only).
  - The best one at or above `ai.known_fix_match` makes the suggestion a **Known fix** suggestion (`match_by = MEANING`, its percentage shown).
  - Below that it is an **AI guess**.
  - There is no word base in this spec: matches by words are spec 0044's Best matches, which show beside or in place of the AI part (AC-10). A percentage only ever shows for a match by meaning.
- **AC-8**: The AI sees, per issue:
  - the issue text, and the truck plate and model;
  - the truck's last 5 other tickets;
  - up to 5 similar past issues at or above `ai.similar_floor` (never this ticket, never Cancelled). Each one carries only its **checked** fix note (AC-25), never an unchecked note, a name or a cost;
  - for a Known fix suggestion, the base fix's symptoms, steps and safety note;
  - the flags on this issue's earlier suggestions (AC-28).

  It returns:
  - **Known fix:** up to 3 AI notes about this truck (each 200 characters at most).
  - **AI guess:** up to 3 likely causes, up to 5 part names, hours and one safety note. It returns no category and no priority (nothing would show or apply them; the ticket's own priority and the issue's category stand).

  Validation, then storage:
  - A note or guess that names a repair number not in the input is dropped.
  - Part prices come from the average unit cost of matching past parts, as today. They are stored always, and nulled on read without `ticket.costs.view`.
- **AC-9**: If the known fix match works but the generation call fails, the suggestion is still stored as a Known fix suggestion with no AI notes (AI part "failed"). The surface shows the known fix, and the job does not retry the AI part until the issue text changes or someone runs "Suggest again".
- **AC-10**: On the ticket detail page, the suggestion shows **inside the issue's one known fix surface** (spec 0044 AC-36). This spec adds no card of its own. Behaviour:
  - **Unlinked, Known fix suggestion**: its base fix is Best match 1, with its match ("Brake pad replacement, 86% match"), the fix's step count and parts, **Use this fix** (when the ticket is open and the caller has the link right), and its AI notes, each labelled "AI note", folded to one line until opened, each with Flag. Spec 0044's word matches fill the other places.
  - **Unlinked, AI guess**: spec 0044's word matches show; below them the guess, labelled "AI guess, check it": causes, part names (with prices for `ticket.costs.view`), hours and the safety note, with Flag. A guess has no Use this fix.
  - **Linked**: the AI notes fold to one line ("AI notes, 2") at the bottom of the surface.
  - **Hidden after a safety flag** (AC-27): the AI part is replaced by "AI notes hidden after a safety flag"; the known fix part stays.
  - Placement and look come from the ticket page redesign boards (being drawn now); this spec fixes the behaviour only.
  - The old ticket level "AI diagnosis" card is removed.
- **AC-10a**: **States and refresh**. The suggestions GET answers per issue one `state`:
  - `READY`: a current suggestion exists (`ai_status` `READY`, or `FAILED` for a Known fix whose AI part failed, AC-9).
  - `PENDING`: no current suggestion, and a job for the ticket is waiting or running. The surface shows spec 0044's word matches with a quiet "AI is looking…".
  - `STALE`: the current suggestion is out of date (AC-6) and a job is waiting or running. The surface shows "Out of date, refreshing" and the word matches, never the old AI part.
  - `NONE`: nothing to show and nothing queued (the switch is off, the job failed, or AI is unusable). The surface shows the word matches only.

  While any issue is `PENDING` or `STALE`, the page polls the GET every 5 seconds, for at most 2 minutes, then stops (a page refresh or a ticket update restarts it).
- **AC-10b**: **Shown**. When the surface puts a suggestion on screen for a caller who can link on that issue (spec 0044 AC-38's rule), the client sends `POST /vrms/ai/suggestions/:id/shown` (stamps `shown_at` once; later calls do nothing) and, for a Known fix suggestion, spec 0044's offer write with `{ entryId: base, rank: 1, source: AI, surface: AI_SUGGESTION }`. Nobody else's view stamps anything.
- **AC-11**: Use this fix runs the existing known fix link path (spec 0007 AC-29: fills the checklist and safety note, raises `checklistVersion`, writes its audit row). It also stamps `acceptedAt` and the accepter on the suggestion, in the same transaction. It is accepted only when:
  - the suggestion is the issue's current one, and not out of date (AC-6);
  - it is a Known fix suggestion;
  - its fix matches the body.

  Otherwise it answers 409 `SUGGESTION_STALE`. The offer transitions on the link are spec 0044's (AC-38).
- **AC-12**: Manual runs, answering with the same data as the GET:
  - **Suggest for all issues** (the Issues header) and **Suggest again** (issue menu) are for `ai.use` holders on open tickets.
  - A manual run inserts its own `ai_jobs` row as `RUNNING` with a lease (`manual = true`, the person), under the partial unique index on running jobs. It answers 409 `AI_BUSY` only while another job or run for the ticket holds a **live** lease (`RUNNING`, `locked_until` in the future). A job that is only waiting (`PENDING`, for example waiting out a pause) never makes a run busy; it later finds the issues current and skips them.
  - It takes at most 30 seconds with Gemini, or `OLLAMA_TIMEOUT_MS` with Ollama, and writes its results by AC-6's "still valid" rule.
- **AC-13**: When an issue's text changes, its current suggestion is out of date (`STALE`, AC-10a): the surface shows "Out of date, refreshing" with spec 0044's word matches until the job lands. With AI unusable it shows the word matches only.
- **AC-14**: The suggestions read can fail, and so can a provider. Either way the ticket page, phone screen and every action still work; the AI part is just absent and the word matches stay.

*Typing hints, already open and repeat repair*
- **AC-15**: While someone types an issue description (a pause of about 0.7 seconds and at least 12 characters), up to 3 known fixes at or above `ai.similar_floor` show under the box: "Looks like: Brake pad replacement, 86%" (on the new ticket form they show in step 2's side panel as the "AI suggestions" card, "86% match"; spec 0048 AC-8).
  - Picking one does exactly what picking from the common issue picker does (spec 0007 AC-25).
  - On the new ticket form it does what a suggested guide's Use does (spec 0048 AC-6): it sets the guide, system and hours, fills no description and changes no priority.
  - Where: the new ticket form, the add and edit issue dialog, and accepting a VMMS referral into the truck's open ticket.
  - With the provider unusable the same call answers by words (`meaning: false`): known fixes from spec 0044's `/search` in typed mode, at most 3, with no percentage. The new ticket form shows no hint card then: its suggested guides already match by words.
  - The form sends what it showed for each issue in spec 0044's offer shape: `offers[{ entryId, rank, source: AI, surface: AI_TYPING }]` (3 at most; `source: WORD_SEARCH` when the hint came by words), inside the create ticket, add issue, edit issue and referral accept bodies. On save the backend writes them through spec 0044's offer service (one row per issue and fix, AC-38's rules).
- **AC-16**: The same hint call warns, never blocking the save:
  - **Unsaved form:** "Already listed: issue 1" when two issues on it match at or above `ai.repeat_match`.
  - **Existing ticket:** "Already open: <repair number>, issue 2" when the typed issue matches an open issue on that ticket.
  - **Recent repeat:** "Repeat repair: same fix closed N days ago" with a link, when it matches an issue on a ticket of the same truck closed within `tickets.repeat_repair_days`.

  Only tickets the caller can read are named. The word "duplicate" never appears in the UI. "Comeback" may (2026-12-11, product owner): the comeback card (spec 0036, spec 0048 AC-8) and the hint line in the edit and referral dialogs use it.
- **AC-17**: The repeat link (`repair_issues.repeat_of_issue_id`, `repeat_match`), its window `tickets.repeat_repair_days`, its word matcher in the save path, its backfill and its badge are **spec 0044's** (AC-49), built first and working with AI off. This spec adds only the **match by meaning**, as a step of the SUGGEST job, which also runs for Closed tickets:
  - Candidates are spec 0044's (same vehicle, ticket closed within the window before this issue was created, never the same ticket), compared by meaning with the same embed model.
  - The closest candidate at or above `ai.repeat_match` (ties: the most recently closed) **replaces** the link, with `repeat_match` set to its score.
  - When no candidate reaches `ai.repeat_match`, a word link made by "same category and similar words" is **cleared**, while a word link made by "same linked known fix" stays (the same fix on the same truck within the window is a repeat whatever the wording).
  - A description edit reruns spec 0044's word matcher in the save path and queues this step again.

  The issue row's "Repeat repair" badge and the verifier's view at sign off are spec 0044's; the hint warning in AC-16 reads the same candidates.

*Search by meaning and grouping*
- **AC-18**: Hybrid search: word rank and meaning rank merged by **reciprocal rank fusion** (a standard way to merge two ranked lists: each result scores the sum of 1 ÷ (60 + its place) over the lists it appears in). Two endpoints, each falling back to words only when AI is unusable and answering `meaning: true|false`:
  - **Known fixes**: spec 0044's `GET /vrms/knowledge/search`, which serves the library, the repair form picker, the ticket's Best matches (issue text mode) and the phone. This spec adds the meaning list inside that endpoint; it adds no route of its own.
  - **Repair history**: `GET /vrms/repairs/history?search=`. Exact repair numbers and plates always rank first.

  The rules, the same in both:
  - Each list takes its **top 50**. The word list is spec 0044's ranking (or today's history search). The meaning list holds only results at or above `ai.similar_floor` (same embed model), so a search with no close meaning adds nothing.
  - The typed text is embedded once (cached by text hash for 10 minutes); in issue text mode the issue's stored embedding is used, with no provider call.
  - The merged list is ordered by fusion score, then spec 0044's Applies to buckets apply (pinned to this truck, model listed, neutral, mismatch; AC-43 there), then paging (20 per page). A result found only by meaning carries `matchedBy: MEANING`. A sort other than Best match (or history's date sort) orders the merged set and ignores the score.

  The repairs list search stays word only.
- **AC-19**: Spec 0044's **Recurring problems** (To review) groups unlinked issues by meaning: pairs at or above `ai.group_match`, same embed model, joined by the existing `groupPairs`, at least `knowledge.group_min_size`. A pair where either issue has no current embedding (or AI is unusable) uses today's word rule. How the list looks and works is spec 0044.

*Draft with AI*
- **AC-20**: An editor (`knowledge.edit`) presses **Draft with AI** on a Recurring problems group in To review (spec 0044), or on a closed issue whose suggestion is an AI guess. VRMS makes one generation call and creates a never published **Draft** known fix through spec 0044's editor create path (`POST /entries` with `publish: false`), with its change log row marked "Drafted with AI".
  - **Sources:** the group's issues (or the one issue) that have a checked fix note, the **newest 20** by close date. When there were more, the editor shows "Made from the newest 20 of 34 issues". Issues without a checked note are left out.
  - **What AI writes:** name, symptoms, description template, steps, safety note, system (from the active list) and suggested priority (both required on a fix; the editor shows them for checking). It reads only checked fix notes.
  - **Left empty for the editor:** component and Applies to (spec 0044), each part's part number and estimated unit cost.
  - **From the real tickets, never from AI:** hours are the median `hoursSpent` of the source issues that have one, empty when none has; parts are those on at least half the source tickets (`repair_parts.description`), with the median quantity.
  - **Where each step came from:** stored in `ai_drafts` and shown in the editor while the entry is a draft.
  - **Source issues are not linked** to the draft. On its first publish, the editor offers "Link the 12 source issues to this fix" (ticked), sent as spec 0007's `linkIssueIds`; those issues then leave Recurring problems.
  - **One open AI draft per source set:** while an unpublished AI draft exists whose sources overlap the requested ones by half or more, Draft with AI answers 409 `DRAFT_EXISTS` with that draft's id, and the group shows "Draft made: open it".
  - **Errors:** no source issue with a checked fix note answers 422 `NO_FIX_NOTES`. A failed call answers 503 `AI_UNAVAILABLE` (or `AI_PAUSED`), and a reply that fails validation answers 503 `AI_UNAVAILABLE` "Couldn't draft this time. Try again."; in both cases nothing is created and the daily limit is not used. A taken name gets " (draft 2)" and so on.
  - **Publishing:** needs `knowledge.edit` and `knowledge.publish` (spec 0044 AC-44). AI never publishes.
  - **To review:** every unpublished AI draft is a row of the "AI drafts" type in spec 0044's To review (this spec registers the source); opening it opens the editor.

*Note tidy*
- **AC-21**: When a mechanic sends work for verification, a tidy job is queued for each issue whose "What fixed it" note is new or changed (fingerprint differs), while `ai.note_tidy` and the AI module are on.
  - **The rule:** the AI rewords into clear English, never adding facts. Every number, code or token with a digit in the result must appear in the original, and the result is 500 characters at most. A result that breaks this is thrown away (state "Couldn't tidy").
  - **The original:** `resolutionNote` never changes; the tidy sits beside it.
  - **Job outcome:** a job that fails for good (AC-6 retries used) sets `FAILED` ("Couldn't tidy"). A result is written only while the note's hash still equals `fix_note_tidy_hash` and the state is still `WAITING`, so a late result never overwrites a verifier's pick or a newer note.
  - **While waiting:** the sign off shows "Tidying…" with Edit and Keep original available; a pick ends the wait (the late result is then dropped by the rule above).
- **AC-22**: At sign off, the verifier sees the original and the tidy for each issue and picks **Use**, **Edit** (5 to 500 characters) or **Keep original**. Where:
  - on the web: the For verification review with the issue checks of spec 0035 child 0002;
  - on the phone: To check.

  How it behaves:
  - Signing off is never blocked by it.
  - The choice can be changed later, closed tickets included. This is not a ticket edit: no lock, no reason, but an audit row.
  - **Use** is allowed whenever tidy text exists for the current note's hash, whatever the state (so Use after an Edit, or after Keep original, works). With no tidy for the current note it answers 409 `NO_TIDY`.
  - With no tidy (AI down or off), only the original shows, with Edit and Keep original.
- **AC-23**: Closing a ticket, by any path (sign off or a status override into Closed), fills every issue with a note but no pick as "Original kept", like unmarked issue checks counting as Good. The checked text becomes the original and the checker is System. A move out of Closed keeps every check.
- **AC-24**: If a ticket is sent back and the mechanic changes a note, that issue's check is cleared and its tidy runs again. An unchanged note keeps both. A note cleared to empty (a linked issue needs none) resets the issue to `NONE`, clearing the tidy and the check.
- **AC-25**: Only the checked note feeds the library and the AI: the similar case summaries, the AI prompt, Draft with AI, and spec 0044's "What fixed it" views read `fixNoteChecked`. Closed issues from before this spec are backfilled by the migration as "Original kept".

*Outcomes and flags*
- **AC-26**: Outcomes are worked out from this spec's suggestion rows, never from counters or from spec 0044's offers (an offer row has one source per issue and fix, so it can't be an AI denominator):
  - **Shown**: a Known fix suggestion with `match_by = MEANING` and `shown_at` set (AC-10b). `LINKED` suggestions are never counted: their fix was already chosen, so nothing could be accepted.
  - **Used**: a shown one with `accepted_at` set.
  - **Period**: by `shown_at`; the AI tab defaults to the last 90 days, with `from` and `to` to change it. Call counts (from `ai_calls`) only reach back `ai.usage_log_days`; the tab says so when the period is longer.

  Where they show, only on the Analytics AI tab (`analytics.view`): one headline, "AI suggestions used 64%" (used ÷ shown). Behind Details: the share of used suggestions that later got a repeat repair (spec 0044's link), calls, failures, average time, calls by feature, flags by reason, and a short table of the most suggested known fixes (shown, used). The fix page shows none of these: its one number stays spec 0044's "fixed first time".
- **AC-27**: A small **Flag** link on AI notes and AI guesses (never the known fix part). It uses spec 0044's one reason list (`FixFeedbackReason`) with the AI subset: **Wrong problem, Wrong parts, Too vague, Unsafe, Other**, and spec 0044's note rule (optional, 5 to 300 characters when given, required for Other). Each person has one flag per suggestion, and can change or remove it.
  - **Unsafe:** hides the AI part for everyone at once, and keeps hiding it for **every later suggestion on the same issue** (`repair_issues.ai_hidden_at`), so "Suggest again" or the next job cannot bring the advice back. The surface says "AI notes hidden after a safety flag", and the known fix part stays. Removing the flag (even by its author) does not unhide; only a reviewer does.
  - **Review:** every suggestion with an open flag is a row of the **AI flags** type in spec 0044's To review (Unsafe first; this spec registers the source). A `knowledge.edit` holder picks:
    - **Keep showing**: resolves the flags as kept, unhides the suggestion, and for an Unsafe flag clears the issue's `ai_hidden_at`, so later suggestions show again.
    - **Hide**: resolves the flags as hidden and hides that suggestion's AI part. For an Unsafe flag the issue stays hidden, as above. For other reasons later suggestions show as usual.

    Both are recorded with who and when. A flag on a suggestion that is no longer current still shows in To review until resolved.
- **AC-28**: The next AI run on an issue is told the flags on its earlier suggestions (reason and note), so it does not repeat them.

*Settings, module and permissions*
- **AC-29**: New settings in the catalog (spec 0012), group **AI** (shown only while the AI module is on), each with its change history:

  | Key | Label | Default | Range |
  |---|---|---|---|
  | `ai.known_fix_match` | Known fix match needed | 70% | 50 to 95 |
  | `ai.similar_floor` | Similar enough to show | 60% | 40 to 90 |
  | `ai.repeat_match` | Repeat repair match needed | 75% | 50 to 95 |
  | `ai.group_match` | Group recurring problems at | 80% | 50 to 95 |
  | `ai.manual_runs_per_day` | Manual AI runs per person per day | 30 | 1 to 500 |
  | `ai.pause_after_failures` | Pause AI after failures in a row | 3 | 1 to 20 |
  | `ai.pause_minutes` | Pause length | 5 minutes | 1 to 60 |
  | `ai.usage_log_days` | Keep the AI call log | 90 days | 30 to 365 |
  | `ai.background_suggestions` | Make suggestions in the background | on | on or off |
  | `ai.note_tidy` | Tidy "What fixed it" notes | on | on or off |

  The repeat repair window `tickets.repeat_repair_days` is spec 0044's (Tickets group); this spec reads it. The AI module now requires the knowledge module (`requires: ['module.knowledge']`).
- **AC-30**: No new permission keys. Use this fix extends the existing link route, so it keeps that route's single `@RequirePermission`.

  | Action | Permission |
  |---|---|
  | Read suggestions, mark shown, manual runs, Flag, hints | `ai.use` |
  | Use this fix | the link right (`ticket.work` or `ticket.administer`) |
  | The tidy pick | `ticket.verify` |
  | Draft with AI, the AI flags review in To review | `knowledge.edit` |
  | Publishing a draft | `knowledge.edit` and `knowledge.publish` (spec 0044) |
  | AI numbers | `analytics.view` |

  Everything also respects ticket read scope. An unreadable ticket answers 404.

*Phone app (full parity, built after the Dec 5 mock defense)*
- **AC-31**: The phone issue screen shows the same behaviour as AC-10 inside spec 0044's known fix place on that screen: the base fix as the first match with Use this fix, AI notes folded to one line, the AI guess label, and Flag. With AI unusable it shows spec 0044's word matches only.
- **AC-32**: The phone To check screen shows the tidy pick (Use, Edit, Keep original) with the same rules as AC-22 to AC-24.
- **AC-33**: A phone user with `knowledge.edit` can run Draft with AI on a closed issue and see the AI flags review with Keep showing and Hide. Known fix editing stays on the web (spec 0044 AC-46), so the new draft opens on the phone as a **read only preview** with its source tickets and "Open on the web to edit and publish". **This spec builds that preview** (milestone 10); spec 0044's phone screens list Active fixes only and build nothing for drafts.
- **AC-34**: Any phone screen that edits issue text shows the same hints and warnings as AC-15 and AC-16.

*Data and seed*
- **AC-35**: Known fixes get their own embeddings, a twin of the issue embedding table, from name plus symptoms. An entry is embedded again in the background when that text changes. The catch up job and `ai:embed-all` cover entries too. Only Active entries are ever matched.
- **AC-36**: The demo seed (spec 0032, replacing its AC-15 AI history) fills the new tables with realistic, reasoned shares (see Seed data below), makes no AI call, and leaves embeddings to `ai:embed-all` as today. It runs **after** spec 0044's seed: it upserts its AI offer rows onto 0044's word offers by spec 0044 AC-38's rules, and it reads 0044's word repeat links instead of making its own. The old diagnosis and feedback tables are dropped.

## Decision

**Chosen option**: Option 1: Known fix first suggestions per issue, made in the background, with Gemini hosted and Ollama switchable.

The AI is rebuilt around the knowledge base and around outcomes. Each issue's known fix surface leads with a proven fix plus AI notes, or shows a clearly marked guess. Every AI path has a word based fallback and a shared pause, and every threshold is a setting.

**Implementation skills**: `nestjs-best-practices` (`.claude/skills/nestjs-best-practices/`) · `prisma-client-api` (`.claude/skills/prisma-client-api/`) · `prisma-cli` (`.claude/skills/prisma-cli/`) · `sentry-nestjs-sdk` (`.claude/skills/sentry-nestjs-sdk/`, for the worker's `reportJobFailure`) · `react-hook-form` (`.claude/skills/react-hook-form/`, the hints inside the issue form) · `shadcn` (`.claude/skills/shadcn/`, the card and dialogs)

## Rationale

See [rationale.md](rationale.md).

## Feature design

**Data model sketch** (one migration, proposed name `20261206200000_ai_repair_suggestions`, after spec 0044's migration, which itself follows `20261206000000_issue_review_marks`; the lead sets the final names). It adds nothing spec 0044 adds (the repeat link columns, `tickets.repeat_repair_days`, the offer table and `FixFeedbackReason` are 0044's):

| Table | Key fields | Relations and rules |
|---|---|---|
| `ai_issue_suggestions` (new) | `id`; `repair_issue_id`; `repair_ticket_id`; `kind` (`KNOWN_FIX`, `AI_GUESS`); `knowledge_entry_id` null; `base_entry_version` int null; `match_score` float null; `match_by` (`LINKED`, `MEANING`) null for a guess; `notes` jsonb (string list); `guess` jsonb null (causes, parts with `estCostPhp`, hours, safetyNote); `ai_status` (`READY`, `FAILED`); `input_hash` char(64); `embed_model`; `model` null; `trigger` (`BACKGROUND`, `MANUAL`); `requested_by_user_id` null; `latency_ms` null; `is_current` bool; `shown_at` null; `accepted_at`, `accepted_by_user_id`, `accepted_by_name` null; `hidden_at` null; `created_at` | issue and ticket FK cascade; entry FK set null; partial unique `(repair_issue_id) WHERE is_current`; index `(repair_issue_id, created_at desc)`, `(knowledge_entry_id, shown_at)`. Old rows stay (history and outcome rates) |
| `ai_flags` (new) | `id`; `suggestion_id`; `user_id`; `user_name`; `reason` (spec 0044's `FixFeedbackReason`, AI subset checked by the service); `note` varchar(300) null; `status` (`OPEN`, `KEPT`, `HIDDEN`); `resolved_by_user_id`, `resolved_by_name`, `resolved_at` null; timestamps | suggestion FK cascade; unique `(suggestion_id, user_id)`; index `(status, created_at)` |
| `ai_jobs` (new) | `id`; `kind` (`SUGGEST`, `TIDY`); `repair_ticket_id`; `status` (`PENDING`, `RUNNING`, `DONE`, `FAILED`); `manual` bool; `requested_by_user_id` null; `attempts` int; `run_after`; `locked_until` null; `last_error` varchar(300) null; timestamps | ticket FK cascade; partial unique `(kind, repair_ticket_id) WHERE status = 'PENDING'` and `(kind, repair_ticket_id) WHERE status = 'RUNNING'`; index `(status, run_after)`, `(status, locked_until)`. `DONE` rows older than 7 days deleted by the nightly job |
| `ai_calls` (new) | `id`; `feature` (`SUGGEST`, `TIDY`, `DRAFT`, `HINTS`, `SEARCH`, `EMBED`); `trigger`; `user_id` null; `model`; `result` (`OK`, `FAILED`, `RATE_LIMITED`, `SKIPPED_PAUSED`; `RATE_LIMITED` = the provider answered 429); `latency_ms`; `tokens_in`, `tokens_out` null; `created_at` | index `(user_id, feature, created_at)`, `(created_at)` |
| `ai_provider_state` (new) | `id` smallint = 1; `consecutive_failures`; `paused_until` null; `trial_until` null; `last_failure_at` null; `updated_at` | one row, created by the migration, updated with a row lock |
| `knowledge_entry_embeddings` (new) | `entry_id` pk; `embedding` vector(768); `model`; `text_hash` char(64); timestamps | entry FK cascade; read and written with `$queryRaw` like `issue_embeddings` |
| `ai_drafts` (new) | `id`; `knowledge_entry_id` unique; `source_issue_ids` uuid[]; `step_sources` jsonb (step index to issue ids); `model`; `created_by_user_id`; `created_by_email`; `created_at` | entry FK cascade |
| `repair_issues` (new columns) | `ai_hidden_at` null (AC-27, Unsafe); `fix_note_tidy` text null; `fix_note_tidy_state` (`NONE`, `WAITING`, `READY`, `USED`, `EDITED`, `ORIGINAL_KEPT`, `FAILED`) default `NONE`; `fix_note_tidy_hash` char(64) null; `fix_note_checked` text null; `fix_note_checked_by_user_id`, `fix_note_checked_by_name`, `fix_note_checked_at` null | Backfill: closed issues with a note get `fix_note_checked = resolution_note`, state `ORIGINAL_KEPT`, checker System. `repeat_of_issue_id` and `repeat_match` are spec 0044's; this spec only writes them (AC-17) |
| Spec 0044 offer rows | defined by spec 0044 | this spec writes rows with source AI through 0044's offer service and shape |
| `ai_diagnoses`, `ai_diagnosis_feedback` | dropped | after the seed stops writing them |

**State transitions**:
- Fix note tidy: `NONE` → `WAITING` (note set and sent for verification, tidy on) → `READY` (result written by AC-21's rule) or `FAILED` (job failed for good, or the result broke the rule) → `USED`, `EDITED` or `ORIGINAL_KEPT` (verifier, or any close fills `ORIGINAL_KEPT`). A pick may also come straight from `WAITING`. A send back with a changed note goes from any state → `WAITING` and clears the check; a note cleared to empty goes → `NONE`. The verifier may move between `USED` (when tidy text exists for the current hash), `EDITED` and `ORIGINAL_KEPT` later.
- Job: `PENDING` → `RUNNING` (claimed with a lease) → `DONE`, or back to `PENDING` with `attempts + 1` and a later `run_after` (merged into a waiting job when one exists), or → `FAILED` after the third try. A `RUNNING` job past its lease is reclaimed as a retry. A paused provider moves `run_after` without counting. A manual run starts as `RUNNING`.
- Flag: `OPEN` → `KEPT` or `HIDDEN`. A new flag after a resolution opens again. An issue's `ai_hidden_at` is set by an Unsafe flag and cleared only by Keep showing.
- Pause: closed → open after N failures → trial after the pause → closed (success) or open again (failure).

**API surface** (all under the gateway `/vrms/`; every route keeps the house error bodies with `code`):

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/vrms/ai/tickets/:ticketId/suggestions` | GET | | per issue: `state` (`READY`, `PENDING`, `STALE`, `NONE`, AC-10a), current suggestion view (no AI part while hidden or `aiUsable` is false); `paused` (until or null); `aiUsable` | `ai.use` + ticket read | 404, 403 `MODULE_DISABLED` |
| `/vrms/ai/suggestions/:id/shown` | POST | | 204; stamps `shown_at` once (AC-10b) | `ai.use` + the link right on that issue (otherwise 204, nothing written) | 404 |
| `/vrms/ai/tickets/:ticketId/suggestions` | POST | `issueId?` (absent means all issues) | same as GET | `ai.use` + ticket read | 404, 409 `TICKET_CLOSED`, 409 `AI_BUSY`, 429 `AI_RATE_LIMITED`, 503 `AI_PAUSED`, 503 `AI_UNAVAILABLE` |
| `/vrms/repairs/:id/issues/:issueId/knowledge` | PATCH (existing) | adds `suggestionId?` | as today, plus the suggestion stamped accepted | existing link right | 409 `SUGGESTION_STALE` plus today's errors |
| `/vrms/ai/suggestions/:id/flag` | PUT / DELETE | `reason` (AI subset of `FixFeedbackReason`), `note?` (5 to 300) | the caller's flag | `ai.use` + ticket read | 404, 400 `VALIDATION_FAILED` (Other without note, reason outside the subset) |
| `/vrms/ai/suggestions/:id/review` | POST | `decision` (`KEEP`, `HIDE`) | resolved flags | `knowledge.edit` | 404, 409 `NOTHING_TO_REVIEW` |
| (To review source) | | | AI flags and AI drafts rows served by spec 0044's `/vrms/knowledge/review` and `/review/count`; no `/vrms/ai/flags` list route | `knowledge.edit` | |
| `/vrms/ai/hints` | POST | `text` (12 to 500), `vehicleId?`, `ticketId?`, `issueId?`, `draftIssues?` (10 at most) | `knownFixes[]`, `alreadyListed[]`, `alreadyOpen[]`, `repeat[]`, `meaning` | `ai.use` | 400, 404 (unreadable ticket) |
| `/vrms/repairs`, `/:id/issues`, `/:id/issues/:issueId` | POST / PATCH (existing) | issues gain spec 0044's `offers?[{ entryId, rank, source, surface }]` | as today | as today | as today |
| `/vrms/referrals/:id/add-to-ticket` | POST (existing) | issues gain the same `offers?[]` | as today | as today (`integration.respond`) | as today |
| `/vrms/knowledge/search` | GET (spec 0044) | spec 0044's inputs | spec 0044's rows; `matchedBy`, `meaning` (AC-18) | `knowledge.view` | |
| `/vrms/repairs/history?search=` | GET (existing) | `search` | hybrid ranked, `meaning` | as today | |
| `/vrms/ai/drafts` | POST | `issueIds` (1 to 100; the newest 20 with a checked note are used) | `entryId`, `usedIssueIds`, `totalWithNotes` | `knowledge.edit` + module ai | 422 `NO_FIX_NOTES`, 409 `DRAFT_EXISTS`, 429, 503 |
| `/vrms/ai/drafts/:entryId` | GET | | sources per step (repair numbers, issue text) | `knowledge.edit` | 404 |
| `/vrms/repairs/:id/issues/:issueId/fix-note` | PUT | `choice` (`USE`, `EDIT`, `ORIGINAL`), `text?` (EDIT, 5 to 500) | the fix note view | `ticket.verify` + ticket read | 409 `NO_TIDY` (USE with no tidy for the current note), 409 `FIX_NOTE_NOT_READY` (ticket not For verification or Closed) |
| `/vrms/repairs/:id` | GET (existing) | | each issue adds `fixNote` (original, tidy, tidyState, checked, checkedBy, checkedAt); `repeatOf` is spec 0044's | as today | |
| `/vrms/ai/stats` | GET (replaced) | `from?`, `to?` (default the last 90 days) | `headline.usedRate`, details (repeat after use, calls, failures, average ms, by feature, flags by reason, most suggested fixes) | `analytics.view` + module ai | 403 `MODULE_DISABLED` |
| `/vrms/ai/tickets/:ticketId/diagnoses*`, `/vrms/ai/diagnoses/:id/feedback` | removed | | | | |

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Surface | known fix, match % | `ai_issue_suggestions.knowledge_entry_id`, `match_score` (×100, rounded), shown only when `match_by = MEANING` |
| Surface | step count, parts | the entry's steps and parts (spec 0007 and 0044 tables) at read time |
| Surface | AI notes, guess | `notes`, `guess` (prices nulled without `ticket.costs.view`); none while `hidden_at` or the issue's `ai_hidden_at` is set |
| Surface | "Out of date" | any AC-6 condition: `input_hash` ≠ SHA 256 of the issue's current `embeddingText(description)`; the issue's link ≠ `knowledge_entry_id`; the entry not Active or its `version` > `base_entry_version`; `embed_model` ≠ the active embed model |
| Surface | word matches | spec 0044's `/search` in issue text mode |
| Surface | paused until | `ai_provider_state.paused_until` |
| Use this fix | accepter | token `sub` and the people copy name, as the link path writes its audit row |
| Hints | known fixes | entry embeddings vs the embedded `text` (cached in memory by text hash for 10 minutes, 500 at most), at or above `ai.similar_floor`; word fallback: spec 0044's `/search` typed mode, top 3 |
| Hints | "Already open: <repair number>, issue N" | the ticket's open issues (by `ticketId`), `repairNumber`, issue position by `createdAt` |
| Hints | "Repeat repair ... N days ago" | spec 0044 AC-49's candidates; the closed issue's ticket `closedAt`; N = whole Manila days between it and now |
| AI headline | used rate | `ai_issue_suggestions` with `kind = KNOWN_FIX`, `match_by = MEANING`, `shown_at` in the period: `accepted_at` not null ÷ all of them |
| Most suggested fixes | shown, used per fix | the same rows grouped by `knowledge_entry_id` |
| Repeat after use | share | used suggestions whose issue some later issue's `repeat_of_issue_id` targets ÷ used suggestions |
| Daily limit | runs today | `ai_calls` rows with trigger MANUAL, result OK, feature SUGGEST or DRAFT, person = caller, since Manila midnight |
| Tidy | tidy text and state | `fix_note_tidy`, `fix_note_tidy_state` |
| Sign off | checked text | `fix_note_checked`: the tidy (USE), the body text (EDIT), or `resolution_note` (ORIGINAL or close fill) |
| Draft | sources | the given issues with `fix_note_checked`, newest 20 by ticket `closedAt` |
| Draft | hours, parts | median `hours_spent` of the source issues that have one (empty when none); parts on at least half the source tickets (`repair_parts.description`, median `quantity`) |
| Draft | step sources | `ai_drafts.step_sources` |
| Every threshold and limit | values | `SettingsService.get(key)` (AC-29) |
| Provider, models | names | `AI_PROVIDER`, `GEMINI_MODEL`, `GEMINI_EMBED_MODEL`, `OLLAMA_MODEL`, `OLLAMA_EMBED_MODEL` |
| Tokens | in, out | Gemini `usageMetadata`; Ollama `prompt_eval_count`, `eval_count` |

**Key invariants**:
- **One current suggestion per issue:** a partial unique index enforces it; a new one clears the old flag in the same transaction.
- **Inputs:** every AI input comes from the database, never the request (the hint text is the only typed input, and it is never stored).
- **Checked notes only:** only `fix_note_checked` leaves for prompts, summaries, drafts and the library.
- **The original note:** `resolution_note` is written only by the mechanic paths, never by AI.
- **Known fixes:** AI never publishes a known fix and never edits an Active one.
- **Repeat link:** spec 0044's invariant (same vehicle, closed within the window, before this issue was created); this spec's meaning step keeps it.
- **The pause:** shared, read with each call. Writes to `ai_provider_state` take its row lock, and only one trial runs at a time across server copies.
- **Jobs:** at most one waiting and one running job per ticket and kind (partial unique indexes). A run holds a lease (`locked_until`), never an open transaction over a provider call, so a job and a manual run never overlap. Results are written only when their inputs are unchanged.
- **Unsafe:** while an issue's `ai_hidden_at` is set, no AI part of any suggestion for it is served.
- **Seams:** only `src/modules/ai/` calls a provider, always through `AiProvider`. Schemas are plain JSON Schema, and each adapter maps them (Gemini `responseJsonSchema`, Ollama `format`).
- **Thresholds:** they live in settings. Only screen timing (0.7 seconds, 12 characters, 3 hints), batch sizes and timeouts stay in code.

**Security model**:
- Permissions follow AC-30, and every read follows `readableTickets` (unreadable answers 404).
- No name, email or cost goes to a provider. Similar cases send only problem text, the checked fix note, parts names and hours, as today.
- The free Gemini tier's data use stays the accepted cost (spec 0013); a paid key or Ollama removes it with no code change.
- Ollama is reached only from the backend container. `OLLAMA_URL` is never exposed to the browser.
- Hint text is logged nowhere (only its call row with no text).

**Configuration required**:
- `AI_PROVIDER`: `gemini` (default) or `ollama`.
- `OLLAMA_URL`: default `http://host.docker.internal:11434` locally.
- `OLLAMA_MODEL`: default `llama3.2:3b`.
- `OLLAMA_EMBED_MODEL`: default `nomic-embed-text` (768 values).
- `OLLAMA_TIMEOUT_MS`: default 60000.

All go in `src/config/env.ts` and `.env.example` together. `docker-compose.vrms.yml` gains an optional `ollama` service under a compose profile, with a volume for the models. Staging keeps Gemini and sets nothing new.

**Edge cases and failures**:
- **Ticket closed while a job waits:** the job does only the repeat link step (AC-17), with no generation call.
- **Issue removed while its job runs:** its result is dropped, and other issues are kept.
- **Known fix deactivated after a suggestion:** the suggestion is out of date at once (AC-6), so the surface shows "Out of date, refreshing" with the word matches, never Use this fix on the inactive fix; the deactivation queued a job, which finds a new base.
- **Linked fix changed by hand to another entry:** the link change queued a job, which uses the new link as the base. The offer rows follow spec 0044 AC-38.
- **Two people flag at once:** one row each (unique per person). Unsafe from either hides the AI part.
- **Flags on suggestions that are no longer current:** they still show in To review until resolved.
- **Worker crash or deploy mid call:** the lease runs out and the next tick reclaims the job as a retry (AC-6).
- **Tidy result empty or longer than 500 characters:** state "Couldn't tidy". Only the original shows.
- **Mixed Tagalog and English note:** tidied to English. Part names, numbers and codes are kept exactly (checked as above).
- **Provider returns 429:** counts as a failure for the pause and is logged `RATE_LIMITED`. The job waits, and a manual run answers 503 `AI_UNAVAILABLE` (the provider's limit is not the person's daily limit, which answers 429 `AI_RATE_LIMITED`).
- **Embedding model switched:** suggestions made with the old model are out of date; matches and hints use words until `ai:embed-all` or the catch up job has embedded them again. The catch up job covers only its window, so the switch note says to run `ai:embed-all`, which also queues the open tickets.
- **Settings changed (a threshold):** applies to the next job or search. Stored suggestions are not recomputed.
- **Draft with AI on issues that are linked meanwhile:** allowed, with sources kept as given; the publish offer to link them skips issues already linked.
- **A Known fix suggestion shown on several surfaces or devices:** `shown_at` is stamped once; the offer row follows spec 0044's one row per issue and fix.
- **Analytics when the AI module is off:** the AI tab answers `MODULE_DISABLED` as today.

**Critical test scenarios**:
- **Happy path:** create a ticket with two issues. The job stores two suggestions in one generation call: a Known fix with notes and an AI guess (AC-6 to AC-8, AC-10). Use this fix on the first links it, fills the checklist and stamps accepted (AC-11).
- **AI down:** the fake provider fails three times. The pause opens across the service, a manual run answers 503 `AI_PAUSED`, hints and search answer `meaning: false` with word results, and the ticket surface shows spec 0044's word matches with no AI part (AC-2, AC-3, AC-18). After the pause, two server copies call at once: only one trial runs.
- **Job queue:** a job whose lease ran out is reclaimed; a retry meeting a waiting job merges into it; a manual run while a job only waits is not busy; a result whose issue text changed during the call is dropped (AC-6, AC-12).
- **Daily limit:** the 31st manual run in a Manila day answers 429, and background jobs never count (AC-4).
- **Stale accept:** the issue text is edited, then Use this fix with the old suggestion answers 409 `SUGGESTION_STALE` (AC-11, AC-13).
- **Tidy:** a reply that adds "3 mm" not in the original is thrown away. A close without a pick fills "Original kept". A send back with a changed note clears the check (AC-21, AC-23, AC-24).
- **Repeat link by meaning:** "truck won't stop" 12 days after a closed "brakes fading" issue on the same truck (different words, no shared fix) gets the link from the job with `repeat_match` set. The same text on another truck does not. A word link by same category that meaning rejects is cleared; one by same linked fix stays (AC-17).
- **Rates:** a fix first offered by word search, then shown as match 1 and accepted: used ÷ shown stays at or below 100%, and a `LINKED` suggestion is never counted (AC-26).
- **Permission:** a Mechanic (no `ticket.verify`) gets 403 on the fix note route. A caller without `knowledge.edit` gets 403 on drafts and flag review, and an unreadable ticket answers 404 (AC-30).
- **Unsafe flag:** hides the AI part for every caller; "Suggest again" makes a new suggestion that stays hidden too; removing the flag does not unhide; Keep showing restores both (AC-27).
- **Learning loop:** the next prompt for a flagged issue contains the flag reason (AC-28).
- **Draft:** hours are the median of the sources, and AI part names not on half the tickets are absent; a second Draft with AI on the same group answers 409 `DRAFT_EXISTS` (AC-20).

**Seed data** (spec 0032 rules: every table and state, reasoned counts, never even splits):
- **Suggestions:** on every issue of tickets created in the last 90 days, the AI's go live date in the story. Earlier tickets have none.
- **Kinds:** a Known fix suggestion where the seeded problem has a catalog entry (about 70% of issues, because the catalog covers the common faults), otherwise an AI guess.
- **Shown:** `shown_at` on about 90% of Known fix suggestions by meaning (some tickets nobody opened in time), between ticket creation and work start.
- **Accepted:** on about 60% of shown Known fix suggestions whose issue is linked to that entry, stamped by the assigned mechanic between ticket start and work start. The rest show as offered and skipped; their AI offer rows are upserted onto spec 0044's seeded rows (run after 0044's seed), which feeds its skip rule.
- **AI part failed:** about 2% of suggestions (provider hiccups).
- **Flags:** on about 3% of suggestions with AI parts, by reason: Too vague 40%, Wrong parts 25%, Wrong problem 20%, Other 10%, Unsafe 5%. That gives at least one Unsafe: one issue hidden with a later suggestion also hidden and the flag still open, and one resolved Keep showing.
- **Repeat links:** spec 0044's seed makes the word links. This seed adds a few links by meaning (with `repeat_match`) where the same truck came back within 30 days with different words for the same catalog problem.
- **Tidy states:** on closed tickets of the last 90 days, about 55% Used, 15% Edited, 25% Original kept and 5% Couldn't tidy. Tickets in For verification have Ready tidies (amendment 2026-12-08: none Waiting, since a seeded one has no job and would never end). Seeded tidy text is a hand written clean variant per catalog problem.
- **`ai_calls`:** derived from the seeded suggestions, tidies and drafts, plus about 8 hint calls per ticket created in the last 30 days and a light share of search calls. The failure rate stays under 3%.
- **`ai_drafts`:** 2 draft known fixes made from Recurring problems groups, left unpublished for the demo (they show as AI drafts in To review).

## Build plan

Starts after spec 0044's build (its migration, offers, `/search`, editor path, reason list, To review sources and repeat link must exist). Tracer Bullet, backend first, since the look of the AI part on the ticket waits for the ticket page redesign boards, which do not block milestones 1 to 8. Each milestone ends green: lint, build, unit tests on the fake provider, and `npm run openapi` when routes change. Verify and test of the UI wait for lock in, per the team rule.

1. **Provider seam:**
   - `AiProvider` returns usage, schemas move to plain JSON Schema, `GeminiProvider` is updated, and a new `OllamaProvider`, the `AI_PROVIDER` factory and the env variables are added;
   - `ai_calls` writer, `ai_provider_state` pause with the single trial, daily limit;
   - the AC-29 settings and `requires`, and the compose profile.

   Satisfies **AC-1**, **AC-2**, **AC-4**, **AC-5**, **AC-29**.
2. **Migration and data:**
   - all new tables and issue columns, the backfill of checked notes, and dropping the two diagnosis tables;
   - knowledge entry embeddings, with the catch up job and `ai:embed-all` covering entries;
   - the `ai_jobs` queue and its worker (lease claim, crash reclaim, retries and merge, pause aware, write only if unchanged, nightly cleanup, `JobName` entries for `reportJobFailure`).

   Satisfies **AC-6**, **AC-25** (backfill), **AC-35**.
3. **Suggestions:**
   - the pipeline (base fix, similar cases, history, flags, one call per ticket, validation, prices);
   - GET and POST suggestions with the four states, `shown`, enqueue on every AC-6 trigger, and the out of date rule;
   - `suggestionId` on the link route with the accept stamp;
   - removing the diagnosis routes and service.

   Satisfies **AC-3**, **AC-6** to **AC-14** (AC-10a, AC-10b included), **AC-30**.
4. **Hints, warnings and the repeat link by meaning:**
   - `POST /vrms/ai/hints` with the word fallback through spec 0044's `/search`;
   - AI offers in spec 0044's shape on the create, add, edit issue and referral accept paths;
   - the meaning step of the repeat link in the job, closed tickets included.

   Satisfies **AC-15** to **AC-17**.
5. **Search and grouping:**
   - the reciprocal rank fusion helper inside spec 0044's `/search` and in Repair history;
   - grouping by meaning for Recurring problems with the word fallback.

   Satisfies **AC-18**, **AC-19**.
6. **Note tidy:**
   - the TIDY job on send for verification and its validator;
   - the fix note route, the close fill in `applyStatusMove`, and send back clearing;
   - the checked note read everywhere (case summaries, prompts, spec 0044 views).

   Satisfies **AC-21** to **AC-25**.
7. **Flags, drafts and numbers:**
   - flag routes, the two To review sources (AI flags, AI drafts) registered with spec 0044, review, the Unsafe hide per issue, the learning loop;
   - `POST` and `GET /vrms/ai/drafts` through the spec 0044 editor path;
   - the new `/vrms/ai/stats` from suggestion rows.

   Satisfies **AC-20**, **AC-26** to **AC-28**.
8. **Seed:** rewrite `ai.seed.ts` to the shares above, and remove the diagnosis history. Satisfies **AC-36**.
9. **Web UI (after the ticket page board is locked):**
   - the AI part inside spec 0044's known fix surface (match 1, AI notes, the guess, polling) and "Suggest for all issues", removing `AiDiagnosisSection`;
   - hints and warnings in the form, the issue dialog and the referral sheet;
   - the sign off tidy pick, the Flag dialog, the AI flags and AI drafts panels in spec 0044's To review;
   - the Analytics AI tab headline.

   Satisfies **AC-3**, **AC-10** to **AC-16**, **AC-22**, **AC-26**, **AC-27**.
10. **Phone app (shared Expo app, after the mock):** the AI part on the issue screen, To check tidy pick, Draft with AI with the read only draft preview, the AI flags review, and hints where issue text is edited. Branch from `development`, with a PR into it. Satisfies **AC-31** to **AC-34**.
11. **Sweep:** lint, build and typecheck in every touched repo, `openapi:check`, and `/sync` for the AGENTS.md lines (the AI module row, the new settings and the checked note rule). Satisfies all ACs as a check.

## Consequences

**Positive**:
- The knowledge base becomes the AI's memory. Most cards show a proven, checkable fix, and the AI only fills gaps, clearly marked.
- AI never blocks work: the pause, the word fallbacks and the background jobs keep every page and save working when AI is down.
- Real outcome numbers (used, repeat repair) replace star ratings, and one repeat link (spec 0044's, sharpened here by meaning) serves both specs.
- WL-E7's optional local AI is met, and the provider seam is proven by a second adapter.

**Negative / tradeoffs**:
- Seven new tables, eight new issue columns and a worker add moving parts; the queue and the pause need careful tests.
- Background suggestions spend quota on every new ticket, even ones nobody opens. The `ai.background_suggestions` switch is the brake.
- Ollama on a laptop CPU is slow (tens of seconds per call), fine for background jobs and demos, poor for manual runs.
- Dropping the diagnosis tables loses old stored diagnoses. Acceptable because every environment holds seed data only.
- The feature touches the shared phone app and spec 0044's editor, offers, search, To review and ticket surface, so it builds after spec 0044.

**Neutral**:
- `ai_issue_suggestions` keeps history per issue, so its size grows with tickets. Retention can follow the ticket data, no separate rule now.
- The AGENTS.md "20 runs an hour" and "AI diagnosis" lines become stale and are updated by `/sync`.

## Migration plan

**Strategy**: one release, feature switched by settings.
**Phases**:
1. The migration adds the new tables and columns, backfills checked notes, and drops `ai_diagnoses` and `ai_diagnosis_feedback`. The same release removes the diagnosis code and the seed writer.
2. After deploy on each environment: `npm run ai:embed-all` (now includes known fixes), then the reseed on staging (its run already calls `ai:embed-all`).

**Rollback**: switch `ai.background_suggestions` and `ai.note_tidy` off, or the AI module off; every AI path then falls back to words. A code revert needs the previous migration state restored from backup, because the drop is one way.
**Risks**: the build order is fixed (spec 0044 first), so nothing here guards against 0044's tables being missing. The lease length must stay above the longest call timeout (`OLLAMA_TIMEOUT_MS`); the worker checks this at startup and logs a warning when it doesn't.

## Follow-up

- [ ] Board round (R2, decided): the AI part on the ticket comes from the ticket page redesign boards being drawn now (one known fix surface, shared with spec 0044); the sign off tidy, web and phone, gets its board in the same work. Milestone 9 waits for them; milestones 1 to 8 do not.
- [ ] Spec 0044 builds first and provides: the offer table and shape, the reason list, the repeat link with its word matcher and window setting, `/vrms/knowledge/search`, the editor create path that Draft with AI calls, To review with its sources and count, and the ticket's known fix surface. Known fix editing stays web only; this spec builds the phone's read only draft preview (AC-33).
- [ ] Spec 0032's AC-15 (AI history) is replaced by AC-36 here; add a "changed by VRMS spec 0042" note to spec 0032.
- [ ] PM list for Jira: WL-E7 becomes "Gemini hosted, optional local Ollama by setting"; the per ticket AI diagnosis becomes per issue suggestions; thumbs and stars become outcomes and Flag; "Run AI review" stays dropped (spec 0013).
- [ ] Scope row 3's notes (embed known fixes, grouping by embeddings, `requires`) are done by this spec; row 47's box text goes to the lead.
