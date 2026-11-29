# Verify: in app notifications · spec 0031 · updated 2026-11-28

_Steps derived from spec 0031 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones. Slice 1 (one event end to end) only; later slices append their own._

Accounts that need no emailed code: `vrms.chief@welinc.com` (chief1234) and `mech.juan@welinc.com` (mechanic1234). Run `npm run seed` in `welinc_vrms_backend` first.

## UI / manual

- [ ] Sign in as Juan at 1280px: the bell sits left of the account menu (and left of the switcher for anyone who has one), 40px round, with a navy badge showing the number of tickets with unread items; its accessible name reads "Notifications, N unread" → AC-5
- [ ] With 0 unread (Mark all read), the badge disappears and the name reads "Notifications" → AC-5
- [ ] Open the bell: Unread is selected; each group shows the plate chip, ticket number, newest title, message, actor and relative time; a ticket with several items shows "N updates" and a chevron that opens its items newest first → AC-7
- [ ] Switch to All: read groups show too, without unread dots; Unread with nothing unread shows "You're all caught up" → AC-7
- [ ] Stop the backend (`docker stop welinc_vrms_backend`) and open the bell: the error state with Retry shows; start it again, Retry loads the list → AC-7
- [ ] Keep Juan's page open; as the chief, add Juan to an Assigned ticket (`POST /vrms/repairs/:id/assignments`): within 2 seconds the badge goes up and, if the panel is open, the group appears on top "just now", without a reload → AC-11
- [ ] Click that group: `/repairs/:id` opens, the panel closes, focus is back on the bell, and the badge goes down by one → AC-8, AC-10
- [ ] Open a group's items, click "Mark as unread" on a read item: the dot and the badge come back → AC-9
- [ ] At 375px the bell opens a full height sheet with a close button; Escape closes the popover or sheet and focus returns to the bell; Tab reaches every row, chevron and button → AC-10
- [ ] With a screen reader (or reading the `aria-live` paragraph beside the bell), a new item is announced "New notification: <title>" → AC-10

## Commands

Mint tokens with check-system's web flow, or sign in through the portal and copy the access token from the refresh answer.

- [ ] `curl -N -H "Authorization: Bearer $JUAN" http://localhost:3000/vrms/notifications/stream` → `Content-Type: text/event-stream`, `Cache-Control` with `no-store`, a `ping` event every 25 s, and the response ends by itself after 150 to 180 s (or at token expiry) → AC-13
- [ ] Same stream while the chief assigns Juan → an `event: notification` with `{ item, counts }` arrives within 2 s → AC-11
- [ ] Cross replica: start a second backend replica (or a second `node dist/src/main.js` on another port against the same database), hold the stream on one and assign through the other → the item still arrives → AC-11
- [ ] A chief adds themself to a ticket → no notification row for the chief → AC-2
- [ ] An assignment that fails after the notify call (for example a stale `lastUpdatedAt`) → no new `notifications` row and no stream event → AC-1
- [ ] `PATCH /vrms/notifications/inbox/<Juan's id>/read` with the chief's token → 404 `NOTIFICATION_NOT_FOUND` → AC-21
- [ ] The same read twice with Juan's token → the same counts both times, and only one `read` event on the stream → AC-9
- [ ] `GET /vrms/notifications/stream` with no token → 401 → AC-21
- [ ] `GET /vrms/notifications/inbox?cursor=abc` → 400 `INVALID_CURSOR`; `?limit=500` → 400 → AC-30
- [ ] `GET /vrms/notifications/inbox` → `{ items, nextCursor, counts: { total, unread } }`, each item with `source: "vrms"`, `category`, `severity`, `isRead`, `actionTarget`, and `Cache-Control: no-store` → AC-27, AC-30
- [ ] `GET /vrms/notifications/inbox?view=grouped&filter=unread` pages 20 groups with a `nextCursor`, and Show more never repeats or splits a group → AC-7
- [ ] `npm run openapi:check` in welinc-backend-vrms passes, and `docs/openapi.json` lists every `/vrms/notifications/*` route with its errors → AC-30
- [ ] After `npm run seed`: `notifications` holds read and unread `ticket.assigned` rows for the seed mechanics, none from a person to themself, and every open ticket already Due soon or overdue has `due_soon_alerted_for` (and `overdue_alerted_for` when past due) equal to its `due_at` → AC-29, AC-4

## Value sourcing

- [ ] Recipients by permission: give a custom role `ticket.verify` in the portal, then (slice 2) a ticket moved to For verification notifies a person holding only that custom role, and not a deactivated one → AC-3
- [ ] Actor skip uses the token's user id (`sub`), not the name: two people with the same name still both receive → AC-2
- [ ] Title and message are frozen: rename the actor in welinc-auth, the old item still shows the old name; an erased actor reads "Deleted user" in `actor_name`, the title and the message → Wording
- [ ] Wording dates are Asia/Manila: a due date at 2026-11-28T07:00Z reads "Nov 28, 3:00 PM" whatever the server or browser timezone → Wording
- [ ] One item per person per action: an edit that adds a mechanic and changes the due date gives that mechanic only `ticket.assigned` → AC-31
- [ ] The badge counts tickets with unread items, not items: two unread items on one ticket show 1 → AC-5
- [ ] The target comes from the allow list: a `REPAIR_TICKET` item opens `/repairs/:id`; an unknown `targetType` doesn't navigate → AC-8

## Acceptance criteria coverage (slice 1)

- AC-1 rollback step · AC-2 actor skip · AC-3 value sourcing (slice 2 event) · AC-4 seed markers · AC-5 badge steps · AC-7 panel and grouped paging · AC-8 click step · AC-9 mark unread and idempotent read · AC-10 sheet, keyboard, live region · AC-11 live and cross replica · AC-13 stream end · AC-21 404 and 401 · AC-27 flat shape · AC-29 seed · AC-30 OpenAPI and no-store · AC-31 one item per action
- Not yet built (later slices): AC-4 job, AC-6, AC-12, AC-14 to AC-20, AC-22 to AC-26, AC-28

---

# Slice 2: every event and the timed job · updated 2026-11-28

_Run `npm run seed` first. Admin `vrms.admin@welinc.com` (admin1234), Chief `vrms.chief@welinc.com` (chief1234), Mechanic Juan `mech.juan@welinc.com` (mechanic1234). Check rows with `select type, recipient_user_id, actor_name, title, message, severity from notifications order by created_at desc limit 20` in `welinc_vrms_db`._

## UI / manual

- [ ] As Juan, start work on one of his tickets and send it for verification; as the Chief, open the bell: a "REP-… waits for verification" item from Juan → AC-1, AC-3
- [ ] As the Chief, Return to mechanic with remarks: Juan's bell shows "REP-… sent back" with the remarks quoted, severity warning; the Chief gets nothing → AC-1, AC-2
- [ ] Send it again and Close it as the Chief: Juan's bell shows "REP-… closed", and the message names the Chief ("<Chief> verified and closed <plate>.") → AC-1
- [ ] As the Admin, cancel an Assigned ticket with a reason: each assigned mechanic gets "REP-… cancelled" with the reason; the Admin gets nothing → AC-1, AC-2
- [ ] As the Admin, raise a ticket's priority in Edit details (its due date is automatic, so it moves too): each assigned mechanic gets exactly one item, "REP-… is now High", whose message ends "Due Nov 29, 3:00 PM." and no separate due date item → AC-31
- [ ] As the Admin, change the due date by hand to an earlier time: "REP-… due date changed", "Now due … (was …)", severity warning; to a later time: severity info → AC-1
- [ ] As the Admin, edit an issue's system so the automatic date moves: the mechanics get one due date item naming the Admin (the person whose edit moved it) → AC-1, Value sourcing
- [ ] As the Admin, remove Juan from a ticket in Edit mechanics: Juan gets "Removed from REP-…" → AC-1
- [ ] A referral item opens `/repairs?view=referrals&referral=<id>`; an expedite item opens its ticket → AC-8

## Commands

- [ ] Send a test referral as VMMS (`POST /vrms/integrations/vmms/repair-referrals` with a `vmms` service token, see `docs/integration/repair-integration.md`): one `referral.received` row per `integration.respond` holder, actor "VMMS", "New referral from VMMS", "<plate>, N findings from <WO>"; resending the same body adds no rows → AC-1, AC-3
- [ ] Send a test expedite as BMS (`POST /vrms/integrations/bms/expedite-requests` with a `bms` service token): one `expedite.received` row per `integration.respond` holder, actor "BMS", severity warning, the reason quoted → AC-1, AC-3
- [ ] Accept that expedite with a higher priority and a date: each assigned mechanic gets one `ticket.priority_changed` naming the new date, no `ticket.due_changed` → AC-31
- [ ] Timed job: set an open assigned ticket's `due_at` to one minute ago and another's to an hour from now (clear both markers), wait up to 5 minutes: one `ticket.overdue` per assigned mechanic plus each `ticket.verify` holder, actor "VRMS", severity critical; one `ticket.due_soon` for the assigned mechanics; the log says "Sent 2 due date alerts"; both markers equal `due_at` (overdue also stamps `due_soon_alerted_for`) → AC-4
- [ ] Wait another 5 minutes: no new rows for those two tickets → AC-4
- [ ] Move the overdue ticket's date into the future and back past now by hand: one more overdue round, not two → AC-4
- [ ] Run a second backend (`node dist/src/main.js` on another port, same database) through one job tick: still one alert per ticket per date → AC-4
- [ ] Clear a ticket's due date in the database: the job never alerts it → AC-4
- [ ] `npm run seed` prints "Notifications: N (… unread, 10 types)"; `select type, count(*), count(*) filter (where read_at is null) from notifications group by 1` shows assigned, unassigned, sent back, verify requested, verified, cancelled, priority changed, due changed, due soon and overdue, each with read and unread rows; at least one ticket has `sent_back_at` set (the "Sent back to me" list); no row has `recipient_user_id = actor_user_id`; the job's next tick sends nothing for seeded tickets → AC-29, AC-2, AC-4

## Value sourcing

- [ ] Recipients by permission: give a custom role `ticket.verify` in the portal; a move to For verification notifies a person holding only that role, and not a deactivated one → AC-3
- [ ] Recipients by assignment: a mechanic deactivated in the portal stops getting sent back, closed and overdue items for tickets still listing them → AC-3
- [ ] Actor of a recomputed date is the person whose edit triggered it (issue edit, priority edit, knowledge link), never "VRMS" → Value sourcing
- [ ] A priority edit on an unlocked Closed ticket notifies nobody (open tickets only) → Event catalog
- [ ] Wording dates are Asia/Manila: a ticket due at 00:57 UTC reads "8:57 AM" → Wording
- [ ] The job's Due soon line matches the Due soon chip: a ticket shows the chip on the list at the same tick it gets the alert (spec 0030's `dueSoonAt`, `tickets.due_soon_hours`) → AC-4

## Acceptance criteria coverage (slice 2)

- AC-1 every hooked event · AC-2 actor skipped on each · AC-3 custom role and deactivated people · AC-4 job, two replicas, changed and cleared dates, seed markers · AC-29 seed (10 of 12 types; referral and expedite with feature 72, amended 2026-11-29) · AC-31 priority plus date as one item

---

# Slice 3: preferences and defaults · updated 2026-11-28

_Juan `mech.juan@welinc.com` (mechanic1234) needs no emailed code. The Settings section needs `settings.manage` (the Admin, who gets a code by email; for `@welinc.com` it is printed in the auth log). Check stored choices with `select type, in_app, email from notification_preferences` in `welinc_vrms_db`._

## UI / manual

- [ ] As Juan, open the bell and click the gear: "Notification settings" lists all 12 types in four groups (Your work, Verification, Deadlines, Other systems), each row with a Bell and an Email switch → AC-18
- [ ] "You are assigned to a ticket" and "Your ticket is sent back" show the Bell switch on and disabled, with "Always on for your own work" → AC-18
- [ ] "A ticket is overdue" says "Your own tickets always reach the bell" and its Bell switch can be turned off → AC-18
- [ ] With `NOTIFY_SMTP_HOST` blank: the note "Email isn't set up on this server…" shows and every Email switch is off and disabled → AC-26
- [ ] Turn off the Bell for "Your ticket is verified and closed": it stays off after closing and reopening the bell, a row `ticket.verified | f |` exists, and "Reset to defaults" is now enabled → AC-19
- [ ] Click "Reset to defaults": every switch goes back to its default and `notification_preferences` holds no rows for Juan → AC-19
- [ ] Stop the backend and flip a switch: it springs back and a toast says it couldn't save; start the backend, open the gear again: the error state with Retry shows while it is down → AC-19
- [ ] Open `http://localhost:8001/dashboard?notifications=settings`: the bell opens straight on its gear view and the parameter leaves the URL; Back loads the inbox → AC-24 (settings link)
- [ ] As the Admin, Settings shows a Notifications section at `/settings/notifications` with "Email by default" (12 switches, only assigned and overdue on) and "Delivery and history" (Wait before emailing 10 minutes, read 90 days, unread 180 days); Thresholds no longer lists any of them → AC-20
- [ ] As the Admin, try 61 minutes for the email wait: the field says "Enter a number from 0 to 60." and Save stays disabled → AC-20
- [ ] As a Mechanic, `/settings/notifications` shows the 403 page; the gear footer shows "Defaults for everyone" only to `settings.manage` holders → AC-20

## Commands

- [ ] `GET /vrms/notifications/preferences` with Juan's token → 200, `Cache-Control: no-store`, `emailAvailable` false locally, 12 `types` with `bell`, `bellLocked` (`all`, `assigned` or `none`), `email`, `emailDefault`, `customized` → AC-18, AC-30
- [ ] `PUT` `[{"type":"ticket.assigned","bell":false}]` → 422 `TYPE_LOCKED`; `[{"type":"ticket.nope","email":true}]` → 422 `UNKNOWN_TYPE`; a body with `"userId"` → 400; a body that isn't a list → 400; nothing is stored by any of them → AC-18, AC-21
- [ ] `PUT` `[{"type":"ticket.verified","bell":false,"email":true}]` → the reply shows `bell: false, email: true, customized: true`; then `[{"type":"ticket.verified","bell":null,"email":null}]` deletes the row → AC-19
- [ ] A choice is per person: Juan's choices don't change the chief's `GET` → AC-21
- [ ] `npm run openapi:check` passes and `docs/openapi.json` lists `GET` and `PUT /vrms/notifications/preferences` with 422 `UNKNOWN_TYPE` and `TYPE_LOCKED` → AC-30

## Value sourcing

- [ ] Email default from Settings: store `notifications.email.ticket_cancelled = true` (Admin Save, or `app_settings` plus a `settings_state.version` bump): Juan's `GET` shows `email: true` for it at once; Juan, after choosing Email off, keeps off → AC-20, AC-19
- [ ] `inApp` from the stored choice: with Bell off for `ticket.unassigned`, remove Juan from a ticket (Edit mechanics): no `notifications` row for him; turn it back on and do it again: a row → AC-19
- [ ] Bell lock from the catalog: with Juan's Bell off for `ticket.overdue`, an overdue round on a ticket assigned to Juan still writes his row with `in_app` true; a verifier with Bell off gets no row (email off locally) → AC-18
- [ ] `emailAvailable` from `NOTIFY_SMTP_HOST`: set `NOTIFY_SMTP_HOST=mailpit` and `NOTIFY_SMTP_FROM` in `.env`, recreate the backend container: `emailAvailable` turns true and the Email switches enable; `NOTIFY_SMTP_USER` without `NOTIFY_SMTP_PASS` stops the boot with the pairing message → AC-26

## Acceptance criteria coverage (slice 3)

- AC-18 gear view, locks, overdue note, 422 `TYPE_LOCKED` · AC-19 stored as set, Reset, Bell off writes nothing, rollback toast · AC-20 Settings section, limits, default reaches people who haven't chosen · AC-21 own choices only, no user id accepted · AC-26 Email switches disabled without a host · AC-30 OpenAPI and no-store
- Built here, used by slice 4: Bell off plus Email on already writes the `in_app` false row; the `EMAIL` delivery itself is queued in slice 4

## Task 11a: the settings view lists only what you can receive (AC-18, amended 2026-11-28)

1. Sign in as `mech.juan@welinc.com` and open the bell's gear. You should see 9 types in Your work and Deadlines, with no Verification or Other systems group, and overdue locked ("Always on for your own work").
2. Sign in as `vrms.chief@welinc.com`. You should see 10 types, with overdue free to switch and the note "Your own tickets always reach the bell".
3. Sign in as `vrms.admin@welinc.com` (emailed code). You should see 4 types (verification, overdue with a free switch, referral, expedite).
4. Optional: give a custom role none of `ticket.assignable`, `ticket.verify` or `integration.respond` in the portal. Its holder should see "Nothing in VRMS notifies you yet."
5. Checked live on 2026-11-28: steps 1 and 2 through the API. Steps 3 and 4 are covered by unit tests only.

## Slice 4: email, local part (tasks 13 to 15, built 2026-11-29)

Tip: to skip the 10 minute wait, set **Email delay** to 0 in Settings, Notifications, and put it back to 10 after.

1. Start the stack and open `http://localhost:8025` (Mailpit). As the Chief, assign `mech.juan@welinc.com` to a ticket. Once the delay passes, one email should arrive for Juan, with a subject starting `[VRMS] Assigned to`, an Open in VRMS button to the ticket, and a "Choose which emails you get" link to `/?notifications=settings`. Checked live on 2026-11-29 (SMTP 250). → AC-22, AC-24
2. Assign Juan to another ticket and mark the item read in his bell before the delay ends. No email should arrive, and the Deliveries tab should show the row as Dismissed with "Read in VRMS or turned off". Checked live on 2026-11-29. → AC-22
3. Assign Juan to three tickets within one delay. You should get one email, "3 updates in VRMS", listing all three with their links. Unit tested only. → AC-23
4. Turn Juan's Email switch off for assigned, then assign him again. No email should be queued. Turning it off after the email was queued should dismiss it at send time. → AC-19, AC-22
5. Stop Mailpit (`docker stop welinc_vrms_mailpit`) and assign Juan. The row should stay Sending with `ECONNECTION` or `ETIMEDOUT` and retry. Start Mailpit again and it should be sent. → AC-25
6. As the Admin, open Audit logs, Deliveries, and filter Target Email. The rows should read "Notification email by email", and the payload should show only `recipientUserId` and `notificationIds`, with no address or text. Not checked live (the Admin needs an emailed code). → AC-25
7. Blank `NOTIFY_SMTP_HOST` in the compose file, then recreate the backend. Assignments should queue no email, and the Email switches should be disabled with the note. → AC-26

Value sourcing: due time = now plus `notifications.email_delay_minutes`; bundled rows = the claimed row plus the person's other due `PENDING` email rows; address = `VrmsPerson.email` at send time (change Juan's email in the portal before the delay ends, and the email should go to the new address); retry or fail = SMTP code into `lastStatusCode`.

## Slice 5: live polish (tasks 17 to 21, built 2026-11-29)

Tip: to make a notification without another person, insert a `notifications` row for yourself and send `pg_notify('vrms_notifications', '{"k":"new","u":{"<your id>":["<row id>"]}}')` in the same transaction. That drives the same stream path as a real event. Delete the rows after.

1. Sign in as `vrms.chief@welinc.com` and open VRMS in two tabs. In DevTools, `await navigator.locks.query()` should show `vrms-notifications` held once and pending once, and the Network tab should show one `/vrms/notifications/stream` request across both tabs. Checked live on 2026-11-29. → AC-12
2. With both tabs open, create an item for Ramon. The visible tab shows a toast with an Open button; the hidden one shows no toast, but its badge and live region update. Checked live on 2026-11-29. → AC-12, AC-15, AC-10
3. In one tab, open the item's group in the bell. The other tab's badge and tab title should drop within 2 seconds. Do the same with Mark all read and with Mark as unread. Checked live on 2026-11-29 for the group read. → AC-9
4. Close the tab holding the stream. The other tab should hold the lock and open its own stream within 5 seconds. Checked live on 2026-11-29 (at once). → AC-12
5. The tab title should read `(N) <page title>`, with `(99+)` above 99 and no prefix at 0, and keep the count when you move between pages. Checked live on 2026-11-29 (`(27) Dashboard · VRMS`). → AC-6
6. Open a ticket's page, then create an item for that ticket. No toast should show there; create one for another ticket and it should. Click Open on a toast: the target opens and the group is read. Checked live on 2026-11-29 for the suppression. → AC-15, AC-8
7. Create four items quickly. At most 3 toasts should show. With the OS set to reduce motion, toasts should appear without sliding. → AC-15
8. Stop the gateway (`docker stop welinc_api_gateway`) for a minute, then start it again. After the third failed try, the browser should call `/vrms/notifications/inbox/count` every 30 seconds while a tab is visible, and `/vrms/permissions/me` every 60 seconds; once it is back, the stream should open within 60 seconds and the polls should stop. Nothing on screen should change. → AC-14
9. Open more than 5 streams for one person on one replica (for example with `curl -N` and a token). The browser should get 429 `STREAM_LIMIT`, wait 10 seconds, and not count it as a failure (no switch to the poll). → AC-14
10. Send `pg_notify('vrms_notifications', '{"k":"perm","u":"*"}')`. Every open tab should call `/vrms/permissions/me` once, with no bell item. Checked live on 2026-11-29. → AC-16
11. In the portal, give Ramon another VRMS role (or take one away). Within the directory poll (30 s), his open tabs should refresh their token (`/vrms/session/refresh`) and then refetch permissions, and the sidebar should follow the new role without a reload. → AC-16
12. Switch the AI module off in Settings. Every open tab should refetch permissions at once and hide the AI parts. → AC-16
13. Open the bell's gear, This browser, Desktop pop ups. Turning it on asks the browser's permission; allow it. Move to another app or tab so no VRMS tab is visible, and create an item: one system notification should show, even with two VRMS tabs open. Click it: VRMS comes to the front on the item's target, and the group is read. With a VRMS tab visible, no pop up should show. Not checked live (headless browser). → AC-17
14. Block notifications for `localhost:8001` in the browser's site settings. The switch should be off and disabled, with the note on how to allow it. Allow them again and come back: the switch should be usable again. → AC-17

Value sourcing: toast suppression = the current route's ticket id against `repairTicketId` (step 6); desktop pop up allowed = `Notification.permission` plus `vrms.desktopNotifications` in `localStorage` (clear the key and the switch reads off, steps 13 and 14); the `permissions` signal = a new matrix or settings version (all), or a role or roster change for one person (steps 10 to 12); the badge and title count = `unreadGroups` from the stream, a tab's own read call, or the 30 second poll (steps 3, 5 and 8).

## Acceptance criteria coverage (slice 5)

- AC-6 steps 5 · AC-9 step 3 · AC-12 steps 1, 2 and 4 · AC-14 steps 8 and 9 · AC-15 steps 2, 6 and 7 · AC-16 steps 10 to 12 · AC-17 steps 13 and 14
- Unit tested: the relay (lock handoff, roll call, visibility map, no Web Locks), the title prefix, the toast rules, the backend signals (matrix and settings versions, directory role changes, roster changes)

## Slice 6: housekeeping (task 22, built 2026-11-29)

1. Insert four rows for one person: read 100 days ago, unread 100 days ago, email only (`in_app` false) 8 days ago, and read 1 day ago. Run the job (it fires at 3:45 AM Manila; locally you can call `NotificationRetentionJob.run()` from a script, or wait a night). Only the old read row and the email only row should be gone. Checked on 2026-11-29 against the real table with the job's conditions in a rolled back transaction. → AC-28
2. In Settings, Notifications, set read retention to 30 days. The next run should also delete read rows older than 30 days, and keep unread ones until the unread retention. → AC-28, AC-20
3. Make a ticket overdue, let the alert run, then delete its notifications by hand. The next due alerts run should not alert again, because the marker lives on the ticket. → AC-4
4. Break the job (for example stop the database during a run). It should log the error, report `notification-retention` to Sentry when a DSN is set, and the app should keep running. → AC-28

Value sourcing: read age = `notifications.read_retention_days`; unread age = `notifications.unread_retention_days`; email only age = a fixed 7 days; every age counts from `createdAt`.

## Acceptance criteria coverage (slice 6)

- AC-28 steps 1, 2 and 4 · AC-4 (no repeat after retention) step 3

## Task 16: staging email (2026-11-29, shared Brevo account)

Run on 2026-11-30: step 1 passed (`vrms-backend-staging` has all five `NOTIFY_SMTP_*` names; `vrms-seed-staging` and `vrms-migrate-staging` have none). Step 2 half passed: assigning Juan dela Cruz on REP-20261116-XKIU gave one `EMAIL` delivery, Sent on the first try with SMTP 250, but to `mech.juan@welinc.com`, a domain we don't own, so nothing reached the team inbox. That finding led to the 2026-11-30 amendment; steps 2 to 4 are replaced by tasks 24 to 27 below.

## Tasks 24 to 27: own account, no links, staging redirect (amended 2026-11-30)

1. Unit tests: no `<a` and no `http` in either part of a single or bundled email; the redirect sends a seed address to its tagged inbox, leaves a real address as is, does nothing when blank; startup refuses a template without one `{tag}` and any value in production. → AC-24, AC-24a
2. After `apply.sh staging --domains`: `vrms-backend-staging` has `NOTIFY_MAIL_REDIRECT` set beside the five `NOTIFY_SMTP_*` names; the migrate and seed jobs still have none of them. Check with `az containerapp show` (names only). → AC-24, AC-24a
3. On staging, set Wait before emailing to 0, assign Juan dela Cruz (`mech.juan@welinc.com`) to a ticket he isn't on. One email arrives at `to:welinc.demo+mech.juan` from `WeLinc VRMS <alerts@welinc.app>`, with no link or button, naming `staging-vrms.welinc.app` and the ticket number; Deliveries shows it Sent with 250. Put the delay back to 10. → AC-22, AC-24, AC-24a
4. Right after, sign in to the portal as `vrms.admin@welinc.com`: the code arrives at `to:welinc.demo+vrms.admin` from `noreply@welinc.app`. → shared account check
5. A teammate's real address (added through Add a user with VRMS Mechanic) assigned to a ticket gets the email in their own inbox, not the team inbox. → AC-24a
