# 0035. Mechanic mobile app: the VRMS tab in the shared phone app

**Date**: 2026-12-01
**Status**: Accepted
**Scope rows**: [48. Mechanic mobile app (shared with VMMS)](../../../scope/vrms/platform.md#48-mechanic-mobile-app-shared-with-vmms--in-progress--from-spec-0035) (Jira WL-802) and [49. Offline save & sync](../../../scope/vrms/platform.md#49-offline-save--sync--in-progress--from-spec-0035) (WL-804, child [0001](0001-offline-sync.md))
**Changes shared services**: suite spec [0003](../../_root/0003-sessions-refresh-logout/index.md) AC-28 (amended) and AC-44 (new), contract [0001](../../_root/0001-shared-services-contract/index.md) version 8.3

## Summary

Mechanics get VRMS on their phone, inside the WeLinc app VMMS already built, as a Repairs tab next to VMMS's own tabs. A mechanic signs in once with the suite login, sees the tickets assigned to them, starts work, ticks checklist steps, takes Before and After photos with the camera, sends the ticket for verification and looks back at closed work. Notifications from both systems land in one inbox, and VRMS can now also push to the phone (Expo's push service, sent through the same outbox that already sends email). The app ships as an Android build anyone on the team can install from a link. Offline work (feature 49) builds on this in child [0001](0001-offline-sync.md).

## Structure

- [index.md](index.md): feature 48, the tab, sign in across systems, the screens, photos, the merged inbox, push and the installable build.
- [0001-offline-sync.md](0001-offline-sync.md): feature 49, the local queue, the conflict rule (one rule for the whole app, VMMS included) and what survives closing the app.
- [0002-repairs-tab-redesign/](0002-repairs-tab-redesign/index.md): feature 76, the redesign from the picked boards: the app's new shell and navigation, the chief's sign off on the phone, six more outbox kinds. Has its own Status line (its own scope row).
- [rationale.md](rationale.md): context, the options weighed per decision, the industry check and the note for the VMMS group.

**Cross child contract.** Both children share these, so neither may change one alone:
- The VRMS cache tables and the outbox live in the app's one database file `vmms_mobile.db`, created by `ensureVrmsTables()` with `CREATE TABLE IF NOT EXISTS` and versioned by the `vrms_schema_version` row in `sync_metadata`, never by VMMS's `PRAGMA user_version` (`DATABASE_VERSION`), so the two groups never collide on a version number.
- A photo's group (Before or After) and its `takenAt` are fixed when the photo is taken, before any upload or queue, and the exact file bytes that were first sent are the bytes every retry sends (the server answers a byte identical photo as a duplicate, which counts as done).
- Every VRMS call goes through the VRMS API client (`vrms/api/client.ts`), which carries the VRMS access token. The VMMS client never calls `/vrms/` and the VRMS client never calls `/vmms/`.

## Requirements

**User stories**:
- As a Mechanic, I want my assigned tickets on my phone so I don't walk back to a laptop between jobs.
- As a Mechanic, I want to start work, tick steps, take Before and After photos and send the ticket for verification from the truck's side, so the record is made where the work happens.
- As a Mechanic who also does VMMS maintenance, I want one app, one sign in and one inbox for both systems.
- As a Mechanic, I want my phone to buzz when I'm assigned, sent back or running late, even when the app is closed.
- As a Chief Mechanic, I want the same screens for tickets assigned to me (verifying from the phone comes in a later slice).
- As the team, we want an Android build we can install from a link for the demo and the defense.

**Acceptance criteria** (the contract):

*Sign in and the tab*
- **AC-1**: The shared app signs in with email and password through `POST /auth/mobile/login` (`clientId: vmms-mobile`), including the email code step for an unverified address, as today. A person who holds only VRMS roles allowed on the app (Mechanic or Chief Mechanic) signs in too (suite spec 0003 AC-28 as amended). The app stores `user.audiences` (suite spec 0003 AC-44) with the session in SecureStore.
- **AC-2**: The tabs follow `audiences`. VMMS's Dashboard and Work orders show only when it holds `VMMS`; the Repairs tab only when it holds `VRMS`; Notifications and Profile always. Someone with both sees five tabs in the order Dashboard, Work orders, Repairs, Notifications, Profile (design.md allows five). The app opens on Dashboard when VMMS is held, else on Repairs. The header title is the active tab's system (`VMMS` on Dashboard and Work orders, `VRMS` on Repairs, `WeLinc` on Notifications and Profile), and the role line under the name is that system's role (the role from the last token signed for it).
- **AC-3**: VMMS's screens, its `SyncService` and its search start only when `audiences` holds `VMMS`, so no VMMS call is ever made with a VRMS token.
- **AC-4**: The app keeps one access token per system and one refresh token. A VRMS call uses the VRMS token; when it is missing, or a call answers 401 `TOKEN_EXPIRED`, the app refreshes with `audience=VRMS` and retries once. Refreshes for any system run one at a time through one queue, because each refresh rotates the shared refresh token. A refresh that answers 403 `NO_SYSTEM_ACCESS` or `APP_NOT_ALLOWED` for VRMS removes `VRMS` from the stored `audiences` and hides the Repairs tab without signing out; the same for VMMS hides VMMS's tabs. When no system is left, the app signs out with "Your account no longer uses this app." A 401 `SESSION_ENDED` or `invalid_grant` signs out, as today.

*My tickets*
- **AC-5**: The Repairs tab opens on **My tickets**: `GET /vrms/repairs?view=mine`, 20 at a time with more on scroll, in the server's order. Each row is the phone card of `docs/context/vrms/design.md` (plate chip and status pill; the issue in two lines; priority, due date and repair number in `text-caption`). Pull to refresh reloads it. Empty: "No tickets assigned to you right now." A segmented control at the top switches between **Active** and **History** (AC-14).
- **AC-6**: The list and each opened ticket are read from the local cache (`vrms_tickets`) and refreshed from the server when the tab opens, on pull, when the app comes to the foreground, and when a VRMS notification arrives. The list shows "Updated <relative time>" under the control. Offline, the last copy shows with an "Offline, showing your last copy" note; until child 0001 is built, every write button is disabled offline with the reason "You're offline."

*The ticket*
- **AC-7**: The ticket screen shows, top to bottom: repair number, plate chip, status, priority and due date; the issues, each with its checklist steps and, once sent, what fixed it; the photos in a Before group and an After group; then the truck, driver and garage. Costs never show (the server nulls them for mechanics). A fixed bottom bar holds the server's `moves[]` whose trigger is the status endpoint (for a mechanic: **Start work** on Assigned, **Send for verification** on In progress). A move with `blockedBy` shows disabled with that text under it. No button is decided on the phone from a role.
- **AC-8**: **Start work** asks for confirmation in a sheet, then sends `PATCH /vrms/repairs/:id/status` with `status: IN_PROGRESS` and the ticket's `updatedAt` as `lastUpdatedAt`. On success the screen shows the answered ticket.
- **AC-9**: **Send for verification** opens a sheet with one block per issue: **What fixed it** (required, 5 to 500 characters, for an issue with no linked knowledge entry; optional for a linked one), **Hours spent** (optional, steps of 0.25 from 0.25 to 200) and, for a linked issue, **Followed the known fix** (a switch). It sends `status: FOR_VERIFICATION` with `resolutions[]`. A 400 for one issue shows under that issue's field and keeps the sheet open with what was typed.
- **AC-10**: A checklist step ticks or unticks with `PATCH /vrms/repairs/:id/issues/:issueId/steps/:stepId` `{ checked }`, shown at once and rolled back with a toast if the server refuses. Steps are tickable only while the ticket is In progress.
- **AC-11**: A 409 stale answer to any move reloads the ticket and shows "This ticket changed. Check it and try again." Nothing is resent on its own (child 0001 adds the replay rule for queued moves only).

*Photos*
- **AC-12**: **Add photo** offers **Take photo** (the camera, first) and **Choose from gallery**. The group is decided when the photo is taken: Before while the ticket is Assigned (no `workStartedAt`), After once work has started, and sent as `group` (`BEFORE` or `AFTER`) with `kind: PHOTO`. `takenAt` is the EXIF `DateTimeOriginal` when the file has one (gallery), else the moment the camera returned the photo, sent as ISO UTC. Before upload the photo is resized on the phone to at most 2048 px on its long side as JPEG quality 0.8, and that resized file is the one kept for retries.
- **AC-13**: An upload shows its progress on its thumbnail. A failure keeps the photo in a **Not sent** row with Retry and Remove (kept in memory in this slice; child 0001 keeps it across restarts). An answer with `duplicate: true` counts as sent. A cap refusal (409) shows the server's message. A denied camera or photo permission explains why it is needed and offers **Open settings**; nothing else breaks.
- **AC-13a**: Tapping a thumbnail opens the photo full screen from its signed link. Photos the server lists are shown; this slice adds no delete or move on the phone.

*History*
- **AC-14**: **History** lists `GET /vrms/repairs/history` (closed and cancelled tickets the person may read), newest first, 20 at a time, with a search box (plate or repair number). A row opens the ticket screen read only (no bottom bar).

*Notifications*
- **AC-15**: The Notifications tab merges VMMS's inbox (`/vmms/notifications/inbox`, when `audiences` holds `VMMS`) and VRMS's (`GET /vrms/notifications/inbox?view=flat`, when it holds `VRMS`), newest first by `createdAt`, each source paged with its own cursor and merged as pages arrive. Each item shows a small `VMMS` or `VRMS` tag. The tab badge is the sum of both unread counts. Marking one read uses that system's own path (`PATCH /vmms/notifications/inbox/:source/:id/read` or `PATCH /vrms/notifications/inbox/:id/read`); **Mark all read** calls both. One system failing shows its own error line and keeps the other's items.
- **AC-16**: Tapping a VRMS item whose `actionTarget.type` is `REPAIR_TICKET` marks it read and opens that ticket in the Repairs tab. VMMS items keep VMMS's behavior.
- **AC-17**: Profile gains **Notifications** (only with `VRMS` in `audiences`): the VRMS types the person can receive, from `GET /vrms/notifications/preferences`, each with **Bell**, **Email** and **Push** switches, the Bell and Email locks exactly as the web shows them, and Push never locked. A change saves at once with `PUT /vrms/notifications/preferences`. Push switches are hidden when the server says `pushAvailable: false`; Email switches are disabled with the web's text when `emailAvailable` is false.

*Push*
- **AC-18**: After a sign in that holds `VRMS`, the app asks for notification permission once (Android 13 and later show the system prompt), gets an Expo push token and registers it with `PUT /vrms/notifications/push-devices`. It registers again at every app start and after every sign in (which refreshes `lastSeenAt` and moves a token that another person registered on this phone to the person now signed in). Sign out unregisters the token (`POST /vrms/notifications/push-devices/unregister`) before it clears the session; a failed unregister never blocks sign out. A denied permission shows "Push is off for this app in your phone's settings" in Profile, Notifications, with **Open settings**.
- **AC-19**: When `notify()` creates a VRMS notification for a person whose Push choice for that type resolves on (their stored `push` choice, else the type's `notifications.push.<type>` setting), it queues one `PUSH` delivery in the same transaction (rolled back with it, like email). The worker sends it at once to every enabled device of that person through Expo's push API, unless the item is already read or the person's mechanic row is inactive by then (email's rule), in which case the delivery ends as skipped. The push title and body are the item's title and message (frozen wording); its data is `{ system: "vrms", notificationId, ticketId }`; Android channel `repairs`.
- **AC-20**: Push defaults are Settings switches `notifications.push.<type>` (spec 0012 settings, edited on the web Settings page beside the email defaults). On: `ticket.assigned`, `ticket.unassigned`, `transfer.requested`, `transfer.approved`, `transfer.rejected` (spec 0034, added 2026-12-01), `ticket.sent_back`, `ticket.verify_requested`, `ticket.cancelled`, `ticket.status_overridden`, `ticket.due_soon`, `ticket.overdue`. Off: `ticket.priority_changed`, `ticket.due_changed`, `ticket.verified`, `ticket.override_verification`, `referral.received`, `expedite.received`.
- **AC-21**: Tapping a VRMS push opens the app on that ticket (after sign in when the session ended). A push that arrives while the app is open shows the app's own banner, refreshes the inbox and the open list, and dismisses older delivered VRMS pushes for the same ticket from the shade.
- **AC-22**: Expo's answer `DeviceNotRegistered`, on the send or on its receipt, disables that device (`disabledAt`, `disabledReason`) and it gets no more pushes until the app registers it again. Other errors retry under the outbox's retry rule. A receipts job every 15 minutes checks the receipts of pushes sent between 15 minutes and 24 hours ago.
- **AC-23**: With `EXPO_ACCESS_TOKEN` blank the server sends no push: `notify()` queues no `PUSH` delivery, preferences answer `pushAvailable: false`, and registering a device still works (so turning push on later reaches phones already registered).
- **AC-23a**: The web bell's settings panel shows a Push column once the person has at least one enabled device (`hasPushDevice`), with the same switches as the phone. The Settings page lists the Push defaults beside the Email defaults.

*Build and the shared repo*
- **AC-24**: An Android build made with EAS Build (profile `preview`: an APK, internal distribution, installable from a link or QR) signs in against staging (`https://staging-api.welinc.app`). Profile `development` (a development build) runs against the local stack over the LAN. The app id is the one VMMS picks before the first build. No key or service file is in the repo: the EAS project id in `app.json` is not secret, `google-services.json` comes from an EAS file variable, and the FCM key and the Expo access token live in EAS and the WeLinc vault.
- **AC-25**: VRMS code lives in `vrms/` (screens, components, hooks, its API client, its repositories and tests). Shared files change only where this spec says: `App.tsx` (tabs, header, the notification merge and push routing), `services/mobileAuthRefresh.ts` and `services/AuthService.ts` (per system tokens, `audiences`), `services/NotificationService.ts` and `services/useNotifications.ts` (the merge), the logout path (clears VRMS data too), `app.json`, `eas.json`, `package.json`. VMMS's screens don't change, and every existing VMMS test still passes.

## Decision

**Chosen option**: one shared app, VRMS as a role driven tab, online first with a local read cache, push through VRMS's own outbox and Expo's push service, Android builds through EAS.

The Repairs tab is added to the existing VMMS shell and shows for anyone whose session holds VRMS; welinc-auth's mobile login learns to start a session for a VRMS only person and tells the app which systems it may use; the backend gains a push channel modelled on its email channel.

**Implementation skills**: `nestjs-best-practices` (`.claude/skills/nestjs-best-practices/`) and `prisma-client-api` and `prisma-cli` (`.claude/skills/prisma-client-api/`, `.claude/skills/prisma-cli/`) for the backend slice. No Expo or React Native skill is installed (see Follow-up); the mobile repo's own rule applies: read the Expo 56 docs at `https://docs.expo.dev/versions/v56.0.0/` before writing code.

## Rationale

Reasoning, options and the industry check: see [rationale.md](rationale.md).

## Feature design

**Data model sketch** (welinc-backend-vrms, one migration `20261203020000_mobile_push`):

| Table | Field | Type | Rules |
|---|---|---|---|
| `push_devices` (new, `PushDevice`) | `id` | uuid | primary key |
| | `auth_user_id` | uuid, required | welinc-auth user id, no foreign key (like `notifications.recipient_user_id`); index |
| | `expo_token` | varchar(255), required | unique; the last person to register it owns it |
| | `platform` | varchar(10), required | `android` or `ios` |
| | `app_version` | varchar(30), nullable | from the app (`expo-application`) |
| | `device_name` | varchar(100), nullable | from the app (`expo-device`), for a later "your phones" list |
| | `created_at`, `last_seen_at` | timestamptz, required | `last_seen_at` set on every register |
| | `disabled_at` | timestamptz, nullable | set by `DeviceNotRegistered`; cleared by a new register |
| | `disabled_reason` | varchar(50), nullable | Expo's error code |
| `push_sends` (new, `PushSend`) | `id` | uuid | primary key |
| | `delivery_id` | uuid, required | foreign key to `deliveries`, cascade delete |
| | `push_device_id` | uuid, required | foreign key to `push_devices`, cascade delete |
| | `expo_ticket_id` | varchar(100), nullable | null when Expo refused the message at send |
| | `status` | varchar(20), required | `SENT`, `REFUSED`, `DELIVERED`, `FAILED` |
| | `error` | varchar(100), nullable | Expo's error code |
| | `created_at`, `checked_at` | timestamptz | index `(status, created_at)` for the receipts job |
| `notification_preferences` (changed) | `push` | boolean, nullable | null follows `notifications.push.<type>` |
| enums (changed) | `DeliveryTarget` adds `PUSH`; `DeliveryKind` adds `NOTIFICATION_PUSH` | | payload `{ notificationId, recipientUserId }`, ids only |

Retention: the notification retention job also deletes `push_sends` older than 7 days and `push_devices` disabled for more than 30 days. Settings catalog: 17 booleans `notifications.push.<type>`, one per notification type (AC-20).

**Data model sketch** (the app, `vmms_mobile.db`, created by `ensureVrmsTables()`; child 0001 adds the outbox):

| Table | Fields | Rules |
|---|---|---|
| `vrms_tickets` | `id` TEXT primary key, `owner_user_id` TEXT, `json` TEXT (the server's `TicketView` or detail), `has_detail` INTEGER, `in_mine` INTEGER, `in_history` INTEGER, `sort_key` INTEGER, `updated_at` TEXT (server `updatedAt`), `fetched_at` TEXT | a list refresh replaces the list flags in one transaction; a detail fetch replaces `json`; rows of another `owner_user_id` are deleted at sign in |
| `sync_metadata` (VMMS's) | row `vrms_schema_version`, rows `vrms_mine_fetched_at`, `vrms_history_fetched_at` | VRMS rows only, never VMMS's keys |

`clearVrmsData()` deletes VRMS rows and is called by sign out beside VMMS's `clearDatabase()`.

**State transitions** (no new ones): the phone uses spec 0014's moves only through the status endpoint. A mechanic sees M3 (Assigned to In progress, **Start work**) and M4 (In progress to For verification, **Send for verification**); the photo rules of spec 0018 come back as `blockedBy`.

**API surface** (new or changed; everything else the app calls already exists and is unchanged):

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| welinc-auth `/auth/mobile/login`, `/auth/mobile/login/verify-email` | POST | unchanged | adds `user.audiences: SystemType[]`; `aud` is the first system that qualifies (suite 0003 AC-28) | public | 403 `NO_SYSTEM_ACCESS` (no audience qualifies), 403 `APP_NOT_ALLOWED` |
| welinc-auth `/auth/token` (refresh, `client_id=vmms-mobile`) | POST | unchanged, `audience?` | adds `user.audiences` (AC-44) | public native | unchanged |
| `/vrms/notifications/push-devices` | PUT | `expoToken`: string (req, `ExponentPushToken[…]` or `ExpoPushToken[…]`, at most 255), `platform`: `android` \| `ios` (req), `appVersion`: string (opt, 30), `deviceName`: string (opt, 100) | 200 `{ id, pushAvailable }` | `@Authenticated()`, 10 a minute per user | 400 `VALIDATION_FAILED`, 429 |
| `/vrms/notifications/push-devices/unregister` | POST | `expoToken` (req) | 204 | `@Authenticated()`; deletes only a row whose `auth_user_id` is the caller; 204 also when there is none | 400 |
| `/vrms/notifications/preferences` | GET | | each type adds `push: { value, default }`; the reply adds `pushAvailable`, `hasPushDevice` | `@Authenticated()` | |
| `/vrms/notifications/preferences` | PUT | each change may carry `push: boolean \| null` | as GET | `@Authenticated()` | 422 `UNKNOWN_TYPE` (Push is never locked) |
| `/vrms/settings` | GET, PATCH | the 17 `notifications.push.<type>` keys | | `settings.manage` | unchanged |

Calls the app makes that already exist: `GET /vrms/repairs?view=mine&page&limit`, `GET /vrms/repairs/:id`, `PATCH /vrms/repairs/:id/status`, `PATCH /vrms/repairs/:id/issues/:issueId/steps/:stepId`, `GET` and `POST /vrms/repairs/:id/attachments`, `GET /vrms/repairs/history`, `GET /vrms/notifications/inbox?view=flat`, `GET /vrms/notifications/inbox/count`, `PATCH /vrms/notifications/inbox/:id/read`, `PATCH /vrms/notifications/inbox/read-all`. The phone opens no event stream (`/vrms/notifications/stream`); push and the refresh triggers replace it.

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Show tabs | which systems | `user.audiences` from the last mobile grant (suite 0003 AC-44), stored in SecureStore |
| Header role line | the role in the active system | `user.roles` of the last token signed for that system |
| VRMS calls | the bearer token | the VRMS access token from a refresh with `audience=VRMS` |
| My tickets rows | plate, status, issue, priority, due, number | `TicketView` from `GET /vrms/repairs?view=mine` (`vehiclePlate`, `status`, `issueDescription`, `priority`, `dueAt`, `repairNumber`) |
| Updated time | when the list was fetched | `sync_metadata.vrms_mine_fetched_at`, written by the app |
| Bottom bar buttons | label, enabled, reason | `moves[]` of the ticket detail (`label`, `blockedBy`) |
| Start work and Send | `lastUpdatedAt` | the cached ticket's `updatedAt` |
| What fixed it form | which issues, linked or not | the detail's `issues[]` and their knowledge link |
| Photo group | Before or After | the ticket's `workStartedAt` (null: Before) when the photo is taken |
| Photo `takenAt` | when it was taken | EXIF `DateTimeOriginal` (`expo-image-picker` with `exif: true`), else the capture time from the phone clock |
| Photo file | the bytes | the resized JPEG (2048 px, 0.8) written to the app's cache folder (`expo-image-manipulator`) |
| Merged inbox order | position | each item's `createdAt` from its own system |
| Badge | unread count | VMMS `counts.unread` plus VRMS `counts.unread` |
| Push choice | on or off for a type | `notification_preferences.push`, else Settings `notifications.push.<type>` |
| Push devices | where to send | `push_devices` rows of the recipient with `disabled_at` null |
| Push text | title and body | `notifications.title` and `notifications.message` |
| `pushAvailable` | push on for the server | `EXPO_ACCESS_TOKEN` not blank |
| `hasPushDevice` | Push column on the web | an enabled `push_devices` row for the caller exists |
| Expo push token | the device address | `Notifications.getExpoPushTokenAsync({ projectId })`, `projectId` from `app.json` `extra.eas.projectId` |
| API base | where the app calls | `EXPO_PUBLIC_API_BASE_URL` per build profile (`eas.json`) |

**Key invariants**:
- Only `NotificationsService.notify` queues `PUSH` deliveries, inside the action's transaction (spec 0031 AC-31 carries over: one action, one item, at most one push per device).
- A push is never sent for an item that is read when the worker picks it up, nor to a disabled device, nor to a person whose mechanic row is inactive.
- Push choices never change the Bell or Email outcome; Push is never locked.
- The phone decides buttons from `moves[]` and `can`, never from a role code.
- One refresh at a time, across all systems (the refresh token rotates).
- A VRMS cache row belongs to one `owner_user_id`; rows of anyone else are deleted at sign in, before the first screen reads them.
- The phone never stores a signed photo link beyond its screen (links expire).

**Security model**:
- Every VRMS route the phone calls already checks the caller's permissions (`ticket.view`, `ticket.work`, `ticket.files.add`); the phone adds no access of its own, and mechanics read only their own tickets (`readableTickets`).
- Tokens live in SecureStore (Android Keystore backed), never in SQLite or logs. The VRMS and VMMS access tokens are stored under separate keys.
- Push device routes act only on the caller's rows; a token moves to whoever registers it last, which is right for a shared garage phone and means sign out must unregister.
- Push messages carry the item's own text (repair number, plate) and ids only: no costs, no driver contact. Expo's push service sees that text; nothing else leaves VRMS. With "Enhanced Security for Push Notifications" on, only a holder of `EXPO_ACCESS_TOKEN` can push to the project.
- No personal data beyond what spec 0031 already stores; no regulated data.

**Configuration required**:
- welinc-backend-vrms `EXPO_ACCESS_TOKEN` (secret, optional): the Expo robot token that sends pushes; blank turns push off (AC-23). In `src/config/env.ts` and `.env.example`; on staging a Container App secret from `infra/private/staging.json` (a spec 0008 follow up).
- The app `EXPO_PUBLIC_API_BASE_URL` (exists) per EAS profile: the LAN address for `development`, `https://staging-api.welinc.app` for `preview`. Not secret.
- EAS: the project (`extra.eas.projectId` in `app.json`), the FCM V1 service account key (uploaded with `eas credentials`), and `GOOGLE_SERVICES_JSON` (an EAS file variable read by `app.config` as `android.googleServicesFile`). Prerequisite before push can be tested: the Expo account and the Firebase project (rationale, *Setup*).

**Critical test scenarios**:
- Happy path: `mech.juan` signs in, sees five tabs, opens Repairs, starts work on an Assigned ticket after taking a Before photo, ticks two steps, takes an After photo, sends for verification with what fixed it; the chief's bell and phone get the verification item. Verifies **AC-1**, **AC-2**, **AC-5**, **AC-7** to **AC-10**, **AC-12**, **AC-19**.
- VRMS only: `vrms.chief` signs in and sees Repairs, Notifications and Profile only, and no VMMS call is made. Verifies **AC-1** to **AC-3**.
- Stale: the chief reassigns a ticket while the mechanic's screen is open; Start work answers 409 and the screen reloads with the message. Verifies **AC-11**.
- Refresh race: a VMMS sync and a VRMS list load start with both tokens expired; exactly one refresh runs at a time and both calls succeed. Verifies **AC-4**.
- Lost role: an admin removes the VRMS role; the next VRMS refresh answers 403 and the Repairs tab goes away while VMMS keeps working. Verifies **AC-4**.
- Push: assign a ticket with the app closed; the phone shows the push; tapping opens the ticket. Read the item on the web first and no push is sent. A dead token is disabled by its receipt. Verifies **AC-18**, **AC-19**, **AC-21**, **AC-22**.
- Push off: blank `EXPO_ACCESS_TOKEN`; no `PUSH` rows appear and the Push switches hide. Verifies **AC-23**.
- Permission: a mechanic calling `POST /vrms/notifications/push-devices/unregister` with another person's token gets 204 and the row stays. Verifies **AC-18**.

## Build plan

Tracer Bullet (the project default): the thread first through every layer that exists today, then thicken. The backend and welinc-auth branches run beside the app's thread; nothing in the thread waits for push.

1. **The thread** (mobile `feat/vrms-mechanic-tab`, against the local stack): `vrms/api/client.ts` with the VRMS token; per system tokens and one refresh queue in `mobileAuthRefresh.ts`; the Repairs tab in `App.tsx` for a both roles person; My tickets read through `vrms_tickets`; the ticket screen with the bottom bar and **Start work**. Lint, typecheck, `npm test` (unit tests on the refresh queue and the cache rules). Satisfies **AC-4**, **AC-5**, **AC-6**, **AC-7**, **AC-8**, **AC-11**, **AC-25**.
2. **welinc-auth, the login across systems** (auth worktree `feat/mobile-login-audiences`): suite spec 0003 task 5, with contract 0001 version 8.3 in the workspace PR. Satisfies **AC-1**.
3. **Tabs by `audiences`**: store `audiences`, show and hide tabs, the header and role line, gate VMMS's sync and search, the lost role path. Satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**.
4. **The rest of the ticket**: checklist ticks, **Send for verification** with the resolutions sheet, History with search, the read only ticket. Satisfies **AC-9**, **AC-10**, **AC-14**.
5. **Photos**: `expo-image-picker` (camera and gallery with EXIF), `expo-image-manipulator` for the resize, the group and `takenAt` rules, upload with progress, Not sent with Retry and Remove, the full screen viewer, permission handling. Satisfies **AC-12**, **AC-13**, **AC-13a**.
6. **Merged inbox**: VRMS's flat inbox beside VMMS's, merged by time with two cursors, the tags, the badge sum, mark read per system, opening a ticket. Satisfies **AC-15**, **AC-16**.
7. **Backend push** (backend worktree `feat/mobile-push`): the migration `20261203020000_mobile_push`; `EXPO_ACCESS_TOKEN` in `env.ts` and `.env.example`; the 17 settings; `push` in the preference rule (`preferences.ts`) and routes; `notify()` queues `PUSH`; the worker's push branch calling Expo's push API with `fetch` (built: `expo-server-sdk` is ESM only and this server is CommonJS; chunked sends, `push_sends` rows); the receipts job (`reportJobFailure` on error, a new `JobName`); the device routes with the throttle; retention; `npm run openapi`; unit tests on the channel rule, the skip rules and the receipt handling. Tell the lead the migration name. Satisfies **AC-19**, **AC-20**, **AC-22**, **AC-23**.
8. **Web, the Push column** (welinc-web-vrms, a small branch; routed by the lead): the bell settings panel's Push column behind `hasPushDevice`, the Settings page's Push defaults. Satisfies **AC-23a**.
9. **App push and settings**: `expo-notifications`, `expo-device`, `expo-application`; permission, token, register and unregister; the Android channel `repairs`; tap and foreground handling with routing to the ticket; Profile, Notifications with the three switches. Needs the Expo project (rationale, *Setup*). Satisfies **AC-17**, **AC-18**, **AC-21**.
10. **Installable build**: `eas.json` with `development` and `preview` profiles, `app.config.ts` reading `GOOGLE_SERVICES_JSON`, the app id from VMMS, the FCM key in EAS, a preview APK on staging. Satisfies **AC-24**.
11. **Feature 49**: child [0001](0001-offline-sync.md)'s build plan.

## Consequences

**Positive**:
- Mechanics who already carry the VMMS app get VRMS with no second install and one sign in.
- The backend gains a third channel without a new subsystem: push reuses the outbox, its retries, its dashboard and spec 0031's preference rule.
- welinc-auth's change is additive and fixes a real gap (VRMS only people were locked out of the phone app).

**Negative / tradeoffs**:
- VRMS now ships inside a repo another group pushes to daily. Every shared file change (`App.tsx`, auth, notifications) can conflict with VMMS's work, and their 1,700 line `App.tsx` makes that likely; keep shared edits small and merge often.
- Push needs a development build: Expo Go can't receive it on Android, so testing push means installing our own build.
- Android only. iOS would need a paid Apple developer account; the app still runs in Expo Go on iOS without push.
- Expo's push service is a third party in the path (free, no SLA). If it is down, the bell and email still work.
- Two access tokens and a shared rotating refresh token add a real concurrency rule to the app (one refresh at a time).

**Neutral**:
- `audiences` makes the app decide its tabs from welinc-auth instead of guessing from VMMS roles; VMMS's own code paths stay as they are for VMMS users.
- New packages in the shared app: `expo-notifications`, `expo-device`, `expo-application`, `expo-image-manipulator` (and `eas-cli` as a dev tool). New in the backend: `expo-server-sdk`.

## Follow-up

- [ ] VMMS group note (rationale, *Note for the VMMS group*): Samuel sends it; the app id is needed before task 10.
- [ ] Setup by Samuel before task 9: the Expo account, `eas init`, the robot token, the Firebase project and its two files (rationale, *Setup*).
- [ ] Spec 0008 (hosting): add `EXPO_ACCESS_TOKEN` to the staging backend's secrets (`infra/private/staging.json`, the Bicep secret list) when push goes to staging.
- [ ] Slice 2 (scope row 48, after this spec ships): the chief's sign off queue on the phone (**Verify and close**, **Return to mechanic**), and the "your phones" list in Profile from `device_name`.
- [ ] No Expo or React Native Agent Skill is installed; consider one when the app work grows (none was searched in this run).
- [ ] Scope row 48's Done when says "log in with OTP"; reword it to "log in with the suite login" (decided 2026-12-01; the lead edits the scope).
- [ ] `/sync` after the build: the mobile repo's `AGENTS.md` (the `vrms/` folder, the shared file rule, the token queue) and backend-vrms's notifications line (the push channel).
