# 0031. In app notifications: the bell, live updates and email

**Date**: 2026-11-28
**Status**: Accepted
**Amended**: 2026-12-12: AC-32, the `person.account_deleted` event.
**Amended**: 2026-11-30 (`/architect`, in place): VRMS email stays on welinc-auth's Brevo account, which the lead manages for both (BMS and VMMS each get their own, so the suite has 3 accounts), carries no links because Brevo's click tracking can't be turned off on our plan (AC-24), and on staging a seed `@welinc.com` recipient is redirected to the team inbox with the same tag rule as welinc-auth (AC-24a). New tasks 24 to 27.

## Summary

VRMS gets its own notification system. Every change that needs someone's attention (a new assignment, a ticket sent back, a ticket waiting for verification, a deadline, a referral or expedite from another system) becomes an item in a bell at the top of every page. New items arrive live, without a reload. A few urgent kinds also go out by email, through the Brevo account welinc-auth also uses (one account for the two services the lead manages; BMS and VMMS keep their own), from `alerts@welinc.app` (amended 2026-11-30). Each person picks which kinds reach their bell and their email. This spec covers scope features 28 (notifications) and the bell half of 29 (the unread badge).

## Requirements

**User stories**:
- As a Mechanic, I want to be told the moment I'm assigned, sent back, or running late on a ticket, so I don't find out at the morning lineup.
- As a Chief Mechanic, I want to know when a ticket waits for my verification and when someone's ticket is overdue, so work doesn't stall.
- As an Admin, I want to hear when VMMS refers a truck or BMS asks to expedite, so I answer while it still matters.
- As anyone in VRMS, I want to choose which notifications reach my bell and my email, so the ones I keep are the ones I read.
- As an Admin, I want to set which emails a new person starts with, so the defaults fit how our garage works.

**Acceptance criteria**:

*Events and recipients*
- **AC-1**: The events in *Event catalog* below create notifications for exactly the recipients listed there, in the same database transaction as the change that caused them. A change that rolls back creates no notification.
- **AC-2**: The person who caused a change never gets a notification about it. Changes made by a job, VMMS or BMS have no person, so nobody is skipped for them.
- **AC-3**: Recipients found by permission (`ticket.verify`, `integration.respond`) are every VRMS person whose roles (temporary roles included) hold that permission in the permission matrix, and who is active and not deleted. Mechanics on a ticket are its `TicketAssignment` rows whose `Mechanic` is active. Nobody else receives anything.
- **AC-4**: Every 5 minutes a job creates `ticket.due_soon` and `ticket.overdue` notifications for open tickets, using spec 0030's Due soon window and open statuses (the same rule as the Due soon and Overdue chips). Each ticket alerts at most once per due date for each kind, recorded on the ticket (`dueSoonAlertedFor`, `overdueAlertedFor`) and claimed with one atomic update, so a changed due date may alert again, a cleared due date stops alerts, retention never causes a repeat, and running the job twice or on two replicas never doubles an alert. Tickets already Due soon or overdue when this ships are stamped as alerted by the migration, so the first run alerts only tickets that cross a line afterwards.
- **AC-31**: One action sends each person at most one notification. When one action changes both priority and due date (an accepted expedite), the person gets one `ticket.priority_changed` item whose message also names the new due date.

*Bell and inbox*
- **AC-5**: The VRMS top bar shows a 40px round bell button left of the system switcher (spec 0027 AC-9b), on every page and at every width. Its badge shows the number of tickets with unread items (an item with no ticket counts as its own), `99+` above 99, and nothing at 0. The button's accessible name says the count ("Notifications, 3 unread").
- **AC-6**: The browser tab title starts with the same count, as `(3) ` before the page title, and loses the prefix at 0.
- **AC-7**: Opening the bell shows a panel with Unread (the default) and All. Items are grouped by ticket: each group shows the ticket number and plate, the newest item's title, message, actor and time, and "N updates" when it holds more than one. A group opens to show its items, newest first, with Show more inside the group. On Unread, a group shows and counts only its unread items, and a group the person just opened stays visible until the panel closes. The panel loads 20 groups at a time with a Show more button, and has loading, empty ("You're all caught up") and error states, with Retry on error that keeps any items already shown.
- **AC-8**: Clicking a group or an item opens its target and marks every unread item of that group read: a ticket opens `/repairs/:id`, a referral opens `/repairs?view=referrals&referral=:id`, an expedite opens its ticket. A target the person may no longer see shows that page's normal 403 or 404 state; the notification grants no access.
- **AC-9**: "Mark all read" marks every unread item read. Each item has "Mark as unread", which sets it unread again. All read and unread changes are idempotent (doing one twice changes nothing more) and reach the badge, the panel and every other open VRMS tab of that person within 2 seconds.
- **AC-10**: The panel is a popover from 640px wide and a full height sheet below that. It is fully usable by keyboard, closes on Escape, returns focus to the bell, and announces new items through a polite live region.

*Live updates*
- **AC-11**: A notification created while the recipient has VRMS open appears in the bell within 2 seconds, without a reload, through a server sent events stream (one long HTTP response the server keeps writing to). This holds when the change happens on one backend replica and the stream is held by the other.
- **AC-12**: One browser holds one stream for all its VRMS tabs, and shares what it receives with the other tabs. If the stream tab closes, the browser hands its lock to a waiting tab, which opens the stream within 5 seconds.
- **AC-13**: The stream sends a heartbeat every 25 seconds and the server ends it after a random 150 to 180 seconds or when the access token expires, whichever comes first. The browser reconnects at once with its current token and refetches the counts and the first page, so nothing created during the gap is missed. Items found by that refetch show in the bell but raise no toast or pop up.
- **AC-14**: When the stream fails 3 times in a row, the bell falls back to fetching the counts every 30 seconds while the tab is visible, and tries the stream again every 60 seconds. A planned end (AC-13) and a 429 `STREAM_LIMIT` don't count as failures; after a 429 the browser waits 10 seconds before trying again. Nothing on screen changes for the person.
- **AC-15**: A new item shows a toast (Sonner) in visible tabs with its title and an Open button, at most 3 at once, except when the person is already on that item's ticket page. Toasts respect reduced motion.
- **AC-16**: When the matrix version changes, every open VRMS tab refetches its permissions at once. When one person's VRMS roles change through the directory sync, that person's tabs do the same. Both arrive as a silent `permissions` message on the stream, with no bell item. This replaces the 60 second wait from spec 0011.
- **AC-17**: Desktop pop ups are an opt in switch behind the bell's gear, kept per browser. Turning it on asks the browser's permission. Once allowed, a new item shows a system notification only when no VRMS tab of that browser is visible, once per item even with several tabs, and clicking it focuses VRMS on the item's target. If the browser blocks permission, the switch explains how to allow it in the browser's settings.

*Preferences and defaults*
- **AC-18**: The bell's gear opens a settings view in the panel listing, with a Bell switch and an Email switch, only the notification types the person can receive today: a type whose recipients are a ticket's mechanics shows when their roles grant `ticket.assignable`, and a type sent to permission holders shows when their roles grant that key (`ticket.overdue` shows with either). A group with no type left is hidden, and someone who can receive nothing sees "Nothing in VRMS notifies you yet." `ticket.assigned` and `ticket.sent_back` show the Bell switch on and locked ("Always on for your own work"). `ticket.overdue`'s Bell switch can be turned off, but only for alerts received as a verifier: with both keys the switch says "Your own tickets always reach the bell", with `ticket.assignable` alone it is locked like your own work, and with `ticket.verify` alone it is free. Every Email switch can be turned off. A stored choice for a type the person no longer sees is kept and applies again if the type comes back; the Settings defaults (AC-20) still list all 12 types.
- **AC-19**: A switch a person touches is stored as they set it, even when it matches today's default; untouched types follow the defaults, and "Reset to defaults" clears every stored choice. A type with Bell off and Email on still sends the email but never appears in the bell, its count or the stream. A type with both off writes nothing. Changes apply to notifications created afterwards; existing items stay.
- **AC-20**: Settings has a Notifications section (for `settings.manage` holders, spec 0012) with one "Email by default" switch per type, the email delay in minutes (0 to 60, default 10), and the read and unread retention in days (default 90 and 180). Only `ticket.assigned` and `ticket.overdue` start with email on. Changing a default reaches everyone who hasn't set that type themselves.
- **AC-21**: Everyone signed in to VRMS reads and changes only their own notifications and preferences. Every route takes the person from the access token and never from the request. Another person's notification id answers 404.

*Email*
- **AC-22**: A notification with email on queues an `EMAIL` delivery in the spec 0029 outbox, in the same transaction, to send after the email delay, with no ticket on the delivery row (so one failed email never holds back another). When it is due, the worker sends only the items still unread, to the person's current address, if they are still active and still have email on for that type. With nothing left to send it dismisses the delivery with the reason "Read in VRMS or turned off". Email is at least once: a crash after the mail server accepted a message may send it again.
- **AC-23**: When the worker sends a person's email, it also takes every other due email delivery for that person and sends them as one email. One item reads as a normal email; several become a list ("4 updates in VRMS"), up to 20 items and then "and N more", each with its ticket number (amended 2026-11-30: no links, AC-24). This applies to every type, so a burst of assignments or overdue tickets is one email.
- **AC-24** (amended 2026-11-30): Each email has a plain subject starting `[VRMS]`, the item's text, a line naming where to find it in plain words ("Open VRMS at staging-vrms.welinc.app and find REP-20261116-XKIU", the host taken from `WEB_APP_URL`), and a footer in plain words ("To choose which emails you get, open the bell in VRMS and click the gear"). Like welinc-auth's emails (suite spec 0009 AC-34), no email holds a link the builder adds: no `<a` tag in the HTML part and no `http://` or `https://` in either part, because Brevo rewrites every link through its click tracking domain, which some Philippine networks can't reach, and our plan can't turn that off. It goes out through Nodemailer over SMTP with VRMS's own settings (`NOTIFY_SMTP_*`), from `NOTIFY_SMTP_FROM`, never welinc-auth's `noreply` address. On staging those settings point at the Brevo account VRMS shares with welinc-auth, with VRMS's own sender address.
- **AC-24a** (added 2026-11-30): When `NOTIFY_MAIL_REDIRECT` is set (staging only), an email whose recipient is on a seed domain (the same list as welinc-auth's `DEV_EMAIL_DOMAINS`: `welinc.com`, `localhost`, `test.com`, `example.com`) is sent to that template instead, with `{tag}` filled by welinc-auth's rule (the local part, lowercased, anything outside a to z, 0 to 9, `.`, `_` and `-` turned into `-`, cut to 40 characters). `mech.juan@welinc.com` with `welinc.demo+{tag}@gmail.com` goes to `welinc.demo+mech.juan@gmail.com`, the same inbox as his sign in codes. Any other address is sent as is. Blank leaves every address as is. Startup checks the template with a copy of welinc-auth's `isSeedMailTemplate` (exactly one `{tag}`, before the `@`, a valid address once filled), and refuses any value when `SENTRY_ENVIRONMENT` is `production`; the real production guard is Bicep never setting it there. The Deliveries payload still holds ids only, and neither address is ever written to logs, Sentry or `lastError` (it keeps only the SMTP code, as today); one log line `notification email redirected` with no address marks a redirect for debugging.
- **AC-25**: Email failures follow spec 0029's retry timing in a separate email branch of the worker: an SMTP 4xx answer, a connection error or a 5 second timeout retries until `integration.retryWindowHours`; an SMTP 5xx answer fails at once; the SMTP code goes in `lastStatusCode`. They show on the Deliveries tab with target Email, the SMTP code and the error. The payload shows notification ids only, never addresses or text.
- **AC-26**: When `NOTIFY_SMTP_HOST` is blank, nothing is queued for email, the Email switches show "Email isn't set up on this server" and are disabled, and everything else works.

*Shape, retention and seed*
- **AC-27**: `GET /vrms/notifications/inbox` (flat view) answers in the shape VMMS's inbox uses (vmms/0030, mobile PR #8): `{ items, nextCursor, counts: { total, unread } }`, with each item holding `id`, `source: "vrms"`, `category`, `title`, `message`, `severity`, `isRead`, `createdAt` and `actionTarget: { type, id } | null`, plus the additive `type`, `readAt`, `actorName` and `repairTicketId`. The shared mobile app can read it by switching `/vmms` to `/vrms`.
- **AC-28**: A nightly job deletes read items older than the read retention and unread items older than the unread retention, and items kept only for email (Bell off) after 7 days.
- **AC-29**: `npm run seed` creates realistic notifications for 10 of the 12 types (`ticket.assigned`, `ticket.unassigned`, `ticket.sent_back`, `ticket.verify_requested`, `ticket.verified`, `ticket.cancelled`, `ticket.priority_changed`, `ticket.due_changed`, `ticket.due_soon` and `ticket.overdue`), for the seed people who would really receive them, matching the seeded tickets and their audit history. Each of the 10 has at least one read and one unread item. It writes the rows directly, queues no email, and stamps the alert markers of seeded Due soon and overdue tickets, so the job's first run doesn't email seed people. The two integration types come with feature 72's linked suite seed (amended 2026-11-29, see Follow-up).
- **AC-30**: Every new route is in VRMS's OpenAPI (spec 0026) with its errors, and answers `Cache-Control: no-store`.

- **AC-32** (added 2026-12-12): When a person deletes their own account, VRMS releases their tickets (spec 0014's leaver release) and in the same transaction sends one `person.account_deleted` notification per garage concerned to the Chief and Admin there: "`<name>` deleted their account, `N` tickets unassigned" (no count when none were released). The Chief's "needs you" count includes any released ticket left with no mechanic, In progress ones too.

## Decision

**Chosen option**: Option 3: one VRMS notification service, with an outbox written in the same transaction, a server sent events stream fanned out by Postgres LISTEN/NOTIFY, and email through the existing delivery worker.

Each event writes its notification rows (and any email delivery) inside the transaction that made the change, Postgres announces the commit to every backend replica, and each replica pushes the new items to the streams it holds.

## Rationale

Reasoning, options, the industry comparison and references: see [rationale.md](rationale.md).

**Implementation skills**: `nestjs-best-practices` (`.claude/skills/nestjs-best-practices/`) · `prisma-client-api` (`.claude/skills/prisma-client-api/`) · `prisma-cli` (`.claude/skills/prisma-cli/`) · `ask-sonner` (`.claude/skills/ask-sonner/`) · `vercel-composition-patterns` (`.claude/skills/vercel-composition-patterns/`) · `shadcn` (`.claude/skills/shadcn/`)

## Feature design

### Event catalog

"Assigned mechanics" means the ticket's mechanics at the moment of the change (for `ticket.unassigned`, the one removed). Bell locked means the Bell switch can't be turned off for that recipient. Email default is the starting `notifications.email.<type>` setting. The actor is the person whose action caused the change, including a due date recomputed from their issue edit; jobs, VMMS and BMS have none. One action sends each person one item at most (AC-31).

| Type | When | Recipients | Category | Severity | Bell locked | Email default | Target |
|---|---|---|---|---|---|---|---|
| `ticket.assigned` | A mechanic is added to a ticket: create with mechanics, assign, admin edit (spec 0019), Chief reassign (spec 0022) | That mechanic | `REPAIR` | `INFO` | Yes | On | ticket |
| `ticket.unassigned` | A mechanic is removed: admin edit, Chief unassign or reassign | That mechanic | `REPAIR` | `INFO` | No | Off | ticket |
| `ticket.sent_back` | Return to mechanic (M6, `FOR_VERIFICATION` to `IN_PROGRESS`) | Assigned mechanics | `REPAIR` | `WARNING` | Yes | Off | ticket |
| `ticket.verify_requested` | Any move into `FOR_VERIFICATION` | `ticket.verify` holders | `VERIFICATION` | `INFO` | No | Off | ticket |
| `ticket.verified` | Any move into `CLOSED` | Assigned mechanics | `REPAIR` | `INFO` | No | Off | ticket |
| `ticket.cancelled` | Move to `CANCELLED` | Assigned mechanics | `REPAIR` | `WARNING` | No | Off | ticket |
| `ticket.priority_changed` | Priority changes on an open ticket (admin edit, expedite accepted) | Assigned mechanics | `REPAIR` | `WARNING` if raised, else `INFO` | No | Off | ticket |
| `ticket.due_changed` | `dueAt` changes on an open ticket after create (person, recompute from an issue edit, expedite, BMS) | Assigned mechanics | `DEADLINE` | `WARNING` if earlier, else `INFO` | No | Off | ticket |
| `ticket.due_soon` | Job: now is inside spec 0030's Due soon window | Assigned mechanics | `DEADLINE` | `WARNING` | No | Off | ticket |
| `ticket.overdue` | Job: now is past `dueAt` | Assigned mechanics, `ticket.verify` holders | `DEADLINE` | `CRITICAL` | For assigned mechanics | On | ticket |
| `referral.received` | VMMS referral stored `WAITING` (not a duplicate) | `integration.respond` holders | `INTEGRATION` | `INFO` | No | Off | referral |
| `person.account_deleted` | A person deleted their own account (the directory feed says `deleted`, suite spec 0012 AC-28) | `ticket.assign` holders of the garages concerned (the tickets' garages and the person's home garage) | `REPAIR` | `WARNING` when tickets were released, else `INFO` | No | Off | ticket |
| `expedite.received` | BMS expedite request stored `WAITING` | `integration.respond` holders | `INTEGRATION` | `WARNING` | No | Off | ticket |

### Wording

Written once per type in the catalog file, filled from the `data` snapshot, frozen when the item is created. `{actor}` is the actor's name, or "VRMS" for the job; `{issue}` is the ticket's first issue's category name; dates and times show in Asia/Manila as `Nov 28, 3:00 PM`.

| Type | Title | Message | `data` keys |
|---|---|---|---|
| `ticket.assigned` | Assigned to {repairNumber} | {actor} assigned you to {plate} ({issue}). | repairNumber, plate, issue |
| `ticket.unassigned` | Removed from {repairNumber} | {actor} removed you from {plate}. | repairNumber, plate |
| `ticket.sent_back` | {repairNumber} sent back | {actor} sent it back: "{remarks}" (first 120 characters). | repairNumber, plate, remarks |
| `ticket.verify_requested` | {repairNumber} waits for verification | {plate} ({issue}) is ready for you to verify. | repairNumber, plate, issue |
| `ticket.verified` | {repairNumber} closed | {actor} verified and closed {plate}. | repairNumber, plate |
| `ticket.cancelled` | {repairNumber} cancelled | {actor} cancelled {plate}: "{reason}" (first 120 characters). | repairNumber, plate, reason |
| `ticket.priority_changed` | {repairNumber} is now {priority} | {actor} changed the priority from {oldPriority} to {priority}, plus " Due {dueAt}." when the date changed in the same action. | repairNumber, plate, priority, oldPriority, dueAt? |
| `ticket.due_changed` | {repairNumber} due date changed | Now due {dueAt} (was {oldDueAt}). | repairNumber, plate, dueAt, oldDueAt |
| `ticket.due_soon` | {repairNumber} due soon | {plate} is due {dueAt}. | repairNumber, plate, dueAt |
| `ticket.overdue` | {repairNumber} is overdue | {plate} was due {dueAt}. | repairNumber, plate, dueAt |
| `referral.received` | New referral from VMMS | {plate}, {findingsCount} findings from {woNumber}. | plate, woNumber, findingsCount |
| `expedite.received` | Expedite request for {repairNumber} | BMS asks to hurry {plate} for {joNumber}: "{reason}" (first 120 characters). | repairNumber, plate, joNumber, reason |

Email: the subject is `[VRMS] ` plus the title for one item, or `[VRMS] {n} updates` for a bundle. The body repeats each item's title and message with the line naming where to find it, then the settings footer, all as plain text (amended 2026-11-30, AC-24). Transfers (feature 30), holds (feature 31) and stuck alerts (feature 43) add their own rows to this table when they are built.

### Data model sketch

**`Notification`** (new, `notifications`)
| Field | Type | Rule |
|---|---|---|
| `id` | uuid | primary key |
| `recipientUserId` | uuid | required; welinc-auth user id, no foreign key (like every person id in VRMS) |
| `type` | varchar 50 | required; a catalog type |
| `category` | varchar 30 | required; `REPAIR`, `VERIFICATION`, `DEADLINE`, `INTEGRATION` |
| `severity` | varchar 10 | required; `INFO`, `WARNING`, `CRITICAL` |
| `title` | varchar 120 | required |
| `message` | varchar 300 | required |
| `data` | jsonb | required; snapshot for the UI (`repairNumber`, `plate`, `priority`, `dueAt`, …) |
| `actorUserId` | uuid | optional; null for jobs and other systems |
| `actorName` | varchar 100 | optional; "VMMS" or "BMS" for integration events |
| `targetType` | varchar 30 | optional; `REPAIR_TICKET`, `REFERRAL` |
| `targetId` | uuid | optional; set with `targetType` |
| `repairTicketId` | uuid | optional; foreign key to `RepairTicket`, cascade on delete; the group key |
| `inApp` | boolean | required; false when the person has Bell off (the row exists only for email) |
| `readAt` | timestamptz | optional; null means unread |
| `createdAt` | timestamptz | required; default now |

Indexes: (`recipientUserId`, `createdAt` desc, `id` desc) for the list · (`recipientUserId`) where `readAt` is null and `inApp` for the counts · (`createdAt`) for retention · (`repairTicketId`, `recipientUserId`).

**`RepairTicket`** (existing): two new optional timestamptz columns, `dueSoonAlertedFor` and `overdueAlertedFor`, each holding the `dueAt` value the alert was sent for. The job claims a ticket with `UPDATE … SET overdueAlertedFor = dueAt WHERE id = … AND overdueAlertedFor IS DISTINCT FROM dueAt RETURNING id`; only a claimed ticket creates notifications. The migration sets both columns to `dueAt` on open tickets already inside the Due soon window or past due.

**`NotificationPreference`** (new, `notification_preferences`)
| Field | Type | Rule |
|---|---|---|
| `authUserId` | uuid | part of the primary key |
| `type` | varchar 50 | part of the primary key |
| `inApp` | boolean | optional; set when the person touches the Bell switch; null follows the default (on) |
| `email` | boolean | optional; set when the person touches the Email switch; null follows `notifications.email.<type>` |
| `updatedAt` | timestamptz | required |

A row is deleted when both fields are null (after "Reset to defaults").

**`AppSetting`** (existing, spec 0012): new catalog keys `notifications.email.<type>` (boolean, one per type, true only for `ticket_assigned` and `ticket_overdue`), `notifications.email_delay_minutes` (0 to 60, default 10), `notifications.read_retention_days` (7 to 365, default 90), `notifications.unread_retention_days` (30 to 365, default 180). Keys use `_` inside the type (`notifications.email.ticket_assigned`).

**`Delivery`** (existing, spec 0029): `DeliveryTarget` gains `EMAIL`, `DeliveryKind` gains `NOTIFICATION_EMAIL`. The payload is `{ recipientUserId, notificationIds: string[] }`. `repairTicketId` stays null on email rows, because the existing claim query blocks a ticket's whole line behind a failed row (`delivery-store.ts`). No foreign key to `Notification`, because a sent email may cover several. This replaces the single `notificationId` column shown during the design talk.

**Grouping** is not stored: the group key is `coalesce(repairTicketId, id)`.

### State transitions

A notification is `unread` (`readAt` null) or `read`. Opening a group, "Mark all read" and "Mark as unread" move it, any number of times. It is deleted by retention or by its ticket's deletion. Nothing else changes a row after creation.

### API surface

All routes are under `/vrms/notifications`, need a VRMS session token, are scoped to the token's user, and answer `Cache-Control: no-store`.

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/inbox` | GET | `view` = `flat` (default) or `grouped`; `filter` = `unread` or `all` (default `all` flat, `unread` grouped); `ticketId` (flat only, pages one group); `limit` 1 to 100 (default 30 flat, 20 grouped); `cursor` (opaque) | flat: `{ items, nextCursor, counts: { total, unread } }` (AC-27); grouped: `{ groups: [{ key, ticket: { id, repairNumber, plate } \| null, latest, items (newest 5), itemCount, unreadCount }], nextCursor, counts: { total, unread, unreadGroups } }`. Under `filter=unread`, `items` and `itemCount` count unread only. `counts` always cover every `inApp` row, whatever the filter | session | 400 `INVALID_CURSOR`, 400 invalid limit or filter |
| `/inbox/count` | GET | none | `{ unread, unreadGroups }` | session | none |
| `/inbox/:id/read` | PATCH | `id` uuid | `{ counts }` | session | 404 `NOTIFICATION_NOT_FOUND` (also for another person's id) |
| `/inbox/:id/unread` | PATCH | `id` uuid | `{ counts }` | session | 404 `NOTIFICATION_NOT_FOUND` |
| `/inbox/tickets/:ticketId/read` | PATCH | `ticketId` uuid | `{ counts }` | session | none (no items is a no op) |
| `/inbox/read-all` | PATCH | none | `{ counts }` | session | none |
| `/stream` | GET | `Authorization` bearer header | `text/event-stream` with events `notification` (a flat item), `read` (`{ ids } \| { ticketId } \| { all: true }` plus counts), `unread` (`{ id }` plus counts), `permissions` (`{}`), `ping` | session | 401 no token, 429 `STREAM_LIMIT` above 5 open streams per person per replica |
| `/preferences` | GET | none | `{ emailAvailable, types: [{ type, label, group, bell, bellLocked, email, emailDefault, customized }] }`, only the types the caller can receive (AC-18); `bellLocked` is worked out for the caller (`ticket.overdue` answers `all`, `assigned` or `none` by their keys) | session | none |
| `/preferences` | PUT | `[{ type, bell?: boolean \| null, email?: boolean \| null }]`; null clears a choice ("Reset to defaults" sends null for every type in the view); any catalog type is accepted, also one the caller can't receive today, so a permission change while the view is open never fails a save | same as GET | session | 422 `UNKNOWN_TYPE`, 422 `TYPE_LOCKED` (Bell off for `ticket.assigned` or `ticket.sent_back`) |
| `/vrms/settings` (existing, spec 0012) | PUT | the new `notifications.*` keys | as today | `settings.manage` | as today |

The flat view's cursor orders by (`createdAt` desc, `id` desc). The grouped view's cursor orders groups by (newest item time desc, group key desc) and the query groups in SQL, so Show more never splits a group. Both only read `inApp` rows.

**Stream lifecycle.** NestJS `@Sse()` with `X-Accel-Buffering: no` (the gateway's nginx then passes each event straight through; no gateway change), a `ping` every 25 seconds (under the gateway's 120s read timeout), and the observable completes after a random 150 to 180 seconds or at token expiry (Azure Container Apps ingress times requests out at 240 seconds; the random end keeps clients from reconnecting together). The browser reads it with `fetch` and a `ReadableStream` parsed by `eventsource-parser`, because the token lives in memory and a plain `EventSource` can't send headers.

**Fan out.** Inside each transaction that creates notifications, the service calls `pg_notify('vrms_notifications', payload)` with `{ k: "new", u: { [userId]: [ids] } }` in chunks under 7,000 bytes; read changes send `{ k: "read" | "unread", u, … }`; permission changes send `{ k: "perm", u: "*" | [userId] }`. Postgres delivers these only after commit. Each replica holds one dedicated `pg` client on `DATABASE_URL` (a direct connection: no connection pooler sits in front of Postgres locally or on Azure, and `LISTEN` would not survive a transaction mode pooler) that runs `LISTEN vrms_notifications` (not through Prisma), reconnects with backoff, and on reconnect tells its open streams to send a fresh `read` with counts so clients refetch. A replica reads new items by id, scoped to the recipient, before pushing them.

**One stream per browser.** The tab that wins the Web Locks lock `vrms-notifications` opens the stream and posts every event on a `BroadcastChannel`. Other tabs listen. Each tab posts its visibility on change, so the stream tab knows whether any tab is visible (for AC-15 and AC-17). Where Web Locks is missing, each tab opens its own stream.

### Value sourcing

| Action | Value produced / displayed | Source |
|---|---|---|
| Create (events) | recipients | catalog row: `TicketAssignment` plus `Mechanic.isActive`; or permission holders from the matrix (`PermissionsService` roles holding the permission) against `VrmsPerson.roles` and `temporaryRoles`, where `isActive` and not `deleted` |
| Create | skip the actor | the action's actor user id (session user); none for jobs, VMMS, BMS |
| Create | title, message, `data` | the *Wording* table, filled from the ticket row (`repairNumber`, vehicle plate, first issue's category name), the actor's name (session, "VMMS", "BMS", or "VRMS" for the job), and the change (old and new priority, old and new `dueAt`, remarks or reason); referral and expedite values from their stored rows |
| Create | actor of a recomputed due date | the person whose issue edit triggered the recompute |
| Create | one item per person per action | the service collects every event of one action before writing, and merges priority plus due date into one `ticket.priority_changed` |
| Settings view | which types it lists, and `ticket.overdue`'s lock | the catalog's recipients rule against `PermissionsService.keysFor(user.roles)`: `changed` and `assigned` need `ticket.assignable` (the roster key, the only people a ticket can name), `permission` needs its key |
| Create | `inApp`, email or nothing | `NotificationPreference` for (recipient, type), else defaults: bell on, email `notifications.email.<type>`; lock rule from the catalog; email off when `NOTIFY_SMTP_HOST` is blank |
| Timed job | which tickets are Due soon or overdue | spec 0030: `dueSoonAt()` in `due-dates.ts` and the open statuses the Due soon and Overdue chips use; `RepairTicket.dueAt` |
| Timed job | alert once per due date | `RepairTicket.dueSoonAlertedFor` and `overdueAlertedFor` claimed by an atomic update (data model) |
| Email delivery | due time | `now()` plus `notifications.email_delay_minutes` into `Delivery.nextAttemptAt` |
| Email send | which deliveries go in one email | the claimed row plus every other `PENDING` email row due now with the same `payload.recipientUserId`, claimed in the same lease |
| Email send | address | `VrmsPerson.email` at send time; on a seed domain with `NOTIFY_MAIL_REDIRECT` set, the template filled with that address's tag (AC-24a) |
| Email send | which items | payload ids, minus rows with `readAt` set, minus types now switched off, minus inactive or deleted people; at most 20 listed, then "and N more" |
| Email send | retry or fail | SMTP reply code (4xx retry, 5xx fail), connection error or 5 second timeout (retry), into `lastStatusCode` and `lastError`; Brevo's answer once VRMS's account reaches its 300 a day limit follows the same rule, with no special case |
| Email | where to find it (amended 2026-11-30) | `new URL(WEB_APP_URL).host` as plain text, plus the target named by its `targetType`: `REPAIR_TICKET` (expedites included) by `data.repairNumber` ("find REP-…"); `REFERRAL` as "Repair tickets, then Referrals"; `OTHER`, a null target or a missing `repairNumber` gives only "Open VRMS at {host}". The sender's item query selects `data` for this. No URL (AC-24) |
| Email | sender | `NOTIFY_SMTP_FROM` |
| Email | redirected recipient (amended 2026-11-30) | `NOTIFY_MAIL_REDIRECT` with `{tag}` replaced once, from copies of welinc-auth's `isDevAddress` (domain trimmed, lowercased, exact match on the list, so `sub.welinc.com` is not redirected) and `seedMailRecipient` (local part before the last `@`, lowercased, outside `a-z0-9._-` to `-`, so `Mech.Juan+X@WELINC.com` gives `mech.juan-x`, cut to 40) |
| Email | date text | `dueAt` formatted in Asia/Manila |
| Badge, tab title | count | `unreadGroups` from `/inbox/count`, the stream's counts, or the 30 second poll |
| Panel group | ticket number, plate | `data.repairNumber`, `data.plate` snapshot |
| Click | target route | `targetType` and `targetId` mapped by an allow list in web-vrms; unknown types don't navigate |
| Toast suppression | "already on that ticket" | the current route's ticket id |
| Desktop pop up | allowed or not | `Notification.permission` plus the per browser switch in `localStorage` (`vrms.desktopNotifications`) |
| `permissions` signal | when | `PermissionsService` loading a new matrix version (all users), or `MechanicRoster` or the directory poll changing one person's roles (that person) |
| Retention | ages | `notifications.read_retention_days`, `notifications.unread_retention_days`, a fixed 7 days for `inApp` false rows |

### Key invariants

- A notification exists only if the change that caused it committed (same transaction).
- No row has `recipientUserId` equal to its `actorUserId`.
- At most one `ticket.due_soon` and one `ticket.overdue` round per ticket per `dueAt` value (the ticket's markers).
- One action creates at most one notification per recipient.
- Email delivery rows never carry a `repairTicketId`.
- `ticket.assigned` and `ticket.sent_back` rows always have `inApp` true; so do `ticket.overdue` rows whose recipient was an assigned mechanic.
- Inbox reads, counts, the stream and read changes only ever touch rows with `recipientUserId` equal to the token's user.
- A `targetType` is one of the allow listed values, never a URL.
- An email delivery's payload holds ids only.

### Security model

- Any VRMS session may use the notification routes, for their own rows only (AC-21). There is no new permission; Settings keys stay behind `settings.manage`.
- Recipient selection happens only on the server. No route accepts a recipient.
- A notification never grants access. The ticket and referral pages still check permissions on open.
- The stream needs the same bearer token as every API call, and ends at token expiry.
- Notification text holds names, plates and ticket numbers, the same as the ticket list; no costs. Titles and messages render as text, never HTML. Emails escape every inserted value.
- Notification email shares welinc-auth's Brevo account and SMTP key, from its own sender `alerts@welinc.app` (2026-11-29, kept on 2026-11-30: the lead manages both services, so one account for the two; BMS and VMMS each use their own, never this one). Accepted risk: one blocked list, so an Unsubscribe click on a notification email also blocks that address's sign in codes (the RUNBOOK unblocks it), and one 300 a day limit for codes and notifications; the delay, the read check and bundling keep notification volume low. The key is read only from VRMS's own `NOTIFY_SMTP_PASS` secret.
- On staging, seed addresses never reach `welinc.com`, a domain WeLinc doesn't own (AC-24a). Anyone with the team Gmail login reads every seed account's notifications there; that is the point, and the same as welinc-auth's codes. Real people's addresses get real mail.

### Configuration required

- `NOTIFY_SMTP_HOST`, `NOTIFY_SMTP_PORT`, `NOTIFY_SMTP_USER`: the notification sender's SMTP server and login (Mailpit locally; on staging `smtp-relay.brevo.com`, port 587, and the same login as welinc-auth's `SMTP_USER`). Blank host turns email off (AC-26).
- `NOTIFY_SMTP_PASS`: the SMTP key (secret). On staging it is VRMS's own Container Apps secret holding the same Brevo key as welinc-auth's `auth.smtpPass` in the private parameters file (1Password `WeLinc` vault, "WeLinc private (staging)"), so rotating that one key updates both. Startup validation requires `USER` and `PASS` together; both blank is allowed (Mailpit needs no login).
- `NOTIFY_MAIL_REDIRECT` (added 2026-11-30): staging only, the team inbox template with `{tag}`; Bicep passes the existing `seedMailRedirect` parameter, so welinc-auth and VRMS always share one template. Blank locally (Mailpit catches everything) and in production (AC-24a).
- `NOTIFY_SMTP_SECURE`: `true` for port 465 (TLS from the start); `false` (default) for 587, which Nodemailer upgrades with STARTTLS, and for Mailpit on 1025.
- `NOTIFY_SMTP_FROM`: `WeLinc VRMS <alerts@welinc.app>` on staging, built from `domain` in Bicep, a sender already added in the Brevo account.
- Existing `WEB_APP_URL` gives the host the emails name in plain text (AC-24).
- No new account, domain, DNS record or key (amended 2026-11-30). Separately (it blocks no task here): BMS moves `bms-booking` off this account's login and key to their own Brevo account, so the 300 a day serves only codes and VRMS.
- Local: a Mailpit service in `docker-compose.vrms.yml` (SMTP 1025, inbox UI 8025), so local runs never send real mail.

### Critical test scenarios

- Happy path: an Admin creates a ticket with Ana as mechanic; Ana's open tab shows the toast and badge 1 within 2 seconds; clicking opens the ticket and the badge goes to 0 in both her tabs; 10 minutes later no email is sent because she read it, verifies **AC-1**, **AC-5**, **AC-8**, **AC-9**, **AC-11**, **AC-12**, **AC-22**
- Cross replica: the change runs on replica A while Ana's stream is on replica B; the item still arrives, verifies **AC-11**
- Rollback: an assignment that fails validation after the notification insert leaves no row and sends nothing on the stream, verifies **AC-1**
- Actor skip: a Chief assigns themself; no notification, verifies **AC-2**
- Timed alerts: the job runs twice and on two replicas; each recipient has one overdue item per ticket and one email listing all of them; moving the due date later and past it again alerts once more; a ticket overdue before the migration never alerts, verifies **AC-4**, **AC-23**
- One action: an accepted expedite that raises priority and pulls the date in gives the mechanic one item naming both, verifies **AC-31**
- Email line: one recipient's address refused with 550 leaves the other recipients' emails about the same ticket sending, verifies **AC-22**, **AC-25**
- Preferences: Bell off and Email on for `ticket.verified` sends email but shows nothing in the bell; Bell off for `ticket.assigned` answers 422 `TYPE_LOCKED`, verifies **AC-18**, **AC-19**
- Settings view per role: with the seeded matrix, a Mechanic sees 9 types (overdue locked), the Chief 10 (overdue with the verifier note) and the Admin 4 (verification, overdue free, both integration types); a role with none of the three keys sees the empty note, verifies **AC-18**
- Stream limits: the stream ends at 180 seconds and the client reconnects with no gap; killing the stream 3 times switches to the 30 second poll, verifies **AC-13**, **AC-14**
- Email failure: Mailpit down retries; a 550 refusal fails at once and shows on the Deliveries tab with ids only, verifies **AC-25**
- Auth: another person's notification id answers 404 on read and unread; the stream without a token answers 401, verifies **AC-21**
- Compatibility: the flat inbox response type checks against mobile PR #8's `MaintenanceNotification` page type, verifies **AC-27**

## Build plan

Tracer Bullet: the first slice runs one event (`ticket.assigned`) through every layer, live, before the others are added. The schema is small and designed whole, so it is one migration in slice 1.

**Slice 1: one event, end to end**
1. Migration for `Notification`, `NotificationPreference`, the two `RepairTicket` alert markers (stamping tickets already Due soon or overdue), and the `EMAIL` and `NOTIFICATION_EMAIL` enum values; regenerate the Prisma client in the container, satisfies **AC-1**, **AC-4**, **AC-19**, **AC-22**
2. The type catalog file (all 12 types: recipients rule, category, severity, lock, wording, target) and a `NotificationsService.notify(tx, events)` that takes every event of one action, resolves recipients inside the transaction, skips the actor, merges to one item per person, applies preferences and defaults, writes rows and calls `pg_notify`, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-19**, **AC-31**
3. Hook `ticket.assigned` into ticket create and assign, satisfies **AC-1**
4. Inbox routes: flat and grouped `GET /inbox`, `/inbox/count`, read, unread, ticket read, read all, with keyset cursors and OpenAPI docs, satisfies **AC-7**, **AC-9**, **AC-21**, **AC-27**, **AC-30**
5. The `LISTEN` client and `/stream` (heartbeat, 180 second end, token expiry end, per person limit), satisfies **AC-11**, **AC-13**
6. web-vrms: the bell in `TopBar.tsx`, the badge, the grouped panel (popover and sheet, states, Show more), click to open and mark read, the stream reader, satisfies **AC-5**, **AC-7**, **AC-8**, **AC-10**, **AC-11**
7. Seed: notifications for the seed tickets' assignments, read and unread, satisfies **AC-29**

**Slice 2: every event**
8. Hook the rest of the catalog: unassign and reassign (admin edit, Chief roster actions), `apply-status-move.ts` for sent back, verify requested, verified, cancelled; priority and due date changes (ticket edits, expedite accept, `set-due-at.ts`, due recompute); referral intake and expedite intake, satisfies **AC-1**, **AC-2**, **AC-3**
9. The 5 minute timed job claiming tickets through their alert markers, satisfies **AC-4**
10. Seed: every type from VRMS's own history (10 of 12), both read states; the repair seed writes the send backs, priority and due date edits and mechanics removed it projects from (amended 2026-11-29), satisfies **AC-29**

**Slice 3: preferences and defaults**
11. `GET` and `PUT /preferences` with the lock rule; the gear's settings view in the panel; `?notifications=settings` opens it, satisfies **AC-18**, **AC-19**, **AC-21**
11a. Filter the settings view to the types the caller can receive, with `ticket.overdue`'s per person lock, empty groups hidden and the empty note (amended 2026-11-28), satisfies **AC-18**
12. The new settings catalog keys and the Notifications section on the Settings page, satisfies **AC-20**

**Slice 4: email**
13. Mailpit in `docker-compose.vrms.yml`; `NOTIFY_SMTP_*` in `.env.example` and env validation (blank host turns email off), satisfies **AC-24**, **AC-26**
14. Queue `EMAIL` deliveries in `notify()` with the delay and no ticket; the worker's separate email branch (claim the person's other due email rows, Nodemailer, read and preference checks, one item or a list of up to 20, SMTP code to retry or fail), templates, satisfies **AC-22**, **AC-23**, **AC-24**, **AC-25**
15. The Deliveries tab: target Email in its filter and payload view, satisfies **AC-25**
16. (Built 2026-11-29; its account, login, key and sender are replaced by task 26, amended 2026-11-30.) Staging: the `alerts@welinc.app` sender in welinc-auth's Brevo account; the `NOTIFY_SMTP_*` variables for the VRMS backend in `env.bicep`, with `NOTIFY_SMTP_PASS` as a VRMS Container Apps secret fed from the private file's `smtpPass` (applied with `--domains`); a RUNBOOK note that notification email shares welinc-auth's Brevo account, blocked list and 300 a day limit (amended 2026-11-29), satisfies **AC-24**. Exact shape (from the 2026-11-29 cross check):
    - `vrmsSettings` in `infra/env.bicep` gains `NOTIFY_SMTP_HOST: 'smtp-relay.brevo.com'`, `NOTIFY_SMTP_PORT: '587'`, `NOTIFY_SMTP_USER: smtpUser` (the existing parameter) and `NOTIFY_SMTP_FROM: 'WeLinc VRMS <alerts@${domain}>'` (built from `domain`, like welinc-auth's `SMTP_FROM`); `NOTIFY_SMTP_SECURE` stays unset (false, STARTTLS on 587).
    - `NOTIFY_SMTP_PASS: secrets.auth.smtpPass` goes only on the `vrms` app's `secretSettings` (its `union(...)`), not in `vrmsSecrets`, so the migrate and seed jobs don't get the key. No new field in `private.example.json`.
    - Production is set the same way, as code only (never applied, spec 0008 AC-24); prod's own `smtpPass` follows automatically.
    - `infra/RUNBOOK.md`: the sender `WeLinc VRMS <alerts@welinc.app>` in the Brevo setup list; one line in "A person stops getting emails" that notification mail shares the blocked list and the 300 a day limit; one line on rotation (change `smtpPass` once in the private file, run `apply.sh staging --domains`, and both apps take the new key on their next revision).

**Slice 5: live polish**
17. One stream per browser (Web Locks, BroadcastChannel, visibility reports, takeover), and read and unread changes reaching every tab, satisfies **AC-9**, **AC-12**
18. Fallback poll and stream retry, satisfies **AC-14**
19. Toasts with suppression and the tab title prefix, satisfies **AC-6**, **AC-15**
20. The `permissions` signal from `PermissionsService` and the roster or directory sync, and the web refetch, satisfies **AC-16**
21. Desktop pop ups behind the gear, satisfies **AC-17**

**Slice 6: housekeeping**
22. The nightly retention job, satisfies **AC-28**
23. Mark scope features 28 and 29 done through `/develop`; feature 29's `Build it` box closes with this spec, satisfies **AC-5**

**Slice 7: own account, no links, staging redirect (amended 2026-11-30)**
24. The email templates (single and bundle) drop the Open button and the settings link for the plain words of AC-24; a unit test fails the build on any `<a` or `http` in either part, the same check as welinc-auth's, satisfies **AC-23**, **AC-24**
24a. The sender's item query selects `data`; the place line per target type from Value sourcing; the host from `new URL(WEB_APP_URL).host`; tests for each target type, a missing number, and a `WEB_APP_URL` with a trailing slash, asserting neither part matches `/<a\b|:\/\//i`, satisfies **AC-23**, **AC-24**
25. `NOTIFY_MAIL_REDIRECT` in `env.ts` (a copy of `isSeedMailTemplate`, refused with `SENTRY_ENVIRONMENT=production`), `.env.example` and the env tests (including the value set with `SENTRY_ENVIRONMENT` unset, and a blank host with a redirect set, both accepted); the sender applies the redirect right before Nodemailer, with exact copies of `DEV_EMAIL_DOMAINS`, `isDevAddress` and `seedMailRecipient` from welinc-auth's `dev-email-domains.ts` (a comment in both files says to change them together); no address in logs, Sentry or `lastError`, one `redirected` log line; unit tests for a seed address, `Mech.Juan+X@WELINC.com`, a real address, `a@sub.welinc.com` (not redirected), an empty and a 60 character local part, and blank, satisfies **AC-24a**
26. Infra: `var vrmsNotifySettings = union({ NOTIFY_SMTP_HOST, NOTIFY_SMTP_PORT, NOTIFY_SMTP_USER: smtpUser, NOTIFY_SMTP_FROM: 'WeLinc VRMS <alerts@${domain}>' }, prod || empty(seedMailRedirect) ? {} : { NOTIFY_MAIL_REDIRECT: seedMailRedirect })`, the same shape as welinc-auth's line 267, still only in the `vrms` app's `settings`, never the migrate or seed jobs. Login, key and sender stay as task 16 built them. Applied with `apply.sh staging --domains`, satisfies **AC-24a**
27. Docs: `infra/RUNBOOK.md` (one line that BMS and VMMS use their own Brevo accounts, never this one's key; one line on the redirect), `docs/integration/seed-accounts.md` (VRMS notification email follows the same redirect on staging), (replace the line added 2026-11-30 about changing a mechanic's email with: "On staging, VRMS notification email follows the same redirect, so a seed person's notifications land beside their codes"), satisfies **AC-24a**

## Consequences

**Positive**:
- Every attention moment in VRMS reaches the right people within seconds, including events from VMMS and BMS, which strengthens the integration defense.
- One outbox and one worker carry every outgoing message (VMMS, BMS, email), so failures are visible and retryable in one place.
- The stream also fixes spec 0011's 60 second permission gap, and can later replace the 3 second polls (spec 0019).
- The shared mobile app can reuse VMMS's inbox screen for VRMS.

**Negative / tradeoffs**:
- A long lived stream is a new kind of request to operate: a dedicated database connection per replica for `LISTEN`, open connections per user, and a reconnect every 3 minutes.
- Writing notifications inside the change's transaction means a failing notification insert fails the change itself, and the recipient lookups add a few small reads while the ticket row is locked. They stay inside on purpose: the assignment rows they read change in that same transaction.
- Email is at least once: a worker crash right after sending can repeat an email.
- Notification email shares welinc-auth's Brevo account: one blocked list, so an Unsubscribe click on a notification email also stops that address's sign in codes until it is unblocked, and one 300 a day limit for both. Accepted (2026-11-30) because the lead manages both services; BMS moving to its own account keeps the limit for these two.
- At the account's 300 a day limit the bell, toasts and stream keep working; email deliveries retry and then show Failed on the Deliveries tab. Bundling and the delay keep demo day well under it.
- No links in the emails (AC-24): a person reads the ticket number and opens VRMS themselves, one more step than a button. The same trade welinc-auth made, for the same reason.
- The seed domain list and tag rule exist twice (welinc-auth and VRMS), kept in step by hand, with a comment in both.
- About 15 new settings on the Settings page (12 email defaults, the delay and two retention numbers), and one more page section to maintain.
- Grouping in SQL makes the grouped inbox query the most complex read in this feature.

**Neutral**:
- `Delivery` now carries email as well as integration messages; its retention and tab cover both.
- The type catalog becomes the place to add notifications for transfers (30), holds (31) and stuck alerts (43).
- Locally, mail lands in Mailpit (`http://localhost:8025`) instead of a real inbox.

## Follow-up

- [ ] Feature 72 (realistic demo data across the suite): seed `referral.received` and `expedite.received` once the VRMS seed links to VMMS's seeded trucks (`fleet:link`) and BMS's Job Orders. The bell seed already projects them from `referrals` and `expedite_requests` rows, so it needs no change; only the rows are owed. Until then AC-29 covers 10 of 12 types (amended 2026-11-29).

- [x] Told BMS and VMMS on 2026-11-30 that each moves to its own Brevo account. (amended 2026-11-30): `bms-booking` sends its customer email with welinc-auth's Brevo login and key, so its volume eats the sign in path's 300 a day. They get their own Brevo account (and their own key in their app settings). VMMS starts with its own account when it adds email. The suite then has 3 accounts: welinc-auth and VRMS, BMS, VMMS.
- [ ] Deliveries drawer polish (seen on staging 2026-11-30): "Last error" shows `250` on a sent email (label it "SMTP answer" or show it only on failures), the title reads "Notification email by email", and the page subtitle still says "Every message VRMS sends to VMMS and BMS".
- [ ] Feature 48 (VRMS tab in the shared mobile app): add push as a third channel (a `push` switch per type, Expo push tokens), and point the app's inbox at `/vrms/notifications/inbox`.
- [ ] Watching a ticket you're not assigned to (Fleetio and Jira style watchers): left out on purpose; the catalog's recipient rules can take a "watchers" source later.
- [ ] Spec 0019: once this ships, consider replacing the 3 second ticket poll (`useVisiblePoll`) with a `ticket` message on this stream.
- [ ] Spec 0029 and spec 0030 notes on scope row 28 are met by this spec (bell items for referrals and expedites while their dashboard cards stay; Due soon as a bell item).
- [ ] VMMS: their item type in mobile PR #8 has `source` in the read path; tell VMMS that VRMS's read path has no `source`, so the app needs a per system read URL when feature 48 lands.
- [ ] Once built, `/sync` adds Mailpit's local inbox (`http://localhost:8025`) to `agents/vrms/AGENTS.md` Commands, only if agents would otherwise get it wrong.
