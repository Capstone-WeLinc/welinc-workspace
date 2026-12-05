# 0042. AI repair suggestions: rationale

## Context

Spec 0013 moved the AI into welinc-backend-vrms as is: one "AI diagnosis" per ticket. A run sends all the ticket's issues as one text, the truck's last 5 tickets and up to 5 similar past issues to Gemini, and stores one JSON answer with thumbs and stars feedback.

Three problems follow from that design:
- **The knowledge base is ignored.** The spec 0007 library of proven fixes, with steps, parts and safety notes, is never used by the AI, so the AI guesses even when the shop already knows the answer.
- **One answer for many issues.** A ticket with brakes and a wiring fault gets one mixed answer that cannot be applied to either issue.
- **Fixed limits and no way back from a failure.** The limits are constants in code, and a failed provider simply shows an error.

Scope row 47 also owns ideas collected since October:
- triage while typing;
- search by meaning;
- note cleanup;
- AI drafted known fixes;
- duplicate warnings;
- grouping by embeddings;
- a feedback redesign.

Jira WL-E7 asks for optional local AI (Ollama), and the project rule says the AI must stay optional and its knowledge base thresholds must be settings. Predictive maintenance belongs to VMMS, not here.

These forces shape the decision:
- The free Gemini tier (about 100 embedding texts a minute and 1K a day) has to survive a 200 record demo.
- Staging has no GPU.
- Every VRMS page is being redesigned, and the ticket detail page (spec 0024) is dense on purpose.
- Mechanics work from the shared phone app.
- Spec 0044 is redesigning the knowledge base page at the same time and owns its offer rows, editor and Review place.

## Options considered

### Option 1: Known fix first suggestions per issue, made in the background (chosen)

Each issue gets one card built on the closest known fix, with AI notes on top, or a clearly marked AI guess when nothing matches. Background jobs prepare the card. Typing hints, search and grouping use embeddings, with word fallbacks. Note tidy and drafting keep a person in charge. Outcomes and flags replace ratings.

**Pros**:
- Most answers are checkable proven fixes, and the AI fills only the gaps.
- Suggestions apply to the exact issue ("Use this fix").
- The app works fully when AI is down.

**Cons**:
- Many new parts: seven tables, a worker, a shared pause, and coordination with spec 0044 and the phone app.
- Background jobs spend quota on tickets nobody opens.

### Option 2: Redesign the per ticket diagnosis card and add grounding

Keep one diagnosis per ticket, add matching known fixes to its prompt, and restyle the card.

**Pros**:
- Smaller change, and keeps the existing tables.

**Cons**:
- A mixed answer still cannot be applied to an issue, and it gets vaguer as issues grow.
- Typing hints, the repeat rule and outcome tracking per fix would still need per issue data.

### Option 3: Hosted AI everywhere, generated on every keystroke

Generate a category, priority and cause live while typing, and on every page view.

**Pros**:
- The richest live experience.

**Cons**:
- Burns the free quota in minutes, takes 1 to 2 seconds per pause, and fails badly when the provider is down.

### Option 4: Local AI only (Ollama as the main provider)

Run every AI feature on Ollama, as WL-E7's wording suggests.

**Pros**:
- No data leaves the system, and there are no quota limits.

**Cons**:
- Staging has no GPU, so calls on a CPU take tens of seconds. Hosting a GPU would spend the credit that ends Dec 18.

## Rationale

Option 1 answers each force in Context:
- **Grounding.** The knowledge base is where the shop's real experience lives. Leading with it makes the AI checkable, and the "AI guess, check it" label is honest when there is nothing to lean on.
- **Per issue.** Per issue cards match how the work is already organised (checklist, "What fixed it" and the known fix link are all per issue).
- **One call.** One generation call per ticket keeps the quota use the same as today's single diagnosis.

**Resilience.** Background jobs, a shared pause and word fallbacks are what make the AI optional in practice, not only in name. A busy demo or a provider outage then hides AI notes instead of breaking pages.

**Provider.** Gemini stays hosted, because it is free at this volume and does both embeddings and generation in one key (spec 0013). Ollama behind the same seam meets WL-E7, proves the seam, and gives a no key fallback on a laptop. Groq was rejected because it has no embeddings. Azure OpenAI was rejected because it would spend the credit that ends Dec 18.

**Feedback.** Feedback moved from thumbs and stars to outcomes, at the engineer's direction. "Use this fix" and a later repeat repair on the same truck say more than a rating. A small Flag keeps a way to report a bad or unsafe note.

**Note tidy.** Also at the engineer's direction, the tidy runs in the background and the chief checks it at sign off. The mechanic's original note stays the record, and only checked text teaches the library and the AI.

**Spec 0044.** One repeat link and one window setting are shared with spec 0044, which builds them first (word matcher, works with AI off); this spec adds the match by meaning, so the known fix library and the AI never disagree about the same truck.

## Decisions made with the engineer (2026-12-05)

| # | Question | Pick |
|---|---|---|
| Q1 | Provider | Gemini hosted, Ollama adapter by one setting |
| Q2 | Per issue or per ticket | Per issue, one "Suggest for all issues" call |
| Q3 | Grounding | One card: known fix as the base with Use this fix; AI notes marked; "AI guess, check it" only with no match (threshold a setting) |
| Q4 | AI down | Shared pause; known fixes still show; AI notes hide; search falls back to words; per person daily limit a setting |
| Q5 | Typing | Up to 3 known fixes by meaning, embeddings only |
| Q6 | Warnings | "Already open: TKT-x", "Repeat repair: same fix closed N days ago"; never "duplicate" or "comeback" |
| Q7 | Search by meaning | KB search, issue picker, Repair history; repairs list stays words |
| Q8 | Grouping | By meaning, words as the fallback |
| Q9 | Note cleanup | Background tidy, chief picks Use, Edit or Keep original at sign off; original never changes; only checked text reaches the library |
| Q10 | Drafted fixes | Draft with AI; a person publishes |
| Q11 | Feedback | Outcomes (accepted, repeat repair) plus Flag with reasons; Unsafe hides; chief sees rates per fix |
| Q12 | Phone | Full parity, built after the mock |
| Q13 | When AI runs | Background queue, manual Suggest again |
| Q14 | Storage | New per issue suggestion table; old diagnosis tables dropped; seed rewritten |
| Q15 | Tidy storage | Fields on the issue; close without a pick keeps the original; send back with a changed note reruns |
| Q16 | Repeat rule | Stored link, one shared window, rates from rows |
| Q17 | Flags | One per person, Unsafe hides, one Review place, learning loop |
| Q18 | Settings | The full list plus two switches |
| Q19 | Permissions | No new keys (publishing needs spec 0044's `knowledge.publish`) |
| Q20 | Usage log | `ai_calls` drives the limit, the pause and the numbers |
| R1 | Wording with no ticket yet | "Already listed: issue 1" on an unsaved form; "Already open: <repair number>, issue 2" where a ticket exists |
| R2 | Look on the ticket | The AI part sits inside spec 0044's one known fix surface per issue; its look comes from the ticket page redesign boards (and the sign off tidy, web and phone); the backend does not wait |

## What the code showed before the questions

- `diagnosis.service.ts`: one run per ticket, a 60% similarity floor, a limit of 20 runs an hour, a 30 second transaction with an advisory lock per ticket; constants in code.
- `ai-provider.ts`: the seam already exists (`embed`, `generateJson`, `configured`), with schemas in Gemini's own format.
- `knowledge.tuning.ts`: word search at 0.3, word grouping at 0.4; the four business values are already settings (spec 0012).
- Repeat repairs exist only as a category count on close, sent to VMMS (spec 0029). One open ticket per truck is enforced at create.
- The phone app has no ticket creation. "What fixed it" is typed on the send for verification screen, and the chief reviews on To check.

Cross check of 2026-12-05 (with spec 0044) applied: one known fix surface on the ticket (no separate AI card), spec 0044's reason list and offer shape, rates from this spec's own suggestion rows, a leased job queue, the repeat link and its window moved to spec 0044 (built first), hybrid search inside 0044's `/search`, no category or priority in the AI guess, and an Unsafe hide that covers later suggestions on the same issue until a reviewer picks Keep showing.
