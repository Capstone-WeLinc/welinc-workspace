# 0035. Rationale: the VRMS tab in the shared phone app

Back to [index.md](index.md).

## Context

VRMS mechanics work on the garage floor, beside the truck, but every VRMS screen today is a web page built phone first. Feature 48 (Jira WL-802) asks for the mechanic's side as a real installable app: sign in, see assigned tickets, change status, take photos and proof with the camera, get notifications and look back at history. Feature 49 (WL-804) asks for the same work to survive a dead spot in the garage.

Two things were settled before this spec. On 2026-10-29 the team chose one phone app shared with VMMS instead of a VRMS app, and on 2026-11-20 that app turned out to be `welinc-mobile-vrms_vmms`, VMMS's Expo app (Expo 56, React Native 0.85), which VRMS may edit for its repair screens by pull request. That app already signs mechanics in through welinc-auth's `vmms-mobile` client, keeps tokens in SecureStore, caches VMMS data in SQLite (`vmms_mobile.db`) and syncs a pending flag per schedule when the network returns. Its shell is one 1,700 line `App.tsx` with four tabs of its own (react-navigation is installed but not used), and its API client rewrites every path to `/vmms/`.

On the server, almost everything a mechanic needs exists: the `mine` list, the ticket detail with server decided `moves[]` and `blockedBy`, the status endpoint with its stale check, step ticks, multipart photo upload that already takes `takenAt` and a `group`, the history list and a notification inbox in VMMS's shape (spec 0031). welinc-auth already lets `vmms-mobile` ask for a VRMS token (suite spec 0003 AC-29). Three gaps remain: the mobile login only accepts people with a VMMS role, so a VRMS only chief can't sign in at all; the login answer only lists the roles of the token's system, so the app can't tell whether to show VRMS; and nothing sends a push.

The deadline shapes the plan: the mock defense is Dec 5, the final in the week of Dec 7 or Dec 14, and the Azure credit ends Dec 18. The VMMS group pushes to the app's `development` almost daily, so every shared file VRMS touches can conflict with their work.

## Options considered

### Where VRMS sits in the app

1. **Tabs follow the person's systems** (chosen). A Repairs tab for VRMS holders; VMMS's tabs for VMMS holders; Notifications and Profile shared. Pros: one tap to any screen, the five tab limit of design.md holds for someone with both, a VRMS only person sees no VMMS screen. Cons: touches VMMS's tab list and header; five tabs is the most a phone bar should carry.
2. **A system switch in the header** that swaps whole tab sets. Pros: each system keeps its own shell untouched. Cons: every move between systems is two taps and a context switch, for mechanics who do both all day.
3. **A launcher after sign in**, like the portal. Pros: matches the web suite. Cons: one more screen before work, and the phone already knows the person's systems.

Industry: Fleetio Go and Samsara's driver app put modules as tabs in one app; Shopmonkey's technician view is one job list (as of my knowledge). Fit for VRMS: every seeded mechanic holds both systems, so tabs fit.

### Sign in for VRMS only people

1. **welinc-auth tries each of the app's systems and lists them in `user.audiences`** (chosen). Pros: fixes the lockout, the app learns its tabs from the one place that knows, additive for VMMS. Cons: a shared service change (suite spec 0003 amendment, contract 8.3).
2. **No auth change; the app probes a VRMS refresh** and hides the tab on 403. Pros: no shared change. Cons: VRMS only people still can't sign in, and every start costs an extra refresh.

### Slice 1 screens

Chosen: My tickets, the ticket with Start work and Send for verification, steps, photos, History, the merged inbox, push and the Notifications settings. Chiefs use the same screens for their own tickets. The chief's sign off queue comes in slice 2. Create, edit, assign, costs and hold stay on the web (no hold route exists yet). This is exactly feature 48's Done when, and keeps the office screens off a phone.

### Camera and photos

1. **`expo-image-picker`** (chosen, already installed): the system camera and gallery, EXIF on request, no viewfinder to build. Con: no custom overlay (not needed).
2. **`expo-camera`** with our own viewfinder: control over the capture screen. Con: more code and permissions work for no gain here.

Resizing on the phone (2048 px, JPEG 0.8) keeps uploads small on garage mobile data; the server rebuilds every image anyway (spec 0017). Fixing the group and `takenAt` at capture keeps an offline photo in the right group even if the ticket moves on before it is sent.

### Push delivery

1. **Expo's push service, sent from welinc-backend-vrms's outbox** (chosen). Pros: one API for Android (and iOS later), the outbox already retries and records email the same way, spec 0031's preference rule extends with one column. Cons: a third party in the path; needs an Expo account and a Firebase project for Android's FCM key; Expo Go can't receive push on Android, so a development build is needed.
2. **FCM directly from the backend**. Pros: no Expo account. Cons: Google service account handling in the backend, Android specific, more code for the same result.
3. **No push; the app polls the inbox**. Pros: nothing new. Cons: nothing reaches a closed app, which fails "get notifications".

Industry: Fleetio and Samsara push work orders and alerts, not every edit, which is why the defaults (AC-20) are on only for what needs action on the floor.

### Push timing and text

Right away (no 10 minute wait like email), skipped if already read: a phone buzz is only useful while it is news. The lock screen shows the item's normal text (repair number and plate, no costs, no driver contact): these are work phones in a garage, plates aren't sensitive, and a generic "new update" makes the mechanic open the app to learn anything. Expo's push API has no Android key that replaces an older notification (as of my knowledge; check at build), so the app clears older pushes for the same ticket when it runs instead.

### Reads in slice 1

1. **Read through a SQLite cache from day one** (chosen; VMMS's repository pattern). Pros: feature 49 then adds only the outbox, no screen is rewritten. Cons: a little more work in the thread.
2. **Plain online fetches now, a cache later**. Pros: fastest thread. Cons: every screen is reworked for feature 49.

### Where the VRMS tables live

1. **The same database file, tables created by VRMS with their own version row** (chosen). Pros: one file, one sign out clear, and VMMS's `PRAGMA user_version` (now 9) is never touched, so the two groups never race for a version number in parallel branches. Cons: two versioning schemes in one file (documented in `OFFLINE_DATABASE.md`).
2. **Bump VMMS's `DATABASE_VERSION`**. Con: a merge conflict every time both groups change the schema.
3. **A separate `vrms_mobile.db`**. Con: two files to clear and an outbox VMMS can't share.

### Offline (child 0001)

1. **One generic outbox, replay with a status check** (chosen). See the child.
2. **A VRMS only queue**. Con: two offline models in one app.
3. **Blind last write wins for everything**. Con: a queued Start work could undo a chief's reassignment.

### Installable build

1. **EAS Build, Android APK, internal distribution** (chosen). Pros: no Android SDK on the Mac, a link or QR for the panel, the free tier covers our builds (as of my knowledge, verify the monthly limit). Cons: needs an Expo account; builds wait in a queue on the free tier.
2. **Local `expo run:android`**. Con: needs the Android SDK and a signing setup on the Mac.

### Sign in wording

The scope's "log in with OTP" predates the suite login. There is no code only login in the suite: it is email and password plus the email code step for an unverified address (suite spec 0009), which the app already has. Decided: keep the suite login and reword the scope.

## Rationale

The shape of the design comes from the three forces in the context: a shared repo another group changes daily, a server that already does most of the work, and a deadline measured in days. So the phone adds screens, not rules: every button comes from `moves[]`, every permission is the server's, and the only new server code is the push channel, built as a copy of the email channel that spec 0031 already proved (outbox, retries, per type choices, a blank variable turning it off). The welinc-auth change is the smallest one that fixes a real lockout and gives the app one honest answer about which systems to show.

Inside the shared app, every choice minimizes contact with VMMS's code: a `vrms/` folder, an own API client, own tables with an own version row, and shared file edits limited to the tab list, the token store, the notification merge and sign out. The cache first reads and the generic outbox cost a little now and save a rewrite when feature 49 lands, which matters more than a day saved on the thread.

## Industry recheck

| Decision | What mature products do | Ours |
|---|---|---|
| One app, modules as tabs | Fleetio Go, Samsara driver app: modules in one app | Holds |
| Server decides actions | Shopmonkey, Linear mobile: buttons follow server state | Holds (`moves[]`) |
| Photos with capture time | Fleetio and Shopmonkey inspections stamp photos | Holds (`takenAt`, spec 0018) |
| Push for actionable items only | Samsara and Fleetio push alerts and work orders | Holds (AC-20 defaults) |
| Per type push settings | GitHub, Jira, Linear mobile | Holds (AC-17) |
| Offline queue with conflicts shown | ServiceTitan, Fleetio Go | Holds (child 0001) |
| iOS app | All of them | Gap, accepted: needs a paid Apple account; Android covers the demo |
| Signed in devices list | GitHub, Google | Gap, slice 2 (`device_name` is stored for it) |

## Setup (Samuel, nothing secret goes in a repo)

1. **App id** (VMMS decides, before the first build): suggested `app.welinc.mobile`. Changing it later means every phone reinstalls.
2. **Expo**: a free account at expo.dev (login in the Personal vault). In the mobile folder run `npx eas-cli login`; then the mobile teammate runs `eas init` (project `welinc-mobile`; the project id goes into `app.json`, not secret). In the project's settings turn on **Enhanced Security for Push Notifications**; in the account's **Access tokens** create a robot token `vrms-backend-push`. It goes into `infra/private/*.json` and the WeLinc vault (the agent stores it), never into git.
3. **Firebase** (console.firebase.google.com): project `welinc-mobile`, Google Analytics off. Add an Android app with the package name from step 1, nickname "WeLinc mobile"; download `google-services.json` (loaded as the EAS file variable `GOOGLE_SERVICES_JSON`). Project settings, Service accounts, **Generate new private key**: uploaded to EAS as the FCM V1 key with `eas credentials`, kept in the WeLinc vault. Skip iOS.

## Note for the VMMS group (Samuel sends it)

> VRMS is adding its mechanic screens to the shared phone app (our spec 0035), by pull requests into `development` like you do. What changes for you:
> - **Tabs follow roles.** The app shows your Dashboard and Work orders only to people whose session holds VMMS, and a new Repairs tab to people who hold VRMS. Notifications and Profile stay shared. Someone with both sees five tabs. Your screens themselves don't change.
> - **Sign in.** welinc-auth's mobile login now also accepts people who hold only VRMS, and its answer gets `user.audiences` (the systems the person may use in this app). Your login code keeps working; the app starts your sync and search only when `audiences` holds VMMS, so no VMMS call goes out with a VRMS token.
> - **Tokens.** The app keeps one access token per system from the one refresh token, and refreshes one at a time (each refresh rotates the token). We change `mobileAuthRefresh.ts` and `AuthService.ts` for this; your API calls stay the same.
> - **One inbox.** The Notifications tab shows your items and ours together, newest first, each tagged with its system. We change `NotificationService.ts` and `useNotifications.ts` for the merge; your items and your mark read paths are unchanged.
> - **Database.** Our tables live in `vmms_mobile.db` but are created and versioned by our own code; we never change your `DATABASE_VERSION`. Sign out also clears our tables.
> - **Offline rule.** We add a shared `sync_outbox` table and write the app's offline rule in `OFFLINE_DATABASE.md`: the server's state wins, and a queued change replays only if it still makes sense. Your current pending flag already follows it, so nothing to change; move onto the outbox later if you like.
> - **Please decide:** the app's real id before our first build (suggested `app.welinc.mobile`; today it is `com.anonymous.welincmobilevrms_vmms`). Changing it later means everyone reinstalls.
> - **New packages:** `expo-notifications`, `expo-device`, `expo-application`, `expo-image-manipulator`, plus an `eas.json` for Android builds. Push needs a development build, not Expo Go.
