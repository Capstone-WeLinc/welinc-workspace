# 0089: First time help (Getting started and About this page), and a default of 1 required helper

**Status:** Built locally, not pushed. Checked by tests, lint, type check, a production build and browser checks on 2026-12-22 (see [verify.md](verify.md)); a driver-token check and the full backend CI are still open. Planned branches: `BMS/first-time-help` in `welinc-web-bms` and `welinc-backend-bms` (into `development`); workspace branch `docs/bms-first-time-help` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-web-bms` (all three roles), and `welinc-backend-bms` (booking service: one table, two routes; gateway: one route). Part 1 is web only. A third request, hiding maintenance from Operations' calendar, is written up in [0082](../0082-scheduling-calendar-redesign/index.md) (section "Operations calendar: no truck maintenance") because that spec owns the calendar.

Related: [VRMS 0054](../../vrms/0054-first-time-help/index.md) (the help this copies), [0077](../0077-navbar-notification-settings-return-date/index.md) (per person settings live in the booking service too), [0031](../0031-system-switcher/index.md) (the account menu).

## 1. Required helpers shows 1 by default

**Problem:** the Vehicle details window (Vehicle & Team Availability, for Admin and Operations: one page, one window) showed "Required helpers 0" for a truck whose helper count was not recorded.

**What it does:** a truck with no helper count (empty or 0) now shows **1**, the same default Scheduling already uses when assigning. A truck with a recorded count, or a range ("1 to 2"), is shown as recorded. Nothing is written back: this is how the window reads the number.

## 2. First time help, as in VRMS

Applies to Admin, Operations and Customer Service on the web. The phone app is not touched.

**Getting started dialog.** The first time someone opens BMS, a small dialog lists up to four places to start for their role, each ticking once they have opened it:

| Role | Places |
|---|---|
| Admin | Approvals, Bookings, Scheduling, Analytics & AI |
| Operations | Dashboard, Scheduling, Job Order, Vehicle & Team Availability |
| Customer Service | Bookings, For Approvals, Daily Sales, Post Service |

- Opens by itself once per browser tab session, a moment after the first page, unless it is dismissed or every place is done. It never opens over another dialog.
- **Got it** puts it away for good. The × and Escape close it for this tab session only. **Open** goes to the page.
- **Getting started** in the account menu (the initials, top right) brings it back any time, dismissed or not.

**About this page.** A small **?** button after the page title, on the pages in the list below. Its two or three lines open by themselves on the first visit to that page, without taking keyboard focus (a screen reader hears them), and never again by themselves. The button opens them any time. They do not open by themselves on the page where Getting started has just opened.

Pages with a tip: Dashboard, Approvals, Bookings, Scheduling, Job Order, Vehicle & Team Availability, Post Service, Sales Report, Analytics & AI, Team Management (Admin), For Approvals and Daily Sales (Customer Service). Each tip is worded for the role reading it (revised 2026-12-22): Operations' Scheduling tip explains assigning and the other-garage box, Admin's says Operations does the assigning, Customer Service's Bookings tip says reschedules, cancellations and refunds go to an Admin. Pages whose meaning is the same for everyone (Approvals, Sales Report, Team Management) share one text.

**Stored per person.** What someone dismissed, ticked or saw is kept in the booking service, so it follows them to another computer.

| | |
|---|---|
| Table `help_progress` | `user_id` (key), `welcome_dismissed_at`, `steps_done[]`, `tips_seen[]`, `updated_at`. No row means nothing seen. Migration `20261221120000_help_progress`. |
| `GET /bms/help` | The caller's own progress. |
| `PATCH /bms/help` | Exactly one of `{ dismissWelcome: true }`, `{ stepDone: id }`, `{ tipSeen: id }`. Adding an id twice changes nothing. Unknown id: 400 `UNKNOWN_HELP_ID`. None or several changes: 400 `ONE_HELP_CHANGE`. |
| Who | Admin, Customer Support and Operations only (the phone roles are refused), and only their own row. |

If the help calls fail, BMS works as before: nothing opens by itself, the **?** buttons and the menu item still work, and a failed save is not retried.

## What does not change

- Any booking, scheduling, job order or report behaviour. The help only adds a button, a dialog and a menu item.
- The phone app, VMMMS and VRMS.
- No tour library, no spotlight, no animation beyond the standard dialog and popover.

## Where

- Web: `src/lib/help/helpContent.ts` (steps, intro, tips, which page is which), `src/lib/help/helpProgress.ts`, `src/components/help/` (`HelpProvider`, `GettingStartedDialog`, `AboutPage`), `components/pageheader/Pageheader.tsx` (the button after every page title, found from the address, so no page needed wiring), `components/shared/AccountMenu.tsx`, `App.tsx`, and `pages/admin/VehicleAvailability.tsx` (part 1).
- Backend: `bms-booking-service/src/help/`, `prisma/schema.prisma` and the migration, `app.module.ts`; `bms-gateway/src/routes.ts` (`/help` goes to booking).

## Testing

See [verify.md](verify.md).

## Deploy notes

Run the booking migration (`prisma migrate deploy`), then redeploy booking, the BMS gateway and the web app. No new variable. A person who signs in before the migration runs simply sees the help closed (the call fails and is ignored).
