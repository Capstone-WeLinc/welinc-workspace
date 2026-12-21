# Verify

Browser checks were run on 2026-12-22 (headless Chrome on the local stack, as Admin, Operations and Customer Service test accounts). They found two small things, fixed: the tip opened before Getting started and blocked it, and the tip popover touched the phone screen edge; a tip already seen was also saved again on every close. Still open: a driver token getting 403, and the full backend CI.

Checked on 2026-12-21: web type check, lint (0 errors; the warnings were there before), 85 unit tests (9 new for the help content and progress rules), and a production build; booking service type check, Prisma validate and 9 new Jest tests; gateway route tests (9, one new). Not run: the full backend CI sequence and the browser checks below. Tick only what was actually checked.

## Automated

- [x] Web: each role gets 1 to 4 steps with known ids; a step's page ticks that same step; a page ticks only its role's steps.
- [x] Web: pages are found from addresses of all three roles; pages without help return nothing.
- [x] Web: every tip has a title and text of at most 260 characters for every role.
- [x] Web: a change is applied once, the first dismissal is kept, and Getting started opens by itself only while not dismissed and a step is left.
- [x] Booking: an empty progress when there is no row; stored progress returned; one change makes one statement.
- [x] Booking: none, several or wrong-shaped changes are refused 400; unknown ids (including a tip id used as a step) are refused 400 `UNKNOWN_HELP_ID`.
- [x] Gateway: `/bms/help` goes to booking; `/bms/helpers` does not.
- [x] Full backend CI (`lint:ci`, `typecheck`, `build`, `test`) in `welinc-backend-bms`, run 2026-12-22 before pushing: all pass.
- [x] Web: lint (0 errors), type check, 85 unit tests, the session tests (25) from an uppercase `C:\` path, and `build:prod` with the CI addresses, run 2026-12-22 before pushing.

## Database

- [x] After `prisma migrate deploy`, `help_progress` exists with `user_id` as its key. Checked on the local database.
- [x] Sending the same `tipSeen` twice leaves one entry; two tabs racing leave no duplicate. Six statements at once left one entry.

## Web (browser)

- [x] Required helpers: a truck with no count shows 1 in Vehicle details, as Admin and as Operations; a truck with a count shows it; a range still reads "1 to 2". Checked 2026-12-22 in a headless browser as Operations and Admin. The local trucks all have a count, so the "no count" and range cases were checked by changing the details answer in the browser; the real first truck shows its count.
- [x] A new account (or a deleted `help_progress` row) sees Getting started a moment after the first page, with its role's places. Operations, Customer Service and Admin each saw their own places.
- [x] Open ticks a place; the tick shows without reload. "x of y done" is right. Dashboard and Scheduling ticked after visiting; "2 of 4 done".
- [x] Got it: it does not open again after a reload or a new tab. × and Escape: it opens again in a new browser session. Checked with a new browser session; the × / Escape case was not tried.
- [x] Account menu, Getting started: opens the dialog whether or not it was dismissed. Opened with ticks after it was auto-opened.
- [x] The **?** after the title opens the tip; on a first visit it opens by itself without taking focus, and not again after closing. Not again by itself after closing and reloading in the same tab. A brand new browser session shows a page's tip once if that page was never seen.
- [x] On the page where Getting started has just opened by itself, the tip waits for the next visit. This found a bug on 2026-12-22 (the tip opened first and blocked the dialog); fixed so the dialog goes first and the tip waits.
- [x] Blocking `/bms/help` in the network tools: BMS works, nothing opens by itself, the **?** button still opens its tip.
- [ ] A driver or helper token gets 403 on `/bms/help`.
- [x] Phone width: the dialog and the tip fit the screen. 390 px wide: the dialog fits; the tip popover got a 16 px edge margin after it touched the edge.

## Commands

- Web: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build:prod` (with the CI's two `VITE_*` addresses).
- Booking: `npx prisma validate`, `npx jest src/help`.

## Tip wording (revised 2026-12-22)

- [x] Unit test: every tip has a title and text of at most 260 characters for all three roles.
- [x] Every page's tip opened and fit on screen in the browser on 2026-12-22 as Admin (10 pages), Operations (4) and Customer Service (5). Still for the team to read: that each sentence matches how they use the page.
- [ ] (kept for the team) Read each page's tip once as its role and confirm it matches what the page does (Admin: Dashboard, Approvals, Bookings, Scheduling, Job Order, Availability, Post Service, Sales Report, Analytics & AI, Team Management; Operations: Dashboard, Scheduling, Job Order, Availability; Customer Service: Dashboard, Bookings, For Approvals, Daily Sales, Post Service).
