# 0054 rationale: First time help

## Context

**What help exists today.** On the web: the context line under each page title (`PageHeader`), empty states with one sentence and an action (`EmptyState`, about 20 uses), `NothingForRole` on the dashboard, field helper text in Settings and the New repair form, and the "no access" banner. No help page, no welcome, no tips. The Knowledge base holds repair guides (the fix library), which is help for the truck, not for the app. On the phone (`welinc-mobile-vrms_vmms`, VRMS tab): no first open screen; the flow is short (My repairs, a ticket) with its own empty states.

**Where per person UI state lives today.** Device level things use `localStorage` keyed by user id: sidebar collapse, open nav sections, the reports side panel, the garage picker, drafts, desktop popups. Things about the person live in the backend: notification preferences (`notification_preferences`), saved reports, garages.

**Constraints.** The design rules ask for calm working pages (suite `design.md`: no decorative color, no gradients, no illustrations on work pages; four states per screen). The account menu was set to two items on Nov 24. Six days to the integration defense, and every VRMS page is still being redesigned, so anything tied tightly to page layout will break.

## Options considered

### Option 1: key driven welcome dialog plus page tips, stored in the backend (chosen)
**Pros**: small (one table, two routes, three components); follows the person, so it shows once per person, not once per browser; the reseed resets it for the demo; it reuses the dialog and popover the app already has; content is data, so a page redesign only edits text. **Cons**: one backend change and migration; tips are text, not a walk through the real screen.

### Option 2: the same, stored in `localStorage`
**Pros**: no backend change, fastest. **Cons**: "seen" is per browser, not per person. Garage desktops are shared and people move between the office PC, their laptop and their phone's browser, so the welcome would come back on every new browser and after the storage is cleared, and Got it would not mean "I know this". The demo would also depend on what the presenting laptop has stored.

### Option 3: a product tour library (react-joyride, Shepherd, driver.js)
**Pros**: points at real buttons step by step; looks impressive in a demo. **Cons**: a new dependency; spotlights and overlays break the calm rules; the anchors (CSS selectors) break whenever a page is redesigned, which is happening to every VRMS page now; tours are known to be skipped by most users; it would need its own phone layout. Not worth it for four steps and eight short texts.

### Option 4: a Help page only
**Pros**: one place for everything. **Cons**: first time users don't know it exists; it needs screenshots that go stale with the redesigns. Kept as the bigger version (follow up).

## Rationale

The panel asked for help for people who have never used VRMS. The most useful moment is the first sign in (where do I start?) and the first visit to a busy page (what is this?). A checklist of at most four places answers the first: it is short enough to read, picked by the person's own keys so a mechanic never sees Reports and an Admin never sees "Work a ticket", and the ticks give a sense of progress without forcing a tour. A small help button with a popover answers the second, and opening it once by itself is what makes it discoverable; after that it stays quiet.

Steps tick by visit because VRMS cannot cheaply tell "did the task" for every step, and a visit is true and easy to explain. Picking steps by keys, never by role names, follows suite spec 0018 child 0002 and makes custom roles and the new Operations role (spec 0053) work with no extra code.

Storage goes in the backend because "has this person seen it" is a fact about the person, like their notice settings. It costs one tiny table, and it lets the phone app reuse the same row later.

**Fits VRMS?** Yes: it uses the existing dialog, popover and account menu, no new look, and every text is in VRMS words (repair, ticket, garage, sign off). Mechanics use the phone app mostly; their web steps are the same three things the phone does, so a phone card later can say the same.

## Decisions to confirm

1. **Store "seen" in the backend** (AC-11). Recommended: yes, a `help_progress` table, so help shows once per person on any device and the reseed resets it for the demo. The alternative is `localStorage` (no backend change, but it shows again on every new browser and depends on the demo laptop).
2. **Getting started in the account menu** (AC-7). Recommended: yes, as a third item in VRMS only, because the menu is where people look for "help" and it is one line. The alternative is a "Show getting started" button on the profile page, which keeps the menu at two items but is harder to find.
3. **Tips open by themselves once** (AC-9). Recommended: yes, on the first visit only, because a first time user won't press a small help icon they don't know about. The alternative is tips only on press, which is quieter but most people would never see them.

Defaults decided here that you can overturn: the step list and its order, at most four steps, ticking by visit, the eight tip pages and their wording, × closing for the session only, no phone change this round, no tour library.

## References

- welinc-web-vrms: `components/layout/PageHeader.tsx`, `AccountMenu.tsx`, `DashboardShell.tsx`, `navItems.ts` (pages by key), `components/shared/EmptyState.tsx`, `ResponsiveDialog.tsx`, `components/ui/popover.tsx`, the `localStorage` users listed in Context
- welinc-backend-vrms: `prisma/schema.prisma` (`NotificationPreference`, `VrmsPerson`), `src/auth/permissions/permissions.controller.ts` (`GET /vrms/permissions/me`), `prisma/seed.ts` (table cleanup), `src/modules/vrms/directory/erasure-rewrite.ts`
- welinc-mobile-vrms_vmms: no first open screen today
- Suite `design.md` (Feedback, Every screen has four states, Banned), `docs/context/vrms/design.md`
- Suite spec 0018 child 0002 (keys, never role codes); VRMS spec 0053 (Operations steps)
