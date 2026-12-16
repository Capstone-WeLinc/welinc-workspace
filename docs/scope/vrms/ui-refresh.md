# UI refresh

Every page, modal and prompt in web-vrms rebuilt on the design system (feature 6). Built UI first (`· Facade`): pages restyle on the data they already have, and screens for features not built yet show their final layout until the slice wires them. These need no spec of their own; `design.md` and the design system spec cover them. Back to [index](index.md).

## UI refresh

### 8. App shell & role badge · done · Facade
Sidebar, header and page frame on the new tokens, with the user's name and role badge (WL-101).
**Done when:** the role badge comes from the token, shows when collapsed and on a 375px phone, and each role has its own badge color.
- [x] Build it: `/develop app shell & role badge`
- [ ] Polish it (optional, ask first): `impeccable` · `web-design-guidelines`
- code in `welinc-web-vrms/src/components/layout/`

### 9. Login & profile pages · done · Facade
Login, OTP, forgot password and profile restyled with clear errors and loading states.
**Done when:** each screen works at 375px and 1280px, errors are inline and readable, and buttons show progress.
- [x] Build it: `/develop login & profile pages`
- [ ] Polish it (optional, ask first): `impeccable` · `web-design-guidelines` · `break-ui` (long names and emails, error text)
- code in `welinc-web-vrms/src/features/auth/`
- Note (2026-10-22): login, OTP and forgot password are the shared portal's screens, so they moved to feature 50. This feature covers what web-vrms owns: the SSO handoff screen, the standalone fallback login and the profile page.

### 10. Dashboard · in-progress · Facade
Answers "what needs my attention?" first: open, overdue and waiting tickets up top.
**Done when:** stat tiles and lists use the design system, and empty, loading and error states render.
spec [0047](../../specs/vrms/0047-dashboard-by-garage/index.md) (supersedes [0002](../../specs/vrms/0002-dashboard-attention-first/index.md)) · code in `welinc-web-vrms/src/features/dashboard/`, `welinc-backend-vrms/src/modules/vrms/`
- [x] Design it (spec): `/architect dashboard refresh`
- [x] Build it: `/develop dashboard refresh`
  - [x] Data layer: attention helpers on one `fetchedAt`, `useDashboardData` with visible tab polling, refresh state and truncation flag, audit fetch dropped (AC-1, AC-3, AC-13, AC-14, AC-18)
  - [x] Admin view: attention tiles, Needs attention list and empty state, pipeline bar, spend cards with fixed timeframes, exports removed (AC-2 to AC-8, AC-17)
  - [x] Mechanic view: four tiles, urgency ordered work list, banner removed (AC-9 to AC-11, AC-17)
  - [x] States and sweep: skeleton, error and retry, dead widgets deleted, tokens only, 375px and 1280px with axe (AC-12, AC-15, AC-16)
- [x] Verify it: `/check verify dashboard refresh` (2026-10-25: passed; midnight and last month checks not run)
- Note (2026-11-23): picked in the S18 rounds (`Kpis13`, spec 0016 AC-14 and Follow-up): the KPI tiles become K15 `StatCard`s (caption, big mono number, a gold "Needs you" tag when hot, one context line, the whole card a link to the filtered list, no icon), and the dashboard gets a **period and garage filter** so no card says "last 7 days" (the period comes from the filter). S18's sweep restyles the tiles; the filter itself is this feature's work and still needs a ticket line for the PM. Retest after that settles.
- [ ] Test it: `/test dashboard refresh` (deferred 2026-11-02: the UI may be redone, so tests wait until it settles)
- Note (2026-12-10): spec [0047](../../specs/vrms/0047-dashboard-by-garage/index.md) supersedes 0002 and 0022: the three locked boards (Admin garages, Chief garage pulse, Mechanic my work) from one `GET /vrms/dashboard?garageId=` that builds only the sections your permissions allow, refreshed by the live ticket stream. The boxes above are the old build; the build below replaces it.
- [x] Build it: `/develop dashboard by garage` (spec 0047) (2026-12-11 check: merged, be #158, web #141)
  - [x] Web boards on fixtures: response type, Admin garages, garage pulse with Team, Mechanic my work, loading, error per card, empty and one screen fit (AC-4, AC-6, AC-9, AC-14 to AC-23, AC-25) (shipped: be #158, web #141)
  - [x] Backend endpoint: garage check, sections by key, parallel build with limits, shared `isLate`, the two settings (AC-1 to AC-4, AC-8, AC-10, AC-11, AC-24) (shipped: be #158, web #141)
  - [x] Backend sections: pulse, chart, team, Need you kinds and reason order, my work, indexes, unit and db tests (AC-12, AC-13, AC-15 to AC-22) (shipped: be #158, web #141)
  - [x] Web wiring: one call, live refresh and 60 s poll, AC-2 fallback, old components and `attention.ts` deleted, seed check of every Need you kind (AC-2, AC-5, AC-7) (shipped: be #158, web #141)
  - [x] Phone build routine: each native build's APK as a GitHub release (AC-23) (shipped: mobile 2970131)
- [ ] Verify it: `/check verify dashboard by garage`
- [ ] Test it: `/test dashboard by garage`
- [ ] Polish it (optional, ask first): `impeccable` · `web-design-guidelines` · `break-ui` (zero and huge counts, empty lists, long plates)

### 11. Repair list & detail · in-progress · Facade
Ticket list with clear status pills and filters; ticket detail laid out around its one next action.
**Done when:** status badges follow `design.md`, the list works as cards on a phone, and every modal and confirm prompt on these screens uses the shared dialog.
spec [0004](../../specs/vrms/0004-repair-list-detail-refresh/index.md) · code in `welinc-web-vrms/src/features/repair/`, `welinc-backend-vrms/src/modules/vrms/`
- Note (2026-10-22): the list becomes an urgent first queue of open tickets and the detail page is built around one next step button. Like feature 13, this breaks Facade on purpose: spec 0004 adds query params (no migration) in welinc-backend-vrms.
- [x] Design it (spec): `/architect repair list & detail refresh`
- [x] Build it: `/develop repair list & detail refresh`
  - [x] API: list filters, urgency order, mechanic scoping, zero costs, audit `ticketId`, 500 character limits (AC-3, AC-25 to AC-28)
  - [x] Repair list: shared helpers, URL filters, `DataTable` queue, states and refetch on focus (AC-1 to AC-11)
  - [x] Detail layout and next action: two column layout, side panel, status, cancel and unlock dialogs, bottom bar, 409 reload (AC-12 to AC-20, AC-24)
  - [x] Costs, AI and Activity: cost section with edit mode, AI restyle, ticket scoped Activity, old fields removed (AC-21 to AC-23, AC-29)
  - [x] Sweep: lint, typecheck, build, tests, 375px and 1280px with axe for both roles (AC-30)
- [x] Verify it: `/check verify repair list & detail refresh` (2026-10-25: passed; a few value sourcing steps not run)
- [ ] Test it: `/test repair list & detail refresh` (deferred 2026-11-02: the UI may be redone, so tests wait until it settles)
- Note (2026-11-06): the detail page redesign is now feature 65; this Test it waits for it.
- [ ] Polish it (optional, ask first): `impeccable` or `emil-design-eng` (one taste skill per change; motion: status, cancel and unlock dialogs, next action bar) · `web-design-guidelines` · `break-ui` (long plates and notes, 1 and 500 tickets, empty filters)

### 12. Repair form · in-progress · Facade
The new repair form in the stakeholder approved layout (WL-201), with pickers instead of typing.
**Done when:** the form matches the approved mockup, validation is inline, and it is usable with one thumb on a phone.
spec [0048](../../specs/vrms/0048-new-ticket-form/index.md) (supersedes [0005](../../specs/vrms/0005-repair-form-refresh/index.md)) · code in `welinc-web-vrms/src/features/repair/`, `welinc-backend-vrms/src/modules/vrms/`
- Note (2026-12-10): redesigned as the locked three step board (round 8, `design/new-ticket/NewTicket-R8.html`): live due date and work estimate, custom due date, trip check, mechanic load. No migration. Spec 0048 replaces 0005's layout; the 0005 boxes below record the first refresh.
- [x] Design it again (spec): `/architect new ticket form` (2026-12-10, spec 0048)
- [ ] Build it (0048): `/develop new ticket form`
  - [ ] Web: `formatNearDateTime` and the due mirror with shared vectors (AC-9, AC-19)
  - [ ] Web: three step shell, headers, Create jump, draft, on fixtures at `?v2=1` (AC-17, AC-18, AC-20, AC-21)
  - [ ] Web: steps 1 and 2 with their panels (AC-1 to AC-8)
  - [ ] Web: step 3 cards, Custom calendar, When card, Bill to, Who and mechanic panels (AC-10 to AC-16)
  - [ ] Backend: create gains `dueAt`, `ticket.assign` and garage checks, 90 day cap removed (AC-23 to AC-25)
  - [ ] Backend: `/repairs/new/options`, `/trucks`, `/trips` (AC-1, AC-2, AC-26)
  - [ ] Backend: summary extensions (AC-3, AC-4, AC-7, AC-8)
  - [ ] Backend: `/repairs/new/assignees` (AC-15, AC-16, AC-26)
  - [ ] Web: wire real calls, map errors, switch over and delete the old form (AC-22, all)
  - [ ] Seed check for every panel state (AC-8, AC-12, AC-16)
- [ ] Verify it: `/check verify new ticket form`
- [ ] Test it: `/test new ticket form`
- Note (2026-10-25): no mockup exists in the repo or Jira, so the layout follows `design.md` and the current fields. Frontend only; issue types, saved priority, open ticket counts and Assigned or Open on create stay with feature 18.
- [x] Design it (spec): `/architect repair form refresh`
- [x] Build it: `/develop repair form refresh`
  - [x] Foundations: data router, `toggle-group`, extended `Combobox`, option getter, schema and the options hook (AC-5, AC-7, AC-9, AC-10, AC-12, AC-13, AC-14, AC-22)
  - [x] Form sections: header, Vehicle, Issues, Priority and assignment, Billing, with list loading and failures (AC-1 to AC-15)
  - [x] Submit flow: action bar, summary dialog, create, success and failure handling, in flight lock (AC-15 to AC-21)
  - [x] Leave guard and sweep: `useBlocker` discard prompt, `beforeunload`, legacy code removed, 375px and 1280px with axe (AC-21, AC-23 to AC-25)
- [x] Verify it: `/check verify repair form refresh` (2026-10-28: passed, every step run)
- [ ] Test it: `/test repair form refresh` (deferred 2026-11-02: the UI may be redone, so tests wait until it settles)
- [ ] Polish it (optional, ask first): `impeccable` or `emil-design-eng` (one taste skill per change; motion: summary dialog and pickers) · `web-design-guidelines` · `break-ui` (long descriptions, 10 issues, empty pickers)

### 13. History & audit log pages · done · Facade
Filters, tables and detail views restyled.
**Done when:** both pages use the shared table, filters fit a phone, and empty states explain what to do.
spec [0003](../../specs/vrms/0003-history-audit-log-refresh/index.md) · code in `welinc-web-vrms/src/features/repair/pages/HistoryPage.tsx`, `welinc-web-vrms/src/features/audit-logs/`, `welinc-backend-vrms/src/modules/vrms/`
- Note (2026-10-22): history becomes a month grouped archive and the audit log a day grouped timeline. This feature breaks Facade on purpose: spec 0003 adds a migration and API changes in welinc-backend-vrms.
- [x] Design it (spec): `/architect history & audit log refresh`
- [x] Build it: `/develop history & audit log refresh`
  - [x] Data and write paths: migration with backfills, `CREATED` rows on create, no re-dating on same status saves, detail page kept working (AC-16, AC-16b, AC-17, AC-18b)
  - [x] API: paginated structured audit endpoint and actors list, history date and garage filters with summary, fail closed scoping (AC-2, AC-3, AC-11 to AC-15, AC-18)
  - [x] History page: date range filter, month grouped `DataTable`, summary strip, archive columns and states (AC-1 to AC-8)
  - [x] Audit timeline page, old endpoint removed, 375px and 1280px with axe (AC-9 to AC-15, AC-19, AC-20)
- [x] Verify it: `/check verify history & audit log refresh`
- [ ] Test it: `/test history & audit log refresh` (skipped 2026-10-22: marked done after verify passed)
- [ ] Polish it (optional, ask first): `impeccable` · `web-design-guidelines` · `break-ui` (long actor names, empty months, many rows)

### 14. User management page · in-progress · Facade
User table and its create, edit, deactivate and reset modals.
**Done when:** the page and person dialog match board Users-R4: tabs, combined filters in the address, sortable keyboard list, a summary line, open tickets by due date with the work shown, Reassign all, a Chief's crew, Garages with Undo; and the page stays usable at 375px until its phone round.
spec [0006](../../specs/vrms/0006-user-management-refresh/index.md) · spec [0050](../../specs/vrms/0050-users-page-redesign/index.md) · code in `welinc-web-vrms/src/features/user-management/`, `welinc-web-vrms/src/components/shared/`, `welinc-backend-vrms/src/modules/vrms/config/`, `welinc-backend-vrms/src/modules/vrms/mechanic-work.service.ts`, `welinc-backend-vrms/src/modules/vrms/directory/`, `welinc-backend-vrms/src/auth/`
- Note (2026-10-25): the list sorts what needs attention first, reset emails a code instead of the shared `Password123!`, and deactivating a mechanic with open tickets is blocked. Like features 11 and 13, this breaks Facade on purpose: spec 0006 adds an `email` field (no migration) to `GET /vrms/mechanics/available` in welinc-backend-vrms. welinc-auth is not changed; its gaps are in the spec's Follow-up.
- [x] Design it (spec): `/architect user management refresh`
- [x] Build it: `/develop user management refresh`
  - [x] Foundations and list: status, sort, URL filters, selectable tiles, `DataTable` with states, quiet refetch (AC-1 to AC-8)
  - [x] Create and edit dialog: schema, payloads, create mail failure recovery, email change prompt, errors, discard guard, own row locks (AC-10 to AC-14, AC-22)
  - [x] Account actions: per status menu, reset and setup codes, unlock, reactivate, deactivate, focus return (AC-9, AC-15, AC-17 to AC-21)
  - [x] Open work check: `email` on the mechanics endpoint, fresh match and block, fails closed (AC-16, AC-23)
  - [x] Cleanup and sweep: old code and `Password123!` removed, tokens only, 375px and 1280px with axe, lint, typecheck, build and tests (AC-24 to AC-26)
- Note (2026-10-25): built. welinc-backend-vrms `npm run lint` runs `eslint --fix` and already fails on `development` (203 problems without fix, none in the touched file), so AC-26's backend lint is not green yet; build and the 44 tests pass.
- Note (2026-10-28): spec 0009 shipped `setupEmailSent` and the unlock on reset in welinc-auth, so this page can drop its workaround: simplify AC-10 and merge AC-20's two calls into one. Do it with the verify pass.
- [x] Verify it: `/check verify user management refresh` (2026-10-28: passed; the repair form mechanic picker and most value sourcing steps not run; the Antonio step now uses Juan; backend lint ran as `lint:ci`, not the `--fix` script)
- [ ] Test it: `/test user management refresh` (deferred 2026-11-02: the UI may be redone, so tests wait until it settles)
- [ ] Polish it (optional, ask first): `impeccable` or `emil-design-eng` (one taste skill per change; motion: create, edit and account action dialogs) · `web-design-guidelines` · `break-ui` (long names, unbreakable emails, many users). Feature 52's milestone 3 has landed (the permissions section now lives in Settings), so this is no longer blocked
- Note (2026-12-11): spec 0050 decided the redesign on board Users-R4 (round 4; R3's list kept, dialog reworked). Picks: a busy Chief's dialog scrolls, Reassign all suggests free mechanics first, a crew row opens the mechanic with a back link, the phone version comes after the build. Backend adds read fields only (overdue, ticket work, truck and due, current job start, last job done, last active in VRMS, status dates) with one nullable migration.
- [x] Design it (redesign spec): `/architect users page redesign`
- [x] Build it (redesign): `/develop users page redesign` (shipped: be #163, web #147, gateway CORS workspace #292)
  - [x] Backend: migration, last active, status dates, workload overdue and lead, open tickets work, due, current job and last job done (AC-25 to AC-28)
  - [x] Web: list on a fixture: tabs, combined filters in the address, sort, keyboard, states (AC-1 to AC-11, AC-29)
  - [x] Web: person dialog on a fixture: summary line, open tickets, Reassign step, Garages with Undo (AC-12 to AC-17, AC-22 to AC-24)
  - [x] Web: Chief crew and Reassign all (AC-18 to AC-21)
  - [x] Web: connect the new fields, remove the old parts, sweep (AC-28, AC-30)
- [ ] Phone version: design round at 375px after the build, then build it
- [ ] Verify it (redesign): `/check verify users page redesign` (waits for lock-in)
- [ ] Test it: covers the redesign too (waits for lock-in)

### 15. Known fixes · in-progress · Facade
The knowledge base becomes Known fixes: a checked fix library with symptom search, truck models and pinned trucks, versions, one "fixed first time" number, usage signals and one To review list.
**Done when:** the library, fix page, editor and To review match the locked boards; fixes have versions, part lines and Applies to (truck models, plus specific trucks when needed); each fix shows one "fixed first time" number; the ticket shows one known fix surface per issue; the phone reads Active fixes offline; and every page reads well on a phone and in its empty, loading and error states.
spec [0007](../../specs/vrms/0007-knowledge-base-fix-library/index.md) · spec [0044](../../specs/vrms/0044-knowledge-base-redesign/index.md) · code in `welinc-web-vrms/src/features/knowledge-base/`, `welinc-web-vrms/src/features/repair/`, `welinc-web-vrms/src/features/settings/`, `welinc-backend-vrms/src/modules/knowledge/`, `welinc-backend-vrms/src/modules/vrms/`, `welinc-auth/prisma/catalog/`, `welinc-mobile-vrms_vmms/vrms/`
- Note (2026-10-25): redesigned as a common issues library (Jira WL-704) that fills itself from repairs, instead of a restyle of the fake localStorage SOPs. It also covers feature 41's picker (WL-702) and adds the `CHIEF_MECHANIC` role (the role part of feature 17). Breaks Facade on purpose: a migration in welinc-backend-vrms and an enum change in welinc-auth. No AI; the AI rework (feature 3) builds on it.
- Note (2026-10-25): built on `feat/knowledge-base-refresh` in welinc-auth, welinc-backend-vrms and welinc-web-vrms (not pushed). 73 backend tests pass (29 new); lint, typecheck and build are green in the touched files and repos; axe finds nothing at 375px and 1280px for admin, chief mechanic and mechanic. The local auth database has no migration history (built with `db push`), so its `CHIEF_MECHANIC` migration was applied with `prisma db execute`. One call made during the build: issues linked from a suggestion group are linked even when the new entry is saved as a draft (history), while the picker and the ticket link stay Active only. Verify steps in the spec's `verify.md`.
- Note (2026-10-25): follow up, not part of spec 0007. The ticket's Known fix checklist can only be ticked today. You want it to stay a helper, so each ticket should let you add, remove and reword its own copied steps without changing the knowledge base entry. Needs a small spec (`/architect per ticket checklist edits`) once feature 15 is verified.
- Note (2026-11-10, replan): follow ups from specs 0023 and 0024, none urgent. Check that typical parts and hours are easy to find on the entry page, since the ticket no longer shows them. Move the entry editor's Move up and Move down (`EntryFormSections.tsx`) to the same drag rows the ticket uses, so the two step editors match. Once real data exists, show how often an entry's steps were added to or reworded on tickets, and let a knowledge editor adopt them.
- Note (2026-12-05): spec 0007's boxes are done (designed, built, verified 2026-10-25). Its test box moves into this redesign's Test it.
- Note (2026-12-05, `/architect`): spec 0044 accepted, cross checked together with spec 0042. Builds before feature 47. The repeat repair link and its window setting are built here and work with AI off. The library follows the locked KB-R3-Library board. On the ticket the known fix is a small button on each issue that opens a popup (no panel); its final look waits for the ticket page board.
- Note (2026-12-07): the library list rework and the guide page round 4 (header counts, Applies to counts, usage periods with a custom range, funnel and trend) are merged (welinc-backend-vrms [#142](https://github.com/Capstone-WeLinc/welinc-backend-vrms/pull/142), welinc-web-vrms [#129](https://github.com/Capstone-WeLinc/welinc-web-vrms/pull/129)), after #138, #128 and auth #103. Left: the known fix on the ticket (waits for the ticket board), the phone Known fixes screens, the sweep. Staging shows the graded seed numbers only after a reseed.
- Note (2026-12-16, from spec 0051): a guide's headline is its use, not a comeback rate. The Usage tab lists the repairs that used the guide with no comeback note; Needs review no longer checks a comeback rate; the two rate settings are removed. Built under row 80.
- [x] Design it (spec): `/architect known fixes redesign`
- [ ] Build it: `/develop known fixes redesign`
  - [x] Rename and routes, library and fix page shells on today's data (AC-1, AC-5 to AC-9, AC-7a, AC-14 to AC-16, AC-19)
  - [x] Migration, backfill and seed; components, Applies to truck models and pinned trucks, synonyms; search (AC-2 to AC-4, AC-8, AC-10 to AC-13, AC-21, AC-42, AC-43)
  - [x] Editor, drafts and versions; the publish permission (AC-18, AC-22, AC-25, AC-26, AC-39 to AC-41, AC-44)
  - [x] Repeat link, usage signals and the headline; To review and Needs review (AC-17, AC-20, AC-27 to AC-33, AC-38, AC-49)
  - [x] The known fix on the ticket and parts, after the ticket page board is locked (AC-23, AC-24, AC-34 to AC-37) (shipped: web 5200f07, 0da2abf)
  - [x] Phone Known fixes screens (AC-45 to AC-47) (shipped: mobile #41)
  - [ ] Sweep: tests, lint, typecheck, build (AC-48)
- [ ] Verify it: `/check verify known fixes redesign` (waits for lock in)
- [ ] Test it: `/test known fixes redesign` (waits for lock in)
- [ ] Polish it (optional, ask first): `impeccable` · `web-design-guidelines` · `break-ui` (long fix names and steps, empty library, many To review rows)

### 50. Portal on the design system · dropped · replaced by suite S4 · from spec 0001
Copy the spec 0001 tokens and shared components into `welinc-web-portal` (already React 19, still Tailwind 3), so the SSO portal matches web-vrms. The portal is a shared repo, so agree on it with the other groups first.
**Done when:** the portal runs Tailwind v4, uses only theme tokens, and its login and app picker use the shared components.
- [ ] Design it (spec): `/architect portal on the design system`
- [ ] Polish it (optional, ask first): `impeccable` · `web-design-guidelines`
- Note (2026-10-22): the shared login, OTP and forgot password screens live here, moved from feature 9. Restyling them changes the login for every subsystem.
- Note (2026-10-30): the portal has no app picker yet (it redirects straight to one system). Feature 60 builds it; restyle the picker here only once it exists.
- Note (2026-11-10, replan): dropped, replaced by [S4. App initiated login and launcher](../_root/shared-services.md#s4-app-initiated-login-and-launcher--in-progress). Its branch moves the portal to Tailwind v4, shadcn and tokens with a lint rule against raw colors, and builds the launcher. The login and forgot password keep their gradient and glows on purpose (spec 0007 AC-22), so no further restyle is planned. Kept here for history.

### 51. Analytics page · in-progress · Facade
One screen: pick a number, and the pane explains it by trend, garage, issue type and truck. Split from feature 15.
**Done when:** the seven numbers follow the Dates, Garage and Issue type filters and compare with the period before, "See these repairs" opens a matching report, Chief Mechanics see the page, spend stays hidden without the cost right, and it reads well on a phone and in its empty, loading and error states.
- Note (2026-10-29): the page silently swapped in sample numbers when any of its nine calls failed, so CSV and PDF exports could carry fake data.
- Note (2026-10-31, replan): feature 3 (spec 0013) fixed that: the sample data fallback is gone, and the page has error and empty states and a guarded export. What is left here is the token and chart restyle, and a phone check. Skip this if it looks fine to you.
- Note (2026-12-08, `/architect`): spec 0043. The old tabs, charts, risk table and nine routes go. In house vs outsourced becomes a split in two charts. No migration. After the deploy, a suite admin turns on "See the Analytics page" for Chief Mechanic in the portal (the catalog sync doesn't change existing cells).
- Note (2026-12-16, from spec 0051): eight numbers: Parts replaced added after Fixed first time; a Truck model filter; By truck model in Comeback rate. Built under row 80.
spec [0043](../../specs/vrms/0043-analytics-refresh/index.md)
- [x] Design it (spec): `/architect analytics refresh` (2026-12-08)
- [x] Build it: `/develop analytics refresh` (2026-12-11 check: all milestones merged)
  - [x] Web: the page on a fixture, phone screens, chart colours (AC-1 to AC-4, AC-7 to AC-12, AC-17, AC-19, AC-20)
  - [x] Auth: `analytics.view` on by default for Chief Mechanic (AC-15)
  - [x] Backend: the new routes, the minimum setting, two report filters, seed check (AC-3, AC-5 to AC-9, AC-12, AC-14 to AC-16)
  - [x] Web: connect the routes, report links and filters, remove the old page (AC-8, AC-13 to AC-16, AC-18, AC-21)
  - [x] Backend: remove the nine old routes (AC-21) (shipped: be #156)
- [ ] Verify it: `/check verify analytics refresh` (waits for lock-in)
- [ ] Test it: `/test analytics refresh` (waits for lock-in)
- [ ] Polish it (optional, ask first): `impeccable` · `web-design-guidelines` · `break-ui` (extreme costs, empty charts, long garage names)

### 64. Audit log page redesign · in-progress · Facade · from spec 0021
You find the current Audit log page ugly, and want it redone. It should be redesigned on top of the trail from feature 24, not just restyled. No new page: it replaces `/audit-logs`.
**Done when:** the page has a new layout you signed off on, its Change filter comes from the backend's own list (`GET /vrms/audit-log/choices`), the busy step tick and photo rows don't bury status and cost changes, and it reads well at 375px and 1280px in its empty, loading and error states.
- Note (2026-11-04): build after feature 24 (spec 0021) ships its categories, filters and catalog. Decide the design source in the spec. Consider sharing the event renderer with feature 32 (the per ticket timeline).
- Note (2026-11-08, replan): from spec 0024. Group one checklist save's step rows in Activity (a save can write up to about 40 rows, spec 0023).
- Note (2026-11-10, replan): from spec 0023. Include its four new checklist event types in the Checklist chip.
- Note (2026-11-12, replan, from suite spec 0011): the day grouped row style built for My profile Recent activity and the Users Activity dialog can be reused here.
- Note (2026-11-23): your direction so far (carried in the handoffs since Nov 21, parked): a filterable table with a side panel for a row's changes (the GitHub, Okta and Stripe pattern), and two tabs, Timeline and **Deliveries** (feature 56's integration message record). No board exists yet: offer clickable mockups on the S18 look when this starts. Build it on spec 0016 (tables, side sheet, states).
spec [0045](../../specs/vrms/0045-audit-log-redesign/index.md) · code in `welinc-web-vrms/src/features/audit-logs/` and `welinc-backend-vrms/src/modules/vrms/audit-log/`
- Note (2026-12-08): spec 0045 decided it on board AuditLog-R2: one table with a docked panel, runs of ticks and photos folded into one row, filters in the address, CSV export, and Deliveries in the same look.
- Note (2026-12-10): spec 0045 accepted on board AuditLog-R3-A: the page follows the top bar garage picker (no Garage filter of its own), a Chief sees only their garage and no Deliveries tab, moved tickets and garage changes get their own rows and a panel note, and the December style. New AC-26 to AC-29.
- [x] Design it (spec): `/architect audit log page redesign`
- [x] Build it: `/develop audit log page redesign` (2026-12-11 check: all milestones merged)
  - [x] Web: the page on a fixture (AC-1 to AC-14, AC-18 to AC-23) (shipped: web #143, #145)
  - [x] Backend: index migration, new routes, export, deliveries (AC-2, AC-3 to AC-9, AC-12 to AC-19, AC-24) (shipped: be #159)
  - [x] Web: connect the routes, remove the old parts (AC-2, AC-15 to AC-17, AC-20, AC-21, AC-25) (shipped: web #143, #145)
  - [x] Backend: remove the three old routes (AC-25) (shipped: be #160)
- [ ] Verify it: `/check verify audit log page redesign` (waits for lock-in)
- [ ] Test it: `/test audit log page redesign` (waits for lock-in)
- [ ] Polish it (optional, ask first): `impeccable` · `web-design-guidelines` · `break-ui` (long actor names, many step ticks, long remarks, empty filters)

### 65. Ticket detail redesign · in-progress · Facade · from feature 11
A ticket can carry 10 issues with up to 20 steps each, and today every issue shows fully open, so one issue fills a laptop screen. Redesign the detail page around the work: issues as rows that open and close, the checklist first, and less reference clutter. It should look plain and dense like a shop work order, not generated. No new page: it replaces the layout of `/repairs/:id`.
**Done when:** each issue is a row that opens and closes, showing its progress and a state (Not started, In progress, Done, Returned) when closed; the checklist comes first inside a row; typical parts and typical hours are gone from the ticket; the safety note is one line and never hidden; photos fold to one line; vehicle and notes sit in the sidebar; AI diagnosis sits inside its issue; Activity shows the latest 5 with Show all; the category shows once; Cancel ticket is no longer beside the main action; on phones the issues come first, as `docs/context/vrms/design.md` orders; and it reads well at 375px and 1280px.
- Note (2026-11-06): asked for while building feature 58. Decide in the spec which rows start open per role and status, the issue states, where photos and the safety note go, and the look (no boxes inside boxes, no icon labels, colour only for status, overdue, safety and destructive actions). No API or data change is expected: progress and state come from fields the ticket already sends.
spec [0024](../../specs/vrms/0024-ticket-detail-redesign/index.md) · code in `welinc-web-vrms/src/features/repair/`
- Note (2026-11-06): spec 0024 decided it. Issues become foldable rows (shadcn Accordion) with a state derived from ticks (Not started, In progress, Done, No checklist, Returned); rows open by ticket status (first unfinished while work is ongoing, all closed for the verifier and finished tickets), remembered per tab, with `#issue-N` links. Safety is one line above the checklist, photos and AI fold to one line each, Activity shows the 5 newest, Notes and Vehicle move to the sidebar, the title becomes plate, model and first issue, and Cancel goes into a `⋮` menu. Web only, plus one backend test that locks the issue order.
- [x] Design it (spec): `/architect ticket detail redesign`
- Note (2026-11-06): spec 0024 updated after the first build with six refinements (build task 5), cross checked and accepted.
- Note (2026-11-07): spec 0024 updated again (build task 6), cross checked and accepted: photos become their own card after Issues with one add tile in the group photos land in (this replaces "photos fold to one line" above), the summary line keeps only Hide done steps, no dot separators anywhere on the page, hover labels on the badges and menus, rows stay foldable.
- Note (2026-11-07): spec 0024 updated a third time (build task 7), cross checked and accepted: Hide done steps removed, the drop hint shows only during a file drag, Activity folds like AI with the newest entry on its line, one due line in the Status card with Return to mechanic as a plain button, the garage out of the header, and Before and After side by side only when the card fits.
- Note (2026-11-07): spec 0024 updated a fourth time (build task 8), cross checked and accepted: Status card with badges and due on one row and Return beside the primary, the row menu on the header line, one block resolution, a repeated root cause shown once, photo drop zones per group (a new optional upload `group`), thumbnail drag between groups, and Before protection only for photos uploaded before work started (amends spec 0018).
- Note (2026-11-07): spec 0024 updated after the task 8 build: Plate and Model stay in Details (AC-16), and the AC-12 whole word example is fixed to match its rule. The code already matched; nothing to rebuild.
- Note (2026-11-07): spec 0024 updated a fifth time (build task 9, already built in `welinc-web-vrms` `1ddf82f`): the Status card as Status, Priority and Due rows with the overdue count under the date and no icon, Copy ticket link in its `⋮` menu, a shared `MoreMenu` that stops the tooltip reopening, icons in the issue row menu, a late Before photo tile with a warning notice, and sentence case pills with a hairline ring on every VRMS screen. Verify it is still open.
- Note (2026-11-07): spec 0024 updated a sixth time (build task 10), cross checked and accepted, after `/check verify` measured the phone rows at 375px (title column about 62px, line 2 cut to nothing): below 768px the fixed progress column goes, the progress becomes the first part of line 2 with its bar as a strip under it, and line 2 may wrap. Nothing changes from 768px. Build it is open again for this one task.
- [x] Build it: `/develop ticket detail redesign`
  - [x] Pure rules: `issueRow.ts` (state, open rule, counts, prefix strip), `useTicketView` and `useTickOverrides`, their tests, the issue order test (AC-3 to AC-6, AC-12)
  - [x] Issue rows: the Accordion, closed and open rows, summary line, Hide done steps, parts and hours removed (AC-1 to AC-10, AC-12)
  - [x] Page frame: title, sidebar Notes and Vehicle, the `⋮` menu, phone order, photos line and blocked link, AI card, Activity (AC-11, AC-13 to AC-18)
  - [x] Sweep: skeleton, axe at 375px and 1280px, keyboard, reduced motion, lint, typecheck, build, tests (AC-19, AC-20)
  - [x] Refinements: row ⋮ menu, one Hide done steps switch, folded photos line with the needed hint, Status card with priority and due, Details in Vehicle and Record, title and step row sizes (AC-2, AC-5 to AC-7, AC-9, AC-10, AC-13, AC-16 to AC-18)
  - [x] Second refinements: Photos card after Issues with the add tile and "+N more", only Hide done steps on the summary line, no dot separators (AC-2, AC-6, AC-11, AC-13, AC-14, AC-16 to AC-19)
  - [x] Third refinements: no Hide done steps, drop overlay, folded Activity with a shared `FoldCard`, one due line and a plain Return button, no garage in the header (AC-5, AC-6, AC-9, AC-11, AC-13 to AC-15, AC-17, AC-18)
  - [x] Fourth refinements: upload `group` and narrowed Before protection (backend), drop zones and thumbnail drag, Status card row and side by side buttons, row menu on the header, one block resolution, `issueDisplayText` (AC-2, AC-3, AC-7, AC-12, AC-13, AC-17, AC-21, AC-22)
  - [x] Fifth refinements: Status card rows and `dueValue`, shared `MoreMenu` with Copy ticket link, late Before tile with the warning notice, softer pills everywhere (AC-7, AC-13, AC-17 to AC-20)
  - [x] Sixth refinements: progress as the first part of line 2 with a bar strip below 768px, wrapping line 2, no change from 768px (AC-2, AC-3, AC-20)
- [ ] Verify it: `/check verify ticket detail redesign`
  - Note (2026-11-17, replan): partial pass, 12 more steps ticked in `verify.md` (row states, Returned, open rows kept on reload and refresh, `#issue-N`, the AI card). Still open among the major flows: the default open rule on an In progress ticket (AC-4, AC-6), Activity's 5 newest and Show all (AC-15), keyboard folding (AC-1), and axe (AC-19, AC-20). The other open steps wait for the full verify run after the build out.
- [ ] Test it: `/test ticket detail redesign`
- [ ] Polish it (optional, ask first): `impeccable` · `web-design-guidelines` · `break-ui` (10 issues with 20 steps each, long issue text, no known fix, returned issues)

### 70. Navigation redesign · done
Rework the VRMS sidebar (and the portal Admin sidebar to match): a system switcher dropdown at the top, folding sections, a primary New repair button, queue counts, and an account menu at the bottom, instead of today's flat list.
**Done when:** the chosen sidebar ships in web-vrms and the portal Admin, keeps the permission gating of `navItems.ts`, folds to icons on desktop, and still becomes the tab bar or sheet on phones.
- Note (2026-11-18): raised by you: the sidebar is too plain. Four options are mocked up (N1 to N4 on the design directions canvas). Build it on the S18 design direction; the portal Admin half rides with S19 and S20.
- Note (2026-11-23): the sidebar's look is settled by `Sidebars8` (canvas "WeLinc design directions", page "Round 8") and spec 0016 *Layout and navigation*: section labels with lines between them and **no folding** (only a page with pages under it, such as Repair tickets and Knowledge base, opens), section names Work, Fleet, Insights and Admin, counts as mono bubbles (gold only when hot), and the icon collapse. So "folding sections" in the intent above is out of date. What's left for this feature's `/architect` is which pages each role sees, the New repair button, and the phone tab bar or sheet (spec 0016 AC-16 leaves those here).
- Note (2026-11-23, board check): also open, since `Sidebars8` doesn't draw them: what the system switcher and the account menu hold, the "Back to the portal" link, and the phone layout (only round 1's `BPhone` drew one; spec 0016 says a bottom tab bar for roles with at most 5 items, a sheet otherwise). Settled in round 6: no Inbox, Settings without a dropdown, Audit logs uses the ScrollText icon and Settings a cog.
- Note (2026-11-23, `/architect`): decided: sections Work, Insights, Admin (no Fleet: VMMS owns the trucks, feature 56); sub pages as `view` presets of the repair list with live counts from `GET /vrms/nav/counts` (On hold waits for feature 31); New repair at the top of the sidebar, in page headers on phones; the switcher keeps spec 0007's rule (two or more systems, or a VRMS Admin) and opens systems through the launcher's new `?open=`; Profile moves to the account menu; the portal Admin sidebar gets the same frame with a Deletion requests count. Builds after S18's milestone 3 and suite spec 0018's VRMS step.
- Note (2026-11-28, your call, after the build): **VRMS gets the Suite management top bar** (suite spec 0019's `Shell20` and `Switcher16`: breadcrumb on the left, grid switcher and avatar menu on the right). Spec 0027 predates those boards, so its AC-9, AC-10 and AC-12 are out of date: `/architect navigation redesign` updates them before the build resumes. Also owed: the portal commit `f6e4985` (local, `feat/navigation-redesign`) undid `Shell20` on desktop (title "Admin / WeLinc portal", no "WeLinc Logistics" footer, top bar switcher and avatar hidden, Timer and Activity icons); take those parts back and keep the Deletion requests count, the launcher's `open` and the `me` refresh.
- Note (2026-11-28, `/architect`): spec 0027 updated. Sidebar: "VRMS" with your role at the top, New repair under it, the `Shell20` footer strip at the bottom. The breadcrumb moves from `PageHeader` to the top bar ("VRMS › Repair tickets › Waiting for sign off"). The grid lists VRMS ticked, then BMS and VMMS, then Suite management for admins (spec 0007's rule for who sees it). The avatar holds Your profile and Sign out, and the phone Account tab goes. The feature 28 bell sits left of the grid.
- Note (2026-11-28, your call, after the verify): New repair leaves the sidebar; it is the dashboard header's action at every size and the Repair tickets page keeps its own. Spec 0027 AC-8 and AC-10a amended, build step 8 added and built (web-vrms).
spec [0027](../../specs/vrms/0027-navigation-redesign/index.md) · code in `welinc-web-vrms/src/components/layout/`, `welinc-backend-vrms/src/modules/vrms/` (`repair-views.ts`, `nav-counts.*`), `welinc-web-portal/src/pages/admin/AdminShell.tsx`, `welinc-auth/src/auth/admin/admin.controller.ts`; branch `feat/navigation-redesign` in all four (welinc-auth #85 and portal #60 merged, backend-vrms #101 and web-vrms #99 open)
- [x] Design it (spec): `/architect navigation redesign`
- [x] Build it: `/develop navigation redesign` (after S18's milestone 3 and S21's VRMS milestone)
  - [x] Sidebar UI on today's data: sections, sub pages, open state, switcher, New repair, account menu (AC-1 to AC-3, AC-8 to AC-10)
  - [x] Backend: `sent_back_at`, `view` on the repair list, `inRoster`, `/vrms/nav/counts` (AC-2, AC-4, AC-5)
  - [x] Counts in the sidebar, hot rule, collapsed dots, phones (AC-5 to AC-7, AC-11)
  - [x] Portal Admin frame, `pendingDeletionRequests`, the launcher's `open` (AC-12 first pass, AC-13). 2026-11-28: built and committed; the frame part is redone in the Suite management frame milestones below
  - [x] VRMS on the Suite management frame: top bar with breadcrumb, grid switcher and avatar menu; sidebar title with your role and the footer strip; no Account tab on phones (spec step 5: AC-8, AC-9, AC-9a, AC-9b, AC-10, AC-10a, AC-10b, AC-11)
  - [x] Portal back on `Shell20`: undo `f6e4985`'s sidebar switcher, account menu, Collapse row and icons by hand; keep the count, `open` and the `me` refresh (spec step 6: AC-12). 2026-11-28: built (web-vrms `38e09ad`, `847a04f`; portal `51f4f0a`, local only); the role tags on the BMS and VMMS cards had no source (a VRMS token carries only VRMS roles); `/architect` picked `user.systemRoles` and `user.suiteAdmin` on welinc-auth's grant answer (spec step 6a, not built yet)
  - [x] The switcher's role source: `systemRoles` and `suiteAdmin` on welinc-auth's grant answer (contract 0001 version 8.2), passed through backend-vrms, read by web-vrms's role tags, Suite management card and grid button (spec step 6a: AC-9a). 2026-11-28: built and committed, local only (welinc-auth `cf9b8c8`, backend-vrms `4e95b54`, web-vrms `e446627`); a live refresh carries both fields for `multi.chief@`, `multi.lead@` and `multi.admin@`
  - [x] Sweep: 375px and 1280px, keyboard, axe, the board comparison (VRMS against the portal value for value), the suite `design.md` lines (spec step 7: AC-14, AC-15). 2026-11-28: built. Lint, typecheck, builds, tests and both API docs checks pass in all four repos (four timeouts under parallel load passed on rerun). 375px and 1280px in both apps (`mech.juan@`, `multi.admin@`, `suite.admin@`), keyboard rings, collapsed state, sheet and tab bar, breadcrumb on a sub page and a ticket. The board comparison found three drifts, fixed (web-vrms and portal, uncommitted then committed with this note): the VRMS crumb link was navy (a base `a` color), the W tile was 32px against the portal's built 36px `rounded-lg`, and both switcher popovers had no dialog name (axe `aria-dialog-name`); the VRMS cards also now compute the portal's text color. `design.md` carries the Sidebar, Collapse, Top bar and Page header lines. axe's best practice `region` rule flags the open account menu in both apps (the name and email block inside the portaled shadcn menu sits outside a landmark); you accepted it, recorded as an allowed difference in `verify.md`
- [x] Verify it: `/check verify navigation redesign`
  - Note (2026-11-28, your call): marked done with four `verify.md` steps not run, left unticked there: a suite admin on a temporary VRMS role, a suite admin with no web system, a new custom role's tag before the catalog refetches, and the older welinc-auth fallback (all rare setups, covered by unit tests). Verify found and fixed one bug: `?open=<SYSTEM>` froze under React StrictMode in development (portal `d4cc037`). The portal's Overview page has one axe `heading-order` finding, outside this feature.
- [x] Test it: `/test navigation redesign`
  - Note (2026-11-28): the suites are green (web-vrms 805, portal 576); the StrictMode regression test is in.
- Note (2026-11-28, replan, from the handoff): small leftovers, not a new row: per page tab titles for VRMS like the portal's (today every tab reads "VRMS · WeLinc"), (2026-11-30, /sync: already built from the breadcrumb in `7761d9c`; the not found page in welinc-web-vrms #106), and a look at the sidebar counts and the grid on staging after its deploys.

### 73. Error scenes · done
Give every error state in web-vrms its own drawn road and depot scene in place of the small icon, and reuse the scenes in the portal. The crash copy from spec 0025 (AC-7, AC-7a) stays; only the picture changes.
**Done when:** each picked scene ships in web-vrms (crash inside the app, page didn't load, record not found, no access, module turned off, full page crash, permissions didn't load, small errors in cards and dialogs), a crash inside the shell keeps the sidebar and top bar with a 720 px scene panel, motion loops and respects reduced motion, and the portal's copies can't drift from web-vrms's without a check failing.
- Note (2026-11-25, replan): enrolled from the 2026-11-25 handoff's item 2. Every scene is picked (canvas rounds 38 to 43); the picked boards, the rules from your notes and the inventory are in [`docs/context/vrms/error-scene-boards/`](../../context/vrms/error-scene-boards/README.md), so the build needs neither the canvas nor the codesamtm account. The 404 and "No VRMS access" reuse the portal's Round 34 barrier and gate scenes; the offline banner stays a banner.
- Note (2026-11-25, your call): one VRMS row and one spec; the portal reuse is a note here and on S22, not a suite row. For `/architect`: how the two apps share the scene components (recommended in the handoff: copies under `src/components/brand/scenes/` plus a checker like `check-design-tokens.mjs`; a shared package is too much setup this close to the deadline), and the start points on the portal's `feat/portal-redesign` (`LiveryTruck.tsx`, `NotFound.tsx`, the `--scene-*` and `--livery-*` tokens, `scene-blink`). Order: after S22, before feature 56.
- Note (2026-11-26, `/architect`): decided: identical copies of the scene kit (`src/components/brand/scenes/` plus `src/styles/scenes.css`) in both apps, checked byte for byte by `scripts/check-scenes.mjs` in workspace CI (daily, not a required check); a 720 px panel inside the shell and the wide band for full page errors; `ErrorState` and the portal's `ViewError` pick page or tile by what the failure replaces. Beyond the inventory: "Can't reach the sign in service" reuses the reader and lanyard pair, "No VRMS access" gets the gate drawn wide, the ticket 403 the gate panel, the knowledge base's not found the drawer. Seven new tile subjects get a board round first. The portal slice (crash, launcher and Admin load, `ViewError`) lands last, before the defense.
spec [0028](../../specs/vrms/0028-error-scenes/index.md) · code in `welinc-web-vrms/src/components/brand/scenes/`, `welinc-web-portal/src/components/brand/scenes/`, `scripts/check-scenes.mjs`
- [x] Design it (spec): `/architect error scenes`
- [x] Build it: `/develop error scenes`
  - [x] Tile board round: seven new subjects, two takes each, you pick (AC-19); picked 2026-11-26 in `R44Tiles.html` (roles redrawn, the duty board picked)
  - [x] web-vrms kit, panels and bands: `scenes.css`, `ScenePanel`, `SceneBand`, every page and full page scene, the `/dev/ui` gallery (AC-1, AC-3 to AC-7, AC-9 to AC-18, AC-20)
  - [x] web-vrms tiles, call sites and tests (AC-8, AC-23)
  - [x] Portal: move its scene parts into the kit, then its crash, launcher, Admin and `ViewError` scenes (AC-21, AC-22)
  - [x] Workspace drift check and its CI job (AC-2)
- [x] Verify it: `/check verify error scenes`
  - Note (2026-11-26, your call): marked done with these `verify.md` steps not run, left unticked there: a mechanic on someone else's ticket (AC-10), the staff crash view (AC-5), a portal view crash (AC-22), staging `/dev/ui`, the system reduced motion setting, the before and after looks (AC-21, AC-23) and the portal `Portal.test.tsx` title test that fails only in a full run. Verify found and fixed one bug: a shell crash showed the router's default page (web-vrms PR 91).
- [x] Test it: `/test error scenes`
- [ ] Polish it (optional, ask first): `emil-design-eng` (looping motion, reduced motion) · `web-design-guidelines`

### 76. Phone Repairs tab redesign and polish · in-progress · Facade · from spec 0035 child 0002
Redesign the VRMS Repairs tab in the shared phone app (`welinc-mobile-vrms_vmms/vrms/`) and make it easier to use. The screens work, but they feel unpolished and not very friendly, so this row fixes how they work as well as how they look: the next thing to do is obvious, every action answers right away, and nothing feels like a raw system screen. Same data and the same server `moves[]`; screens are picked one at a time from design boards.
**Done when:** each screen ships on a board you picked: My tickets (Active and History, search, offline and waiting lines, empty and loading states), the ticket screen (issues and checklist, photos, truck, the bottom action bar, the sent back reason, transfer, checklist edits, known fix, AI diagnosis, timeline), the chief's sign off queue with Verify and close, Return and the transfer decision, the sheets (Send for verification, confirm, photo viewer and Not sent), and the VRMS parts of the shared Notifications and Profile tabs; it reads well on a 360 to 412 px wide Android phone with one thumb; the whole app moves to the picked shell (a labelled bottom tab bar, a big title per tab, VMMS's header gone, VMMS's screens keeping their content); the friction found on 2026-12-02 is gone (the phone's back button closes a ticket instead of leaving the tab; the list keeps its scroll place when you come back; the header search, which only searches VMMS, no longer sits over the Repairs tab without a VRMS meaning; the photo source and errors use the app's own sheets and messages, not system alert boxes; every save shows that it worked; loading shows the layout, not a spinner); and it reaches installed APKs as an over the air update (or a version bump and a new APK if a native package is needed).
- Note (2026-12-02): enrolled from the 2026-12-02 handoff, item 1. Boards go one screen at a time, in this order: My tickets first (the tab opens on it, and it sets the row, pill and header look the rest reuse), then the ticket screen, then the sheets, then the inbox and Profile parts. After the picks, `/architect` records them in a spec (a child of 0035), then `/develop`.
- Note (2026-12-02, workflow check, your call): the phone also gains what a mechanic does on the web but couldn't on the phone, all built on the backend already: the sent back reason (`lastRejection`) and due soon and overdue tones; ask for a transfer and withdraw it (spec 0034); checklist edits on your own ticket (feature 58); the known fix (read its steps, link one, suggest one); the AI diagnosis (run, read, rate; hidden while AI is off); the read only timeline (spec 0036). And the **chief's sign off joins this row** (it was spec 0035's Slice 2): a queue of tickets waiting for verification, Verify and close, Return to mechanic with remarks, and approve or reject a transfer, so the chief's pushes that are on by default (verify requested, transfer requested) stop opening a ticket with no buttons. Stays web only: costs, cancel, edit, assign, due date changes, sending to a shop; on hold has no backend yet (feature 31). Also found: the Repairs tab never hides when VRMS access is taken away (`onVrmsAccessLost` is a no op, spec 0035 AC-4 not met); tapping Repairs again or a push remounts the tab and loses an open sheet's text; a ticket that fails to load has no Retry; a refused move's red line can sit out of view; steps grey out with no reason. A mechanic's list never holds an outsourced ticket (the send releases every mechanic), so no "at a shop" rows.
- Note (2026-12-02): the chief's sign off is **Q1**, a To check tab first in My tickets' tab strip (canvas page "Phone 9", `phone_r9.py`): Verify rows, then transfer cards with Reject and Approve, the review screen from T2e's chief view, and the Return, Verify and close (optional odometer), replacement picker and Reject sheets. Picked over Q2 (one "Needs you" list above your jobs) and Q3 (a one at a time triage).
- Note (2026-12-02): Send for verification is **S2**, a full screen flow with one issue a page (the known fix switch, "What fixed it" 5 to 500 characters unless the known fix was followed, hours in quarter steps), then a "Ready for the chief" review with Edit per issue and the After photos (canvas page "Phone 10", `phone_r10.py`). Picked over S1 (one tall sheet) and S3 (written on the issue card). The Start work confirm, the photo viewer (Move and Remove for your own photos) and Not applied (Dismiss; Retry and Remove for a photo; the list line) are kept as drawn.
- Note (2026-12-03): the Inbox is **I1** made better, now **I1c** (canvas page "Phone 13", `phone_r13.py`; I1b on "Phone 12" was the step before), your feedback owed. One list by day, VRMS updates **grouped per ticket like the web bell** (`view=grouped`: grouped in SQL so a page never splits a ticket, the newest 5 per group, Show more), VMMS items single rows merged by time with each group's newest update. A row: event icon, plate, short event name, the phone's own one line from the item's `data` (the inbox already sends it), "2 earlier updates" with a chevron that folds out the earlier ones only; VMMS's rows without their "Maintenance due: … (plate)." frame; unread rows tinted `#e6eafa` with the dot; a row whose ticket moved on shows what is true now from the ticket cache (Now in progress, You closed it). Tapping a group marks it read and opens the ticket (back to Inbox). The backend also has mark unread (the web offers it per item). Picked over I2 ("Needs you" first: repeats My tickets and To check) and I3 (grouping by plate across both systems: VMMS's items have no plate field); K6's due pills on the rows were left out.
- Note (2026-12-03): unread and Mark all as read are **U2 with the icon badge** (canvas page "Phone 14", board `Phone-R14-U2-Badge`, `phone_r14.py`): a "New" section on top holds the tickets and VMMS items with something unread, each with a navy badge on its event icon and a bold event name; read rows sit below by day, muted. "Mark all as read" (renamed from Read all) sits in the New section's header; both go away when nothing is new. It answers "All marked as read" with Undo (mark unread) and needs a connection. No row tint, no "· N new" text. In the app a read ticket moves out of New on the next refresh, not while the list is on screen. Picked over U1 (a dot at the row's edge and a "3 new" line) and U3 (the badge with a pill in the title row).
- Note (2026-12-03): Profile's Repairs notifications are **N2**, made better as **N2b** (canvas page "Phone 16", `phone_r16.py`; picked Dec 3). Profile holds one "Repairs" row under Notifications with a summary ("Push on for 10 of 12 · Email for 2"); it opens a Repair notifications screen with a legend (Push, Inbox, Email) and the server's types by group, each row with three marks at the right. A tap opens a sheet: the type, a preview of its push in the catalog's wording, Push, Inbox and Email switches, previous and next through every type, and "Back to default" when the type differs from it; Reset to defaults for all sits in the screen's menu. On the phone the bell is called **Inbox** (the phone's Inbox shows the same items). A switch saves at once; a failed save puts it back with the app's toast and Retry (no system Alert); push blocked by the phone shows a banner with Open settings and dims push; email off on the server hides Email. Picked over N1 (push first), N3 (a tidied grid on Profile) and N4 (Push, Inbox and Email tabs), page "Phone 15". The other Profile rows are VMMS's, drawn in the same row shape; we change them too, VMMS gets a heads-up (no OK needed).
- Note (2026-12-03, `/architect`): every board is picked and recorded in the spec (16 boards copied into its `boards/`): K6, T2e with the H3 header, Q1, S2 with the plain parts, I1c with U2 and the badge, N2b, X1, E2, K3b-B, F1 with F3's Safety strip, V1, D3. Decided too: the whole app moves to React Navigation with native sheets, toasts and haptics; offline covers every mechanic action except AI (six new outbox kinds, cache version 3) while the chief's decisions need a connection; linking a known fix stays web only; the server adds read only row facts and `knowledgeHint`, no migration; release 1.1.0 is a new APK. Labour time tracking became its own row (77).
spec [0035 child 0002](../../specs/vrms/0035-mechanic-mobile-app/0002-repairs-tab-redesign/index.md) · code in `welinc-mobile-vrms_vmms/App.tsx`, `welinc-mobile-vrms_vmms/vrms/`, `welinc-backend-vrms/src/modules/vrms/`
- [x] Pick the boards, one screen at a time: My tickets, ticket, the chief's sign off queue, sheets, inbox and Profile parts
- [x] Design it (spec): `/architect phone repairs tab redesign`
- [x] Build it: `/develop phone repairs tab redesign`
  - [x] Shell: the package gate, then PRs before the Dec 4 merge freeze (navigator and providers, the Repairs screens, then the bottom tab bar, titles and no system alerts), version 1.1.0 (AC-1 to AC-6, AC-41)
  - [x] Mechanic screens: My tickets, the ticket, the known fix and AI sheets on today's data, then every write through the outbox (send, transfer, edit steps, suggest, photos) (AC-7 to AC-24, AC-38, AC-39)
  - [x] Server facts and the chief: `sendBackCount`, the After photo thumb, `knowledgeHint`, the push `example`; To check, review, Return, Verify and close, transfer decisions (AC-25 to AC-30, AC-36, AC-37)
  - [x] Inbox, Profile and Dashboard: I1c with U2, N2b, D3's Today list (AC-31 to AC-35)
  - [x] Fit, finish and release: 360 px and large text, haptics, `OFFLINE_DATABASE.md`, the 1.1.0 preview APK (AC-6, AC-40, AC-41)
- Note (2026-12-10): fit and finish merged (mobile [#36](https://github.com/Capstone-WeLinc/welinc-mobile-vrms_vmms/pull/36)). It is JavaScript only, so it reaches installed 1.2.2 apps as the `preview` over the air update; no new APK (1.1.0 and later already carry the native parts).
- [ ] Verify it: `/check verify phone repairs tab redesign`
- [ ] Test it: `/test phone repairs tab redesign`
- [ ] Polish it (optional, ask first): `impeccable` or `emil-design-eng` (one taste skill per change) · `web-design-guidelines` · `break-ui` (long plates and issues, 20 steps, 30 tickets, nothing assigned, offline with 5 changes waiting)

### 81. First time help · in-progress · from spec 0054
Panel ask (final defense, Dec 12): a new person should know where to start. A Getting started dialog with steps for what they can do, and an About this page tip on eight pages, saved per person.
**Done when:** the dialog opens by itself once per sign in until dismissed or every step is done, ticks a step on the first visit to its page, and reopens from the account menu; each of the eight pages has an About this page tip that opens by itself once; progress follows the person across devices.
- Note (2026-12-16, `/architect`): spec [0054](../../specs/vrms/0054-first-time-help/index.md), accepted. New table `help_progress` (migration `20261217200000_help_progress`), `GET/PATCH /vrms/help`, no permission key. Operations role (spec 0053) dropped.
- [x] Design it (spec): `/architect first time help` (2026-12-16)
- [x] Build it: `/develop first time help` (shipped 2026-12-16: be #182, web #171; deployed to staging)
  - [x] B1: table and routes (AC-11 to AC-14)
  - [x] W1: Getting started dialog, step ticks, account menu (AC-1 to AC-7)
  - [x] W2: About this page tips on eight pages (AC-8 to AC-10, AC-15)
  - [x] W3: connect the routes (AC-13)
- [ ] Verify it: `/check verify first time help` (waits for lock-in)
- [ ] Test it: `/test first time help` (waits for lock-in)
