# Reports & AI

Jira WL-E6 and WL-E7. Back to [index](index.md).

## Slice 6: Reports & AI

### 45. Reports module with filters & export · in-progress
WL-601 and WL-602. One place for every export, with filters and a preview.
**Done when:** old export buttons are gone, filters cover date range, status, vehicle, mechanic, issue type, priority and in house vs outsourced, CSV and Excel export match the preview, large exports don't time out, and every export is logged.
- Note (2026-11-03): from feature 23. Ticket exports should carry the verifier's name and time (`verifiedByName`, `verifiedAt`), and a verifier filter like the one on History (`verifiedBy` on `GET /vrms/repairs/history`).
- Note (2026-11-03, replan): from spec 0020. Availability reports can join `vehicle_changes` on `repair_ticket_id`. Superseded by spec 0041: since spec 0029 the truck status is VMMS's, so days in the shop come from ticket intervals.
- Note (2026-11-27, from spec 0030): add due date, Overdue, and on time versus late to the reports and their export (WL-207's "shown in reports").
- Note (2026-12-05, `/architect`): spec [0041](../../specs/vrms/0041-reports/index.md), with row 46 built together. Its own Reports page (Insights, under Analytics) with 8 ready made reports, server side definitions feeding the paged preview, streamed CSV, Excel (About and Issues sheets) and PDF (2,000 rows), a column picker, saved reports shared with everyone who has Reports, and subscriptions (daily, weekly, monthly or yearly: in app plus email with counts and a link). Three welinc-auth keys (`reports.view`, `reports.export`, `reports.manage`), a Reports audit category, two tables (migrations `20261209000000_report_indexes`, `20261209010000_saved_reports`). The Analytics Reports tab and jsPDF go. Spec 0039's Labour section becomes Mechanic workload columns.
- Note (2026-12-16, from spec 0051): Completed repairs accepts a `model` filter, shown as a removable chip. Built under row 80.
- [x] Design it (spec): `/architect reports module`
- [x] Build it: `/develop reports` (2026-12-11 check: all milestones merged)
  - [x] Thread: the welinc-auth keys, the report engine with Overdue tickets, the Reports page, preview, filters and phone cards (AC-1, AC-2, AC-4, AC-8, AC-14, AC-15, AC-17, AC-31 to AC-34, AC-41, AC-42) (shipped: be #136, #146 to #148, web #133 and later)
  - [x] Export and audit: CSV, Excel and PDF writers streamed, caps, throttle, file names, REPORT_EXPORTED and the Reports audit category (AC-18 to AC-26) (shipped: be #136, #146 to #148, web #133 and later)
  - [x] The other seven reports and the column picker (AC-6, AC-7, AC-9 to AC-13, AC-16, AC-20) (shipped: be #136, #146 to #148, web #133 and later)
  - [x] Saved reports and subscriptions: the migration, routes, Save, Share and Copy flows, the job, notifications, email and setting (AC-3, AC-27 to AC-30, AC-35 to AC-40) (shipped: be #136, #146 to #148, web #133 and later)
  - [x] Retire the Analytics exports, seed and OpenAPI (AC-5, AC-43) (shipped: be #136, #146 to #148, web #133 and later)
- [ ] Verify it: `/check verify reports` (waits for lock in)
- [ ] Test it: `/test reports` (waits for lock in)
- [ ] Polish it (optional, ask first): `impeccable` · `web-design-guidelines` · `break-ui` (huge result sets, empty filters, long names)

### 46. Ready made reports · in-progress
WL-603. The specific reports management asks for (outsourced cost, mechanic workload, overdue tickets, repairs per vehicle as a start).
**Done when:** each confirmed report type has its own view and export.
- Note (2026-12-05, `/architect`): designed and built with row 45 in spec [0041](../../specs/vrms/0041-reports/index.md). Eight reports: Repair tickets, Active repairs (FR-001), Overdue tickets (FR-002), Completed repairs (monthly), Repair costs (by month or year, FR-004), Repairs per vehicle, Mechanic workload, Outsourced repairs. Their boxes live on row 45.
- [x] Build it: tracked on row 45 (`/develop reports`, milestone 3) (shipped with row 45)
- Note (2026-12-12): report schedules pick their days of the week (migration `20261216000000_report_schedule_days`), and the audit log exports as a weekly PDF. Built and merged: backend-vrms #171, web-vrms #150.

### 47. AI repair suggestions · in-progress
Jira WL-E7 says optional local AI (Ollama); the code uses Gemini. Decide the provider and what the suggestion feature must do, building on feature G.
**Done when:** the provider is recorded, suggestions appear on the ticket from the chosen provider, and the app still works when AI is down.
- Note (2026-10-25): the AI is being rebuilt inside welinc-backend-vrms (see feature 3), so this builds on that rework and grounds its suggestions on the spec 0007 knowledge base, not on feature G. Design feature 3 first.
- Note (2026-10-31): spec 0013 moves the AI as is and leaves these ideas here. This feature owns the knowledge base grounding, triage while typing, search by meaning, note cleanup, drafted entries, duplicate warnings and the AI panel and feedback redesign. When grounding lands, declare `module.ai` as requiring `module.knowledge`.
- Note (2026-11-08, replan): from spec 0024. The AI card stays per ticket next to the issues; a diagnosis per issue would need new AI endpoints. Decide it here or in its own spec.
spec [0042](../../specs/vrms/0042-ai-repair-suggestions/index.md) · code in `welinc-backend-vrms/src/modules/ai/`, `welinc-web-vrms/src/features/repair/`, `welinc-web-vrms/src/features/knowledge-base/`, `welinc-mobile-vrms_vmms/vrms/`
- Note (2026-12-05, `/architect`): spec 0042 accepted, cross checked together with spec 0044. Builds after feature 15's spec 0044, using its offers, `/search`, To review, the repeat link and the ticket's known fix entry (no separate AI card; on the ticket an "AI guess" button opens a popup). Gemini is hosted; Ollama can be switched on by setting.
- [x] Design it (spec): `/architect AI repair suggestions`
- [ ] Build it: `/develop AI repair suggestions`
  - [x] Provider, pause, daily limit, usage log, settings; migration, known fix embeddings and the leased job worker (AC-1, AC-2, AC-4 to AC-6, AC-25, AC-29, AC-35) (shipped: be #139, web spec 0042 commits)
  - [x] Suggestions per issue and Use this fix, typing hints and warnings, the repeat link by meaning, search by meaning and grouping (AC-3, AC-6 to AC-19, AC-10a, AC-10b) (shipped: be #139, web spec 0042 commits)
  - [x] Note tidy, flags, Draft with AI, outcome numbers and the seed (AC-20 to AC-28, AC-36) (shipped: be #139, web spec 0042 commits)
  - [x] Web UI after the ticket page board is locked (AC-10 to AC-16, AC-22, AC-26, AC-27) (shipped: be #139, web spec 0042 commits)
  - [ ] Phone app, full parity with the read only draft preview (AC-31 to AC-34)
- [ ] Verify it: `/check verify AI repair suggestions` (waits for lock in)
- [ ] Test it: `/test AI repair suggestions` (waits for lock in)
- [ ] Polish it (optional, ask first): `web-design-guidelines`

### 54. Account changes view · planned · from spec 0009
Admins see who changed an account and what changed, on the Users page, from the `GET /auth/users/:id/changes` endpoint spec 0009 already built.
**Done when:** an admin opens a user and sees their change record (who, when, what), newest first, with empty, loading and error states, and only admins can read it.
- Note (2026-10-28): enrolled from spec 0009's follow up. Feature 5 scopes the endpoint by system first, so build this after it. Small and frontend led, so likely no spec.
- [ ] Build it: `/develop account changes view`
- [ ] Polish it (optional, ask first): `web-design-guidelines` · `break-ui` (many changes, long values)

### 80. Comebacks per part and truck model, parts list · in-progress · from spec 0051
Panel ask 1 (final defense, Dec 12): a comeback rate per guide measures the issue, not the guide. Guides show use instead; comebacks are judged per part and per truck model, with a Parts list and keep on hand hints.
**Done when:** guides show only "Used on N repairs, last used D" (header, library, phone) with no comeback rate or note; Analytics has a Truck model filter, By truck model in Comeback rate, and Parts replaced as an eighth number (by garage and model, Most replaced parts with Needed again, Keep on hand); Settings has a Parts list (free text still allowed, exact names link).
- Note (2026-12-16, `/architect`): spec [0051](../../specs/vrms/0051-parts-and-stock-hints/index.md), accepted. Needed again = the same truck got the same part again within the comeback window. The `LOW_RATE` Needs review rule, the "Most came back" sort and the two guide rate settings go. Migration `20261217100000_parts_list`. Strands A (guides) and B (model filter) first, no migration; then C (parts). About 5 days of work.
- [x] Design it (spec): `/architect parts and comebacks` (2026-12-16)
- [x] Build it: `/develop parts and comebacks` (shipped 2026-12-16 and 17, on staging; live check fixes in web #177)
  - [x] A. Guides show use: backend, web, phone (AC-1 to AC-8) (backend #184, web #173, phone #66)
  - [x] B. Truck model filter and comebacks by model: backend, web (AC-17 to AC-21, AC-32) (backend #185, web #174)
  - [x] C. Parts list, Parts replaced, Needed again, Keep on hand: backend, web (AC-9 to AC-16, AC-22 to AC-31, AC-33, AC-34) (backend #186, web #175)
  - [x] Staging: `parts:from-history --apply` or reseed (AC-35) (reseeded 2026-12-17: 73 parts)
- [ ] Verify it: `/check verify parts and comebacks` (waits for lock-in)
- [ ] Test it: `/test parts and comebacks` (waits for lock-in)
