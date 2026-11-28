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
