# 0054. First time help: a short welcome checklist and "About this page" tips

**Date**: 2026-12-16
**Status**: In Progress (built and on staging 2026-12-16)

## Summary

A person opening VRMS on the web for the first time gets a small **Getting started** dialog: one line about what they can do, and up to four places to start, picked from the keys they hold (a mechanic sees My repairs and a ticket, an Admin sees Repair tickets, New repair, Referrals and Reports). Each place ticks once they have opened it. "Got it" puts it away for good, and **Getting started** in the account menu brings it back any time. The eight busiest pages get a small **About this page** button beside the title, whose two or three lines open by themselves on your first visit and never again unless you press it.

For building: one small table and two routes in the VRMS backend store what each person has dismissed and seen, so it follows the person across computers and phones' browsers. The web adds one dialog, one popover button in the page header, one content file and one hook. No product tour library. The phone app gets nothing this round.

## Requirements

Panel ask 4 (final defense, Dec 12): "help for first time users". Today VRMS has no help at all beyond its empty states (20 `EmptyState` uses with one line and an action) and the context line under each page title. There is no help page; the Knowledge base "Guides" are repair guides, not app help, so the new help never uses the word "guide". The phone app has no first open screen either.

**User stories**:
- As a new mechanic, I want to know where my work is and what to do on a ticket, without someone sitting next to me.
- As a new Admin or Chief Mechanic, I want to know which pages matter for my job and what each busy page is for.
- As anyone, I want the help to get out of my way once I know the system, and to find it again when I need it.

**Acceptance criteria**:

*Getting started dialog*
- **AC-1**: After the first page of a VRMS web visit has loaded (not over a skeleton or error), the **Getting started** dialog opens by itself when the person has not dismissed it (`welcomeDismissedAt` null), at least one of their steps is not done, and it has not already opened by itself in this browser tab session (`sessionStorage`). It never opens by itself over another dialog, or on the sign in, not found or crash screens. **Page loaded rule** (also AC-9): a page counts as loaded when its `h1` shows and no skeleton, busy region (`aria-busy`) or error (`role="alert"`) is left in the main area; another dialog is open when a `role="dialog"` or `alertdialog` in the open state is on the page. The dialog and a tip open only once the page has loaded and no other dialog is open; the page itself is read, so no page reports in.
- **AC-2**: The dialog (`ResponsiveDialog`: centered on desktop, a bottom sheet below 768px) shows the title **Getting started**, one intro line (AC-4), and the person's steps as `divider` rows: a 20px circle (an empty `border` ring, or a navy filled check when done), the step title in `text-body` 500, one line in `text-small` `muted-foreground`, and an **Open** link button on the right (Done steps keep the link). Under the rows, "[n] of [m] done" in `text-small` `tabular-nums`. Footer: **Got it** (`default` button). The close button (×) and Escape close it too.
- **AC-3**: Steps come from one fixed list (Feature design, Steps), in its order, each shown only when the person holds its keys and its module is on; at most the first four that apply are shown. A person with none (for example a role with no pages) gets no dialog and no menu item.
- **AC-4**: The intro line is picked by keys, first match wins (Feature design, Intro lines). It never names a role.
- **AC-5**: A step is done when the person has opened its page at least once since this feature shipped, by any route (the dialog's link, the sidebar, a notice or a typed address). The web records it on the first visit to a matching path (Feature design, Steps) and the dialog shows the tick without a reload.
- **AC-6**: **Got it** dismisses the dialog for good (stores `welcomeDismissedAt`). × and Escape close it for this tab session only. Pressing **Open** closes the dialog and goes to the page (this session only, not a dismissal). Once every step is done the dialog stops opening by itself, dismissed or not.
- **AC-7**: The account menu (avatar, top right) gets **Getting started** between **Your profile** and **Sign out**, with a lucide `ListChecks` icon. It opens the dialog with the current ticks, whether or not it was dismissed. Opening it from the menu does not undo a dismissal. The item is hidden when the person has no steps (AC-3).

*About this page tips*
- **AC-8**: The pages in Feature design (Tips) show a 32px `ghost` icon button with a lucide `CircleHelp` icon (16px, `muted-foreground`) right after the page title, `aria-label="About this page"`, `aria-expanded` set. Pressing it opens a `Popover` (320px wide, at most the screen width minus 32px) under the button with the page name in `text-body` 600 and the tip text (one to three short sentences) in `text-small`. Closing: outside click, Escape, the button again, or a small **Got it** text button at the end of the popover.
- **AC-9**: On the person's first visit to a tip page (its id not in `tipsSeen`), the popover opens by itself once the page content has loaded, without taking focus from the page (focus stays where it was; a visually hidden live region, `aria-live="polite"`, always mounted on the page, carries the tip's title and text when it opens by itself, so a screen reader announces it). Any close records the tip as seen. It does not open by itself while the Getting started dialog is open, or in the same page view in which that dialog opened by itself; it waits for the next visit.
- **AC-10**: Tip text may differ by key (for example Repair tickets for someone with `ticket.view_all` against My repairs for someone without), never by role name. Text lives in one file in the web app.

*Storage*
- **AC-11**: The backend keeps one row per person in `help_progress` (Feature design, Data model): when they dismissed the dialog, the step ids done and the tip ids seen. A person with no row has seen nothing.
- **AC-12**: `GET /vrms/help` answers the caller's own progress; `PATCH /vrms/help` adds to it (dismiss, one step done, one tip seen). Adding twice is a no op. Unknown step or tip ids answer 400 `UNKNOWN_HELP_ID`. A PATCH body must hold exactly one change (`dismissWelcome`, `stepDone` or `tipSeen`); none, or more than one, answers 400 `ONE_HELP_CHANGE`. Both need only a signed in VRMS person (no permission key) and only ever touch the caller's row.
- **AC-13**: If the help routes fail, VRMS works as before: the dialog and auto open tips stay closed for that visit (no error toast), the **About this page** buttons and the menu item still open their content, and a failed PATCH is not retried.
- **AC-14**: The VRMS demo seed empties `help_progress`, so every demo login sees the help after a reseed.

*Look and wording*
- **AC-15**: Calm (suite `design.md`): no overlay highlight, no spotlight, no arrows across the page, no animation beyond the standard dialog and popover motion, no emoji, no illustration, sentence case. Reduced motion follows the suite rule. Text 4.5:1, every control reachable and usable by keyboard.

*Phone app*
- **AC-16**: The shared phone app changes nothing in this spec (Follow up has the later step).

## Decision

**Chosen option**: Option 1: a key driven Getting started dialog plus page tips, stored per person in the VRMS backend, built from the existing dialog and popover components.

**Implementation skills**: `nestjs-best-practices` · `prisma-client-api` · `prisma-cli` (migration) · `vercel-react-best-practices` · `shadcn` (all in `.claude/skills/`)

## Rationale

See [rationale.md](rationale.md).

## Feature design

### Steps (AC-3, AC-5)

In this order. "Path" is the pathname that marks the step done (query ignored). Keys are AND inside a row.

| Id | Shown when | Title | Line | Opens | Path |
|---|---|---|---|---|---|
| `repairs` | `ticket.view_all` | Repair tickets | Every open repair, with filters for status, garage and due date. | `/repairs` | `/repairs` |
| `my-repairs` | `ticket.view` and not `ticket.view_all` | My repairs | The trucks you are assigned to, most urgent first. | `/repairs` | `/repairs` |
| `ticket` | `ticket.work` | Work a ticket | Start work, tick the steps, add photos and send it for checking. | the first ticket of the person's My repairs roster (`view=mine`, one row), else `/repairs` | `/repairs/:id` |
| `new-repair` | `ticket.create` | New repair | Open a ticket for a truck and pick its mechanics. | `/repairs/new` | `/repairs/new` |
| `referrals` | `integration.respond` | Referrals | Trucks VMMS sends for repair. Accept or reject them here. | `/repairs/referrals` | `/repairs/referrals` |
| `reports` | `reports.view` | Reports | Ready made reports you can preview, save and download. | `/reports` | `/reports` and `/reports/:key` |
| `analytics` | `analytics.view` | Analytics | How the garages are doing over time. | `/analytics` | `/analytics` |
| `knowledge` | `knowledge.view` | Knowledge base | Known fixes for the trouble in front of you. | `/knowledge-base` | `/knowledge-base` and below |
| `users` | `team.manage` | Users | Who works where, and who has too much on. | `/users` | `/users` |

With the default roles: Admin gets Repair tickets, New repair, Referrals, Reports. Chief Mechanic gets Repair tickets, Work a ticket, Referrals, Reports. Mechanic gets My repairs, Work a ticket, Knowledge base. Parts clerk and Garage supervisor get what their keys give. `/repairs/new` and `/repairs/referrals` do not count as a ticket for `ticket`.

### Intro lines (AC-4)

First match wins:
1. `ticket.work` and not `ticket.view_all`: "Your repairs come to you here. Start with the trucks you are assigned to."
2. `ticket.create`: "You run the repair desk: open tickets, assign mechanics and close finished work."
3. `ticket.verify`: "You run the garage floor: assign the work, check it and sign it off."
4. `ticket.view_all`: "You follow repairs and due dates across the garages, and answer the other systems."
5. Otherwise: "Here is where to start."

### Tips (AC-8 to AC-10)

| Id | Page | Text |
|---|---|---|
| `dashboard` | Dashboard | With `ticket.view_all`: "What needs you today: late and due soon repairs, work waiting for sign off and each garage's load. Every number opens the list behind it." Otherwise: "What you are on now and what comes next. Start the clock here when you begin work." |
| `repairs` | Repair tickets, My repairs | With `ticket.view_all`: "Every repair you can see. Filter by status, garage, priority or due date, and open a row for the whole ticket. Your filters stay in the address, so you can share the view." Otherwise: "The trucks assigned to you, most urgent first. Open one to start work." |
| `ticket` | A repair ticket | "Everything about one repair: its issues and checklist, photos, people, due date and history. What you can change depends on your access; the main action sits at the top right (at the bottom on phones)." |
| `new-repair` | New repair (`/repairs/new`; the popover title reads "New ticket") | "Pick the truck, describe each issue in your own words and choose the mechanics. Similar past fixes show up as you type." |
| `referrals` | Referrals | "Trucks VMMS sends for repair. Accepting one opens a ticket in its garage; rejecting it sends your reason back to VMMS." |
| `history` | Repair history | "Closed and cancelled repairs. Search by plate to see a truck's whole repair record." |
| `reports` | Reports | "Ready made reports. Preview one, save it with your filters, download it or get it by email on a schedule." |
| `knowledge` | Knowledge base | With `knowledge.edit`: "The company's fix library. Write and publish guides, and review what mechanics suggest." Otherwise: "The company's fix library: known fixes with their steps and parts. Suggest a change when a fix worked differently." |

The texts are drafts to polish while building; each stays at three sentences or fewer.

### Data model

One migration in welinc-backend-vrms, `20261217200000_help_progress` (the lead sets the final timestamp against the other open migrations; spec 0052 proposes `20261217000000_referral_photos`):

| Column | Type | Null | Notes |
|---|---|---|---|
| `auth_user_id` | `uuid` | no | primary key, welinc-auth user id, no foreign key (as `notification_preferences`) |
| `welcome_dismissed_at` | `timestamptz(6)` | yes | set once by Got it |
| `steps_done` | `varchar(30)[]` | no, default `{}` | step ids |
| `tips_seen` | `varchar(30)[]` | no, default `{}` | tip ids |
| `updated_at` | `timestamptz(6)` | no | `@updatedAt` |

Prisma model `HelpProgress`, `@@map("help_progress")`. A separate table, not columns on `vrms_people`, so the directory sync never touches it. An erased person's row is deleted in the erase rewrite (`directory/erasure-rewrite.ts`, beside the saved reports and favourites).

### API surface

| Endpoint | Method | Auth | Body | Answer |
|---|---|---|---|---|
| `/vrms/help` | GET | `@Authenticated()` | | `{ welcomeDismissedAt: string \| null, stepsDone: string[], tipsSeen: string[] }` (empty when no row) |
| `/vrms/help` | PATCH | `@Authenticated()` | exactly one of `{ dismissWelcome: true }`, `{ stepDone: id }`, `{ tipSeen: id }` | the same shape after the change |

- The PATCH upserts the caller's row in one statement and appends an id only when it is not already there (`array_append` guarded by `NOT (id = ANY(...))`), so two tabs racing can't add duplicates. `welcomeDismissedAt` is set only when null.
- Ids are checked against `HELP_STEP_IDS` and `HELP_TIP_IDS` in the backend (the tables above). The web keeps the same lists in its content file; a backend test keeps them equal to a fixture.
- No service tokens (403 as any `@Authenticated()` route without a person). The GET is not a background poll (it runs once per page load).

### Web structure

- `src/features/help/helpContent.ts`: steps, intro lines and tips as data, with the key rules as pure functions (`stepsFor(can, modules)`, `introFor(can)`, `tipFor(id, can)`), unit tested.
- `src/features/help/useHelpProgress.ts`: loads `GET /vrms/help` once per sign in (shared through the existing query cache or a small context), exposes `progress`, `markStep`, `markTip`, `dismiss`, updates optimistically and swallows failures (AC-13).
- `src/features/help/GettingStartedDialog.tsx` and its auto open logic in the shell (`DashboardShell`), with the session flag in `sessionStorage` (`welinc:help:auto:<user id>`).
- `src/features/help/useStepVisit.ts`: in the shell, on route change, marks the matching step done (AC-5).
- `src/features/help/AboutPage.tsx`: the button and popover. `PageHeader` gets an optional `help?: TipId` prop and renders it after the title; pages with their own header (ticket detail, New repair) place it the same way.
- `AccountMenu.tsx`: the new item (AC-7).

### Security

- Help progress is the caller's own and harmless: no permission key, no other person's row readable or writable, ids from a fixed list, bounded size (at most 9 steps and 8 tips).
- The help shows only pages the person can already open; it never reveals a page their keys hide.

### Critical test scenarios

- Backend unit: GET with no row answers empty; PATCH dismiss sets the date once; PATCH step twice stores it once; two parallel PATCHes for different steps keep both; an unknown id answers 400 `UNKNOWN_HELP_ID`; a body with no action or with two answers 400 `ONE_HELP_CHANGE`; the seed empties the table. Verifies **AC-11**, **AC-12**, **AC-14**.
- Web unit: `stepsFor` with each default role's keys (Admin, Chief Mechanic, Mechanic) gives the lists above, caps at four, respects an off module; `introFor` first match; `tipFor` variants. Verifies **AC-3**, **AC-4**, **AC-10**.
- Web unit: the auto open rule (dismissed, all done, already opened this session, another dialog open, page not loaded) and the tip wait rule after the dialog. Verifies **AC-1**, **AC-6**, **AC-9**.
- Web unit: step matching by path (`/repairs/abc` is `ticket`, `/repairs/new` is not; `/reports/x` is `reports`). Verifies **AC-5**.
- Manual (no Playwright until lock in): sign in as a demo Mechanic and as a Chief Mechanic after a reseed, see the dialog, open a step, sign in on a second browser and see the tick and no dialog after Got it. Verifies **AC-1**, **AC-5** to **AC-7**.

## Build plan

Backend and web run in parallel; the web builds on `HelpProvider` from the start, with no stub. About one day for one builder, or half a day each for two. All of it fits before Dec 22 if picked by Dec 18.

**Backend** (branch `feat/first-time-help` in welinc-backend-vrms)
- **B1**: migration, model, `HelpModule` with the two routes, id lists, seed cleanup, erase path, unit tests. Satisfies **AC-11** to **AC-14**.

**Web** (branch `feat/first-time-help` in welinc-web-vrms)
- **W1**: `helpContent.ts` with its unit tests, `HelpProvider` (owns the progress state and the dialog's open state; no stub, the hook reads it), the dialog, the auto open rule, step visits, the account menu item. Satisfies **AC-1** to **AC-7**, **AC-15**.
- **W2**: the About this page button and popover, the `PageHeader` prop, the eight pages, the auto open and wait rule. Satisfies **AC-8** to **AC-10**, **AC-15**.
- **W3** (after B1 merges): the provider reads and writes the routes, failure behaviour, sweep (lint, typecheck, `build:local`, unit tests). Satisfies **AC-13**.

If time runs short, ship in this order: B1 with W1 (the welcome is the visible answer to the panel), then W2.

## Migration plan

**Strategy**: one additive table. Backend first: the web treats a failing or missing route as "show nothing by itself" (AC-13), so web first is safe too.
**Rollback**: revert the web PR; the table can stay.

## Consequences

- Everyone already using VRMS sees the dialog once after the deploy (they have no row). On staging that is the demo accounts, which is what the panel should see. Real users press Got it once.
- The account menu grows from two items to three in VRMS only. The Nov 24 pick ("Your profile and Sign out only") was about dropping Theme, sign in security and All systems; the portal's menu stays as it is.
- Steps tick by visit, not by doing the task (opening a ticket is not starting work). That keeps the rule simple and honest ("you have been there"), at the cost of not proving the task was done.
- Tip text is written by hand and can go stale when a page is redesigned; the page's redesign task should update its tip.
- One more request per page load for signed in people (small, cached for the visit).

## Follow-up

- **Phone app**: a one card "Getting started" on the VRMS Repairs tab of the shared app on first open (three lines: your repairs, start work, send for checking), reading and writing the same `/vrms/help` row so a person who pressed Got it on the web does not see it again. Needs a phone build (APK) and the shared repo PR, so after Dec 22.
- **Bigger version**: a Help page per area with short how tos and screenshots, search, and the tips linking to it; a "What's new" line after big releases. Not needed to answer the panel.
- More tip pages (Analytics, Users, Settings, Audit logs) by adding rows to `helpContent.ts` and the backend id list.
