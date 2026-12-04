# 0035 child 0002. Phone Repairs tab redesign

**Date**: 2026-12-03
**Status**: In Progress
**Scope row**: [76. Phone Repairs tab redesign and polish](../../../../scope/vrms/ui-refresh.md#76-phone-repairs-tab-redesign-and-polish--in-progress--facade--from-spec-0035-child-0002) (UI refresh epic). This child has its own Status line because it has its own scope row; the umbrella [index.md](../index.md) keeps rows 48 and 49.
**Changes**: the shared phone app's shell (`App.tsx`, the tab bar, navigation, VMMS's Dashboard, Inbox and Profile rows; no VMMS OK or message needed), and two read only additions in welinc-backend-vrms (no migration).

## Summary

The phone's Repairs tab gets the look and flow you picked on the boards, and the whole app moves to a modern shell: a labelled tab bar at the bottom, a big title per tab, real screen to screen navigation (so the back button and scroll places work), native sheets and toasts instead of system alert boxes, and a light buzz when a step is ticked or a job is sent. Mechanics gain everything they could only do on the web (ask for a transfer, edit steps, read and suggest a known fix, the AI diagnosis, the truck's history), and chiefs can verify and close, return, and decide transfers from the phone. The server adds a few read only facts to ticket lists and issues; no database change. The new native packages mean a version bump and a new APK, not an over the air update.

## Structure

- [index.md](index.md): the build spec.
- [rationale.md](rationale.md): context, the options per round, why each pick, the industry recheck.
- [boards/](boards/): the 16 picked boards (390×844, interactive `.dc.html`, regenerated on 2026-12-03 from the generators in `welinc-worktrees/design/phone/`). The canvas "VRMS redesign boards" (https://claude.ai/artifact/P15r9zsMLiXKFomBQpgWEJ, pages Phone 8 to Phone 23) is the reference if a copy and the canvas differ.

| Board file | Pick | What it is |
|---|---|---|
| `Phone-R8-K6.dc.html` | K6 | My tickets, the working on bar, the shell |
| `Phone-R8-T2e.dc.html` | T2e | The ticket (Work, Photos, Info, History), the AI sheet, truck history |
| `Phone-R19-H3-Tracker.dc.html` | H3 | The ticket header (wins over T2e's and K3b-B's header) |
| `Phone-R9-Q1-ToCheckTab.dc.html` | Q1 | The chief's To check tab, review screen, Return, approve and reject sheets |
| `Phone-R10-S2-StepByStep.dc.html` | S2 | Send for verification, one issue a page |
| `Phone-R10-Other.dc.html` | plain parts | Start work confirm, photo viewer, Not applied |
| `Phone-R13-I1c.dc.html`, `Phone-R14-U2-Badge.dc.html` | I1c with U2 and the badge | The Inbox (U2's New section wins over I1c's tint) |
| `Phone-R16-N2b.dc.html` | N2b | Profile and the Repair notifications screen |
| `Phone-R17-X1-OneSheet.dc.html` | X1 | Ask for a transfer |
| `Phone-R18-E2-Editor.dc.html` | E2 | Edit steps |
| `Phone-R20-K3b-B-OnIssue.dc.html` | K3b-B | Suggest a known fix, on the issue |
| `Phone-R21-F1-Sheet.dc.html`, `Phone-R21-F3-InPlace.dc.html` | F1 plus F3's Safety strip | Read the known fix |
| `Phone-R22-V1-OneSheet.dc.html` | V1 | Verify and close |
| `Phone-R23-D3-TodayAcross.dc.html` | D3 | The Dashboard's Today list |

Allowed differences from the boards: real data lengths, the app's real fonts, Lucide icon sizes, and the server's real wording where a board guessed.

## Requirements

**User stories**:
- As a Mechanic, I want the next thing to do to be obvious and every tap to answer at once, so the phone feels like a tool, not a raw system screen.
- As a Mechanic, I want to ask for a transfer, fix my checklist, read the known fix and the AI's view, and see the truck's past repairs without walking to a laptop.
- As a Chief Mechanic, I want to verify and close, return, and decide transfers from the phone, so a push about a job waiting for me opens something I can act on.
- As someone with both systems, I want one home that shows today's repairs and maintenance together.
- As the VMMS group, we want our screens to keep their content inside the new shell.

**Acceptance criteria** (the contract):

*Shell and navigation (the whole app)*
- **AC-1**: The tab bar sits at the bottom with labels and Lucide outline icons, a soft pill behind the current tab: **Dashboard**, **Maintenance**, **Repairs**, **Inbox**, **Profile**, shown by `audiences` exactly as umbrella AC-2 orders them (VMMS's two when held, Repairs when VRMS is, Inbox and Profile always). Each tab has a big title at the top of its screen. VMMS's header (system title, name, role line, the search button in the header) is gone. The Inbox tab's badge is VMMS `counts.unread` plus VRMS `counts.unreadGroups`.
- **AC-2**: Navigation is React Navigation at the app root: a bottom tab navigator with a native stack per tab. Switching tabs keeps each tab's stack and scroll place. Tapping the current tab pops to its root, then scrolls it to the top. Android back pops the current stack; on a tab's root it goes to the home tab (umbrella AC-2), and on the home tab's root it leaves the app. Opening a ticket from the Inbox or the Dashboard pushes the ticket screen onto that tab's stack; a push notification switches to the Repairs tab and pushes the ticket onto its stack. Nothing else remounts, so an open sheet's text survives. A push tapped on a cold start waits until navigation is ready (and after sign in when the session ended). A ticket that answers 404 shows "You can't open this ticket anymore" and goes back.
- **AC-3**: VMMS's screens move into the Dashboard and Maintenance stacks with their content unchanged (amended 2026-12-04: they are also restyled to the Repairs look, with the same content and actions: the work order detail becomes its own route screen, the Maintenance list gets Repairs style rows and one Filters sheet, Profile follows N2b, the Dashboard's VMMS block loses its legend and coloured tiles, and sign in and search are redone). VMMS's global search opens from a search button in those two tabs' title rows (the same overlay as today). Repairs has its own search button (AC-12). Inbox and Profile have none.
- **AC-4**: When a refresh answers 403 `NO_SYSTEM_ACCESS` or `APP_NOT_ALLOWED` for VRMS, `VRMS` leaves the stored `audiences`, the Repairs tab, the Dashboard's Repairs rows and the Inbox's VRMS rows disappear, any open Repairs screen closes, and the app lands on the home tab without signing out (umbrella AC-4, today a no op). The VRMS cache and outbox stay for the same person (child 0001 AC-11's rule: they send if access comes back, and are cleared only by a real sign out or another person signing in). The same for VMMS hides VMMS's tabs and rows. No system left: sign out as today. The permission keys (`GET /vrms/permissions/me`) are read at sign in and on each return to the foreground; a changed `version` refreshes the Repairs tab, its To check gate and the "…" menu.
- **AC-5**: Every sheet is a native bottom sheet (drag to close, back closes it, the keyboard pushes it up) and every message is a toast in the boards' navy look. No `Alert.alert` remains in `vrms/` or in the screens this spec touches (today: the Add photo picker, the photo add and "Couldn't add the photo" alerts, the notification settings "Not saved", and App.tsx's "Signed out" and "Search history unavailable"). VMMS's own screens move from alerts to toasts and sheets too as they are restyled (amended 2026-12-04, AC-3).
- **AC-6**: The phone gives a light haptic tap when a step is ticked or unticked, a success haptic when Start work, Send for verification, Verify and close, Return, Approve, Reject or Withdraw succeeds, and a warning haptic when a change becomes Not applied or a save is refused. It uses Android's haptic feedback types, which follow the phone's touch feedback setting.

*My tickets (K6)*
- **AC-7**: The Repairs tab opens on **Repairs** (no date) with a search button and the tabs **To do · Waiting · Done** (a chief adds **To check** first, AC-25; a person whose `inRoster` is false sees only To check). To do holds three sections in this order: **Sent back to you** (the ids from `GET /vrms/repairs?view=sentBack`, fetched with `view=mine`; the remarks of the cached detail's `lastRejection` on two lines when cached, else no remark line; "Sent back 2 times" when `sendBackCount` is above 1), **In progress** (In progress, plus On hold with an "On hold" label and read only steps), **To start** (Assigned). Outsourced and Pending approval never reach a mechanic (sending to a shop releases every mechanic); if one appears it is left out of the list. A row shows the plate, the issue on two lines, a **Critical** or **High** label (no label for Medium and Low), and one right side value: a red pill when late ("2 days late", "Late") or an amber pill when due soon ("Due today", "Due tomorrow", else the weekday). No chevrons, no filler lines.
- **AC-8**: **Waiting** shows one card per job you wait on: tickets of yours in For verification (tracker **Sent → Chief verifies → Closed**, "With the chief", title "Waiting for verification"), and tickets where your transfer request is pending (tracker **Asked → Chief decides → Handed over**, your reason and note, **Withdraw request** with a "Keep it" or "Withdraw" confirm). No chief is named.
- **AC-9**: **Done** lists your own closed tickets (`view=done`, `page` and `limit=20`, more on scroll), newest `closedAt` first (sorted on the phone), grouped **This week**, **Last week**, **Earlier** by `closedAt` (weeks start Monday, phone's time zone); each row reads "Verified · 3.5 h" (the sum of its issues' `hoursSpent`; "Verified" alone when none). A Done row opens the ticket read only. The first Done page's details are prefetched like My tickets (child 0001 AC-1); an older row or a search hit without a cached detail opens online only, and offline says "Open it online".
- **AC-10**: The **working on bar** (dark, above the tab bar) shows on every tab when you have a ticket In progress: a step ring (ticked over total), the plate, the late text when late, "Next: <first unticked step>", and a gold **Continue** that opens the ticket. With several In progress, it shows the one you last opened or ticked on this phone (`vrms_last_worked_ticket`, used only while that ticket is still In progress), else the earliest `dueAt`; with none In progress the bar hides. It hides on the ticket screen and in full screen flows. Its layout leaves room on the right for a later Start and Pause control (the time log row, Follow-up).
- **AC-11**: Loading shows skeleton rows in the list's own layout, never a lone spinner. Each tab has a one line empty state from the boards. A failed load with no cached copy shows an error line with **Retry**; with a cached copy it shows the copy. Offline shows an **Offline** pill in the title row. Pull to refresh reloads (no hint line). The list line "2 changes not applied" opens the Not applied list (AC-20).
- **AC-12**: **Search** is a full screen in the Repairs stack: one field that matches plate, repair number and issue text across your cached To do, Waiting and Done, grouped by tab. Online it also adds older closed tickets from `GET /vrms/repairs/history?search=` under Done (the server matches plate and repair number only; issue text matches the cache only). Offline it searches the cache only.

*The ticket (T2e with the H3 header)*
- **AC-13**: The ticket is a pushed screen with no tab bar: back (labelled with where you came from: "Repairs", "Inbox", "Dashboard") and a **"…"** menu holding **Ask for a transfer** (when `canRequestTransfer`), **Edit steps** (when `can.editChecklist` and the ticket is Assigned or In progress), **Suggest a known fix** (when the permission keys hold `knowledge.suggest` and an issue qualifies, AC-23) and **Full history** (opens History). The header is H3: the plate large, one line under it ("In progress · 2 days late"), and a status card with a due chip and the job's tracker (**Assigned → In progress** with "3/8 steps" **→ Verification → Closed**). Sent back shows the chief's remark on the card. A status off that path (On hold, Outsourced, Pending approval, Cancelled) shows its label on the card with no tracker. On scroll the header folds into the top bar (plate and step count).
- **AC-14**: Tabs **Work · Photos · Info · History**. Work: the AI row first (AC-17), then each issue: a Safety strip above its steps when its known fix has `safetyNotes` (F3), the steps (tap to tick, a ring and counts, a **Next** marker on the first unticked step), an Edit steps icon in the issue header, and the known fix as a slim row (AC-22). Steps are tickable only while the ticket is In progress and `can.work` (umbrella AC-10). While it is Assigned they are dimmed with "Start work to tick steps"; in any other status, or on a ticket you can't work, they are read only with no hint.
- **AC-15**: **Photos**: Before and After groups, **Add a photo** opens the app's sheet (**Take a photo**, **Choose from gallery**, saying whether it goes to Before or After by umbrella AC-12's rule). Tapping a photo opens the viewer: a Before and After strip, and for your own photos **Move to Before** or **Move to After** (when `canMove`; sends `kind` `VEHICLE_PHOTO` for Before, `PROOF` for After) and **Remove** (when `canRemove`) with a confirm.
- **AC-16**: **Info**: model, garage, priority, due date and its source, mechanics, repair number, driver and the opening odometer. Costs never show. **History**: a **This truck / This repair** toggle. This truck (only on a ticket that is open and assigned to you or that you can read in full; the server's spec 0036 gate) is a dated rail of the truck's past repairs, each with what fixed it, a "Same area" tag when it shares a category with an issue here, and a line such as "Brakes came up 2 times before". This repair is the ticket's timeline (spec 0036). A closed ticket shows This repair only.
- **AC-17**: **AI diagnosis** (only when the permission keys hold `ai.use`, never on the chief's review): a row with the confidence and a small Safety flag when `result.safetyNote` is set; it opens a sheet from `GET /vrms/ai/tickets/:id/diagnoses/latest` `data`: `result.summary`, "<`confidence`> confidence" (the server already answers `High`, `Moderate` or `Low`), `result.safetyNote`, `result.probableCauses`, `result.recommendedParts[].partName` ("Parts to have ready"), `result.estimatedHours`, `similar[]` (repair number and description; a tap opens that ticket, and a 404 says "You can't open this ticket") and a rating (`helpful` yes or no, `rating` 1 to 5, an optional `comment` up to 500, sent with `PUT /vrms/ai/diagnoses/:id/feedback`). With no diagnosis yet: **Ask AI** (needs a connection). `AI_UNAVAILABLE` shows "The AI isn't available right now" with Retry.
- **AC-18**: The bottom bar comes from `moves[]` (umbrella AC-7): **Start work** (opens the confirm sheet); in progress, a soft navy camera button plus **Send for verification**; a move whose `blockedBy` is set is disabled with the phone's text for that code (`beforePhoto`: "Add a Before photo to start", `afterPhoto`: "Add an After photo to send this"); sent back, **Send for verification again**. A refused move shows its message in the bar itself, in view. A ticket that fails to load with no cached copy shows an error with **Retry**.

*Sending and the plain parts (S2)*
- **AC-19**: **Send for verification** opens a full screen flow, one issue a page: the **Followed the known fix** switch (linked issues only), **What fixed it** (5 to 500 characters, required unless the switch is on) with its count and an inline error, and **Hours** as a quarter hour stepper (0.25 to 200, optional). Then **Ready for the chief**: each issue with **Edit**, the After photos, and **Send**. What you typed survives switching tabs and opening a push. A 400 for one issue returns to that issue's page with the server's message. Offline it queues (child 0001).
- **AC-20**: **Not applied** (child 0001 AC-10) lists on the ticket under its header: a refused step or change with **Dismiss**, a refused photo with **Retry** and **Remove**, each with the reason. The plain parts follow `Phone-R10-Other`.

*Transfer, steps, known fix (X1, E2, K3b-B, F1)*
- **AC-21**: **Ask for a transfer** is one sheet: reason chips from `GET /vrms/lookups/transfer_reason`, a note (up to 500; the server's error shows under it when the reason needs one), and a **Suggest someone** row that opens a picker sheet from `GET /vrms/mechanics/available` (you left out). After sending, the ticket shows a **Transfer asked** card (reason, note, suggestion, "Waiting for the chief. You stay on it until then.", **Withdraw request** with a confirm). Offline, the card says "Transfer request waiting to send" with **Cancel request** (deletes the queued row). 409 `TRANSFER_PENDING` or `TRANSFER_NOT_ALLOWED` becomes Not applied with the server's message.
- **AC-22**: **Edit steps** is a full screen editor pushed from the issue: drag handles to reorder, tap a step for a sheet with its text, **Move up**, **Move down** and **Remove**, an **Add a step** sheet, **Added** and **Edited** tags (from `origin` and `editedAt`), "6 of 20" and "20 steps is the most for one issue", "At least 3 characters", and a navy **Save N changes** bar. Saving a change that rewords or removes ticked steps asks "Save these changes? 1 ticked step will lose its tick." Back with changes asks "Discard your changes?". It sends the whole list with `checklistVersion`. 409 `STALE_CHECKLIST` opens "Someone changed these steps" with **Edit the latest steps**; 400 `fieldErrors` show under their steps. Offline it queues; a stale version on send is Not applied ("Someone changed these steps").
- **AC-23**: **Suggest a known fix** appears as a card on an issue once its last step is ticked, only when (1) the issue has a known fix and at least one ticked step was added or reworded (`origin` `ADDED` or `editedAt` set), or (2) it has no known fix and `knowledgeHint.recurring` is true. Never for the chief's review, when `knowledgeHint.suggestionOpen` is true, or after **Not now** on that issue. The text is written for you from the steps (kind `CHANGE` with `entryId` for reason 1, listing the added and reworded steps; kind `NEW_ENTRY` for reason 2, with the issue and its steps), plus the chief's remark when the ticket was sent back; you can edit it (5 to 1000) before **Suggest**. It answers "Suggestion sent. An admin reviews it." and the issue shows "Suggested to the knowledge base · just now" (the phone's own record in `vrms_suggestions_local`, dropped when its ticket leaves the cache). Offline it queues ("Suggestion waiting to send"); a refusal on replay (any 4xx) becomes Not applied with the server's message. Offline, `suggestionOpen` is read from the cached detail. The "…" menu's **Suggest a known fix** asks Which issue? when more than one qualifies.
- **AC-24**: The known fix row opens a sheet (80% tall) from `GET /vrms/knowledge/entries/:id`: the name, a Safety block (`safetyNotes`), **Have ready** (`parts`), the usual time (`stats.typicalHours`) and times seen (`stats.seenCount`), **What it looks like** (`symptoms`), **Came back on this truck** when `repeatVehicles` holds this plate, the fix's steps folded with "You reworded 1 and added 1", and **Suggest a change** (opens AC-23's composer with kind `CHANGE`). The entry is kept on the phone with the ticket; offline it opens from that copy with "Saved on this phone · 07:42". A 404 (the entry is gone or not readable by you) shows "This known fix isn't available" and the issue keeps its name. The Safety strip (AC-14) reads the ticket's own `knowledgeEntry.safetyNotes`, so it shows even then.

*The chief (Q1, V1)*
- **AC-25**: With `ticket.verify` and `ticket.view_all` in the permission keys, **To check** is the first tab in the strip: Verify rows from `GET /vrms/repairs?view=signoff` (oldest first; plate, mechanics, when sent, the After photo thumbnail and count), then, with `ticket.assign`, transfer cards from `GET /vrms/transfer-requests` (plate, who asks, reason, note, **Reject** and **Approve**). The tab shows its count (the `signoff` answer's `total` plus the transfer queue's `waitingCount`); when nothing waits the tab strip opens on To do. To check refreshes when its tab is focused, on pull, when the app comes to the foreground, and when a VRMS push arrives. Without those keys there is no To check tab (decided from the keys, never the role).
- **AC-26**: A Verify row opens the **review screen**: T2e's ticket with Work leading with the After photos and each issue's what fixed it and hours, steps folded; the bottom bar from `moves[]`: **Return** and **Verify and close**. A chief's own assigned tickets behave as a mechanic's (never verified by themselves; the server's `signoff` view already leaves them out).
- **AC-27**: **Return** opens a sheet with remarks (5 to 500, required; the minimum of 5 is the phone's rule, the server checks up to 500) and sends `status: IN_PROGRESS` with `remarks`.
- **AC-28**: **Verify and close** is one sheet (V1): **How did it end?** (only when `truckInVmms`): **Repaired** or **Can't be repaired** with a reason (5 to 500) and an optional "Fixing it would cost" estimate (`estimatedRepairCost`, pesos with 2 decimals, up to 99,999,999.99); the **closing odometer, required on the phone** (the server takes it optional), a whole number from the opening reading (`odometerReading`) up to 9,999,999, with "+38 km since it came in"; and when the close move's `needs` is `costs` and `can.editCosts`, **Parts** and **Labour** totals (pesos, 2 decimals, at least 0) with a running total. When `needs` is `costs` without `can.editCosts`, **Verify and close** is dimmed with "Costs are needed to close. Ask the Admin to add them." and **Return** stays on. It sends `status: CLOSED` with `lastUpdatedAt`, `closingOdometer`, and `partsCost`, `laborCost`, `closeOutcome`, `beyondRepairReason`, `estimatedRepairCost` when they apply. `CLOSING_ODOMETER_BELOW_OPENING` shows under the odometer; `COSTS_REQUIRED`, `TRUCK_NOT_IN_VMMS` and `RETIREMENT_ALREADY_ASKED` show in the sheet; a stale 409 reloads (umbrella AC-11).
- **AC-29**: **Approve** loads the ticket detail (online) and opens the replacement picker from `GET /vrms/mechanics/roster`, rows with `isActive` and `assignable`, the requester left out by comparing `mechanicId` with the detail's `transferRequest.requester.id`: name, open jobs (`total`), **Free now** or **On a job** (`occupied`), `transferRequest.suggestedMechanic` picked first. It sends the row's `mechanicId` as `replacementMechanicId`. The pick may be skipped when the detail's `mechanics` holds someone besides the requester. **Reject** opens a sheet with a reason (5 to 500). Each answers with a toast; 409 `TRANSFER_DECIDED` says "Someone already decided this" and refreshes; 403 `OWN_TRANSFER` says "You can't decide your own request".
- **AC-30**: The chief's Verify and close, Return, Approve and Reject need a connection: offline their buttons are disabled with "Decisions need a connection".

*Inbox (I1c with U2 and the badge)*
- **AC-31**: The Inbox merges VRMS's `GET /vrms/notifications/inbox?view=grouped&filter=all` (one row per ticket) with VMMS's items (single rows), ordered by each row's newest `createdAt`. A **New** section on top holds rows with something unread, each with a navy badge on its event icon and a bold event name; **Mark all as read** sits in the New header. Read rows sit below by day (Today, Yesterday, then the date), muted. Groups load 20 a page (`nextCursor`) as you scroll, VMMS's items page by their own cursor, and the two merge as pages arrive (umbrella AC-15's rule). A row shows the event icon, the plate, a short event name (the app's map from the 17 VRMS `type` values, for example `ticket.sent_back` reads "Sent back"; VMMS's from their `kind` labels), the newest item's `message` on one line, "2 earlier updates" with a chevron that folds out the group's earlier items (from `items`; when `itemCount` is above 5, the rest from `GET /vrms/notifications/inbox?view=flat&ticketId=`), and a "what is true now" tag from the ticket cache when the ticket moved on ("Now in progress", "Closed"). No row tint, no "· N new" text.
- **AC-32**: Tapping a VRMS row marks that ticket's items read (`PATCH /vrms/notifications/inbox/tickets/:ticketId/read`) and pushes the ticket onto the Inbox stack (back says "Inbox"). A VMMS row keeps VMMS's behavior and opens Maintenance. **Mark all as read** calls both systems' read all and answers "All marked as read" with **Undo**, which marks unread again exactly the VRMS item ids that were unread in the loaded pages (`PATCH /vrms/notifications/inbox/:id/unread` each); VMMS items stay read (VMMS has no unread route). Mark all needs a connection. A read row leaves New on the next refresh, not while on screen. One system failing shows its own line with **Retry** and keeps the other's rows.

*Profile (N2b)*
- **AC-33**: Profile shows every row in one row shape (VMMS's Personal details and Password and security keep their content and taps). With `VRMS` held, Notifications holds one **Repairs** row with a summary ("Push on for 10 of 12 · Email for 2"). It opens **Repair notifications**: a one line legend (Push, Inbox, Email), the types by the server's groups, three marks at each row's right (soft tint on, faint off, amber push when the phone blocks it). A tap opens a sheet: the type, a preview of its push (the server's `example`), **Push**, **Inbox** and **Email** switches with the existing locks (`vrms/logic/push.ts`), previous and next through every type ("3 of 12 · Your work") and **Back to default** with Undo when it differs. **Reset to defaults** sits in the screen's menu, with Undo. On the phone the bell is called **Inbox**.
- **AC-34**: A switch saves at once with `PUT /vrms/notifications/preferences`; a failed save puts it back with a toast and **Retry**. Push blocked by the phone shows a banner with **Open settings** and dims the push marks; `emailAvailable: false` hides Email; `pushAvailable: false` hides Push.

*Dashboard (D3)*
- **AC-35**: For someone with both systems, the Dashboard opens with a **Today** list across both: Repairs rows from the Repairs cache (sent back, late, due today, in progress; a chief also gets one "3 to check, 1 transfer" row that opens To check) and Maintenance rows from VMMS's cache (work orders in `maintenance_schedules` with `status` `OVERDUE` or `DUE`, `deletedAt` null, and the person matched by VMMS's own Dashboard rule: `assignedMechanicId` equals the signed in `user.id` for a VMMS mechanic, `chiefMechanicId` for a VMMS chief), each with a **Repairs** or **Maintenance** tag. Order: late items first (late repairs, then `OVERDUE` work orders), then due today (repairs due today, then `DUE` work orders), then repairs in progress; within each, the earliest `dueAt` or `startDate` first. VMMS's overview follows unchanged in content; their sync box becomes the **Offline** pill and a "Last synced" line. Repairs failing to load keeps VMMS's part and shows a Repairs line with **Retry**. A VMMS only person sees no Repairs rows; a VRMS only person has no Dashboard (umbrella AC-2).

*Server facts (welinc-backend-vrms, no migration)*
- **AC-36**: Every ticket list row (`TicketView` in list answers) adds `sendBackCount` (the count of the ticket's status change audit rows from `FOR_VERIFICATION` to `IN_PROGRESS`, the same rows `lastRejection` reads) and, on rows in For verification, `afterPhotoCount` and `afterPhotoThumbUrl` (the newest After photo's signed thumbnail link, the attachments list's expiry rule); both null on other rows. Counted for the page's tickets in one grouped query each, not per row.
- **AC-37**: Each issue on the ticket detail adds `knowledgeHint: { recurringCount, recurring, suggestionOpen }` for callers holding `knowledge.suggest` while the knowledge module is on (else null): `recurringCount` is the size of the group the knowledge grouping puts this unlinked issue in (0 for a linked issue), `recurring` is `recurringCount >= knowledge.group_min_size`, and `suggestionOpen` is true when an open suggestion exists for this issue (`repairIssueId`) or, for a linked issue, a `CHANGE` suggestion is open for its entry. The grouping result is kept in memory for 5 minutes, so a 50 ticket detail prefetch doesn't run it 50 times. Each notification preference type adds `example: { title, message }`, rendered by the catalog's own `text()` from fixed sample data, so the phone's preview never drifts from the real wording. `npm run openapi` regenerates the docs.

*Offline (extends child 0001)*
- **AC-38**: Every mechanic write except AI goes through the outbox: the existing three kinds plus `ticket.checklist`, `photo.move`, `photo.remove`, `transfer.request`, `transfer.withdraw` and `knowledge.suggestion`. Each follows child 0001's rule: a 409 or 4xx that means the world moved on is Not applied with a reason from the server's code (`STALE_CHECKLIST`: "Someone changed these steps"; `TRANSFER_DECIDED`: "The chief already decided"; `TICKET_FINISHED`: "This ticket is finished"; `BEFORE_PHOTO_PROTECTED`, `NOT_YOUR_FILE`: the server's message); a 404 on `photo.remove` counts as done. A queued transfer request can be cancelled before it sends. Dependencies inside one ticket: moving or removing a photo that is still queued (`ticket.photo`, no server id yet) edits that queued row's group or deletes the row instead of queuing a new one; a `ticket.checklist` row sends after the ticks queued before it (child 0001's per ticket order) and is checked with a fresh `checklistVersion` read just before it sends.
- **AC-39**: The cache moves to `vrms_schema_version` 3 in place from 2 (data model below), and every new table is cleared by `clearVrmsData()` and kept to one `owner_user_id`. The list flags (`in_mine`, `in_history`, `in_signoff`, `in_done`) are independent; a cached ticket row is deleted only when every flag is 0 and no outbox row targets it. `vrms_knowledge_entries` rows that no cached ticket links are deleted after each list refresh.

*Quality and release*
- **AC-40**: Every screen reads well on a 360 to 412 px wide Android phone with one thumb: touch targets at least 48 dp, rows wrap (never clip) at the phone's font size up to 1.3, every icon only button has an accessibility label, and the boards' contrast holds.
- **AC-41**: The release bumps `app.json` `version` to `1.1.0` (the runtime version follows it), builds a new preview APK, and leaves every existing VMMS test passing. JavaScript only follow ups go out as over the air updates as today.

*Issue checks on review (welinc-backend-vrms, migration `20261206000000_issue_review_marks`)*
- **AC-42**: Each issue keeps one saved check: `repair_issues` gains `review_mark` (`GOOD` or `NOT_FIXED`, null when unmarked), `review_note` (up to 500), `reviewed_by_user_id`, `reviewed_by_name` and `reviewed_at`. Every issue on the ticket detail and list answers adds `review: null | { mark, note, by: { id, name }, at }`, sent in every status, so a sent back ticket shows the mechanic which issue was Not fixed and why, and a closed ticket keeps the marks for the record. The history is the `ISSUE_REVIEWED` audit rows. `reviewed_by_name` is rewritten to "Deleted user" by the suite spec 0012 erasure. `can.reviewIssues` is `can.verify` while the ticket is For verification.
- **AC-43**: `PUT /vrms/repairs/:id/issues/:issueId/review` with `{ mark: "GOOD" | "NOT_FIXED" | null, note?, lastUpdatedAt }` saves or clears one issue's mark. It needs `ticket.verify` and the verify ability on the ticket (the crew gets 403, spec 0014's self verification rule). Errors, in order: 404 ticket, 403, 404 issue not on the ticket, 409 `TICKET_NOT_FOR_VERIFICATION`, 409 with no code for a stale `lastUpdatedAt`. It takes the ticket row lock like a step tick, moves `lastActivityAt` and leaves the ticket's `updatedAt` as stored, so a run of marks never makes an open edit or the phone's copy stale and the close after them needs no reload. It answers `{ issueId, review, updatedAt }` (`updatedAt` unchanged). A change writes one `ISSUE_REVIEWED` row (category Status, the mark before and after, the note when it changed, the issue id); the same mark and note again writes nothing. Clearing (`mark: null`) drops the note too.
- **AC-44**: A mark always describes the work the verifier saw. In the same transaction as the change, the mark clears on: a step tick or untick, an Edit steps save, a known fix link, relink or unlink, an issue edit that changes something, and a knowledge entry linking (or copying steps onto) the issue. These clears write no audit row of their own (the work's row is there). Photos are per ticket (spec 0018) and never clear a mark.
- **AC-45**: **Send for verification** again (M4) clears every `NOT_FIXED` mark (the work was redone, so the verifier looks again) and a `GOOD` mark only when that issue's what fixed it, hours or followed choice changed. Return, hold and every other move keep the marks.
- **AC-46**: **Verify and close** (M5), under the row lock the move takes: any `NOT_FIXED` mark refuses with 409 `ISSUES_NOT_FIXED` and `issueIds` (oldest issue first). Every issue still unmarked is then marked `GOOD` by the closer at the close time, in the same transaction, with no audit row of its own (the close's row covers it): a sign-off covers every line of the job. The phone still asks for every issue to be marked before it turns **Verify and close** on, so its marks are explicit. The Admin override close (spec 0033) skips this rule like the others.

## Decision

**Chosen option**: rebuild the Repairs tab and the app shell on React Navigation with native sheets, toasts and haptics, screen by screen from the picked boards, on the server's existing routes plus two read only additions; one Facade build where each screen first lands on the data it already has and is then wired to its writes and the outbox.

**Implementation skills**: `vercel-composition-patterns` (`.claude/skills/vercel-composition-patterns/`) for the shared row, sheet and bar components; `nestjs-best-practices` and `prisma-client-api` (`.claude/skills/nestjs-best-practices/`, `.claude/skills/prisma-client-api/`) for the server facts. No Expo or React Native skill is installed: the mobile repo's rule applies (read the Expo 56 docs at `https://docs.expo.dev/versions/v56.0.0/` before writing code, and install native packages with `npx expo install`).

## Rationale

Reasoning, the options per round and the industry recheck: see [rationale.md](rationale.md).

## Feature design

**Shell and packages** (the app, new or first used):

| Package | Why | Native |
|---|---|---|
| `@react-navigation/bottom-tabs` (with the existing `@react-navigation/native`, `native-stack`) | AC-1, AC-2 | no |
| `react-native-gesture-handler`, `react-native-reanimated` (+ `react-native-worklets`) | sheets, drag, the header fold | yes |
| `@gorhom/bottom-sheet` | every sheet (AC-5) | no (on the two above) |
| `sonner-native` | toasts (AC-5) | no |
| `lucide-react-native` | icons app wide (on the existing `react-native-svg`) | no |
| `expo-haptics` | AC-6 | yes |
| `react-native-reorderable-list` | drag to reorder in Edit steps (AC-22) | no |

Gate before any screen work: `@gorhom/bottom-sheet`, `sonner-native` and `react-native-reorderable-list` must run on Reanimated 4 under Expo 56 in a development build. If the drag list fails, Edit steps ships with Move up and Move down only and drag waits; if the sheet library fails, stop and come back to `/architect` (it carries most screens).

Root structure: `App.tsx` keeps sign in, sessions, the databases and the providers (gesture root, sheet provider, toaster) and renders one `NavigationContainer` with the tab navigator. Each tab is a native stack: Dashboard (VMMS's screen), Maintenance (VMMS's work orders screen and its detail as today), Repairs (`MyTickets`, `Ticket`, `Review`, `SendFlow`, `EditSteps`, `Search`, `PhotoViewer`), Inbox (`Inbox`, `Ticket`), Profile (`Profile`, `RepairNotifications`). The `Ticket` screen is registered in the Repairs, Inbox and Dashboard stacks so back returns where you came from. Push routing navigates by name with `{ ticketId }`; the old `pushTicket` remount key goes.

**Data model, server**: no table or column change. Read only additions: list rows `sendBackCount: number`, `afterPhotoCount: number | null`, `afterPhotoThumbUrl: string | null`; detail issues `knowledgeHint: { recurringCount: number, recurring: boolean, suggestionOpen: boolean } | null`; preference types `example: { title: string, message: string }`.

**Data model, the app** (`vmms_mobile.db`, `ensureVrmsTables()`, `vrms_schema_version` 2 → 3):

| Table | Change | Rules |
|---|---|---|
| `vrms_tickets` | adds `in_signoff` INTEGER, `in_done` INTEGER (default 0) | a `signoff` or `done` refresh replaces its flag in one transaction, like `in_mine` |
| `sync_outbox` | new `kind` values (AC-38); `payload` carries the body; `ticket.checklist` also stores `checklistVersion` in `payload` | child 0001's indexes and states unchanged |
| `vrms_transfer_requests` (new) | `id` TEXT primary key, `owner_user_id` TEXT, `json` TEXT (`TransferQueueItem`), `fetched_at` TEXT | the chief's queue copy; replaced on each refresh |
| `vrms_knowledge_entries` (new) | `id` TEXT primary key, `owner_user_id` TEXT, `json` TEXT, `fetched_at` TEXT | fetched with a ticket's detail for each linked entry; rows no cached ticket links are deleted on list refresh |
| `sync_metadata` rows | `vrms_inbox_page` (the grouped inbox's first page JSON, for offline), `vrms_signoff_fetched_at`, `vrms_done_fetched_at`, `vrms_permissions` (`keys`, `version`, `modules` and `inRoster` from `GET /vrms/permissions/me`), `vrms_suggestions_local` (JSON map of issue id to `{ state: "dismissed" \| "sent", at }`), `vrms_last_worked_ticket` | VRMS keys only |

**State transitions**: none new. The phone uses spec 0014's moves through the status endpoint: M3 Start work, M4 Send for verification, M5 Verify and close, M6 Return. Transfers use spec 0034's request, withdraw, approve and reject.

**API surface** (changed; everything else below exists and is unchanged):

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/vrms/repairs` (all views), `/vrms/repairs/history` | GET | unchanged | rows add `sendBackCount`, `afterPhotoCount`, `afterPhotoThumbUrl` | unchanged | unchanged |
| `/vrms/repairs/:id` | GET | unchanged | each issue adds `knowledgeHint` | unchanged | unchanged |
| `/vrms/notifications/preferences` | GET, PUT | unchanged | each type adds `example` | unchanged | unchanged |

Routes the phone starts calling (all exist): `GET /vrms/repairs?view=signoff|done`, `GET /vrms/permissions/me`, `GET /vrms/lookups/transfer_reason`, `GET /vrms/mechanics/available`, `GET /vrms/mechanics/roster`, `POST /vrms/repairs/:id/transfer-requests`, `GET /vrms/transfer-requests`, `POST /vrms/transfer-requests/:id/{withdraw,approve,reject}`, `PUT /vrms/repairs/:id/issues/:issueId/steps`, `GET /vrms/knowledge/entries/:id`, `POST /vrms/knowledge/suggestions`, `POST /vrms/ai/tickets/:id/diagnoses`, `GET /vrms/ai/tickets/:id/diagnoses/latest`, `PUT /vrms/ai/diagnoses/:id/feedback`, `GET /vrms/repairs/:id/timeline`, `GET /vrms/vehicles/:id/history?view=repairs`, `PATCH` and `DELETE /vrms/repairs/:id/attachments/:attachmentId`, `GET /vrms/notifications/inbox?view=grouped`, `PATCH /vrms/notifications/inbox/tickets/:ticketId/read`, `PATCH /vrms/notifications/inbox/:id/unread`.

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Tabs, badges | which tabs; Inbox badge | `audiences` (umbrella); VMMS `counts.unread` + VRMS `counts.unreadGroups` |
| To do sections | sent back, in progress, to start | `status` of `view=mine` rows; sent back = the ids in `view=sentBack`; the remark from the cached detail's `lastRejection.remarks` |
| Which tabs in the strip | To check only, or all | `vrms_permissions.inRoster` and keys (AC-7, AC-25) |
| Sent back count | "Sent back 2 times" | list row `sendBackCount` (AC-36) |
| Due pill | red, amber, label | `dueAt`, `dueSoonAt` against the phone clock and time zone |
| Waiting cards | which jobs, tracker step | `view=mine` rows in `FOR_VERIFICATION`; cached detail's `transferRequest` with `status` `PENDING` and `requestedByUserId` = you |
| Done rows | week group, hours | `closedAt`; sum of `issues[].hoursSpent` from `view=done` rows |
| Working on bar | which ticket, ring, next step | `vrms_last_worked_ticket`, else earliest `dueAt` In progress; `issues[].steps[].checkedAt` |
| Ticket header | tracker step, step count | `status`; ticked over total steps |
| "…" menu items | shown or not | `canRequestTransfer`; `can.editChecklist` + `status`; `vrms_permissions.keys` holds `knowledge.suggest` + AC-23; always |
| AI row | shown; content | `vrms_permissions.keys` holds `ai.use`; `GET …/diagnoses/latest` `data` |
| Safety strip | text | `issues[].knowledgeEntry.safetyNotes` |
| Known fix sheet | every block | `vrms_knowledge_entries.json` from `GET /vrms/knowledge/entries/:id` |
| "You reworded 1 and added 1" | counts | steps with `origin` `ADDED`; steps with `editedAt` set |
| Suggest card | when, text | AC-23 rules; `knowledgeHint` (AC-37); `vrms_suggestions_local`; `lastRejection.remarks` |
| Truck history | rows, Same area, "came up N times" | `GET /vrms/vehicles/:id/history?view=repairs`; `issues[].categoryName` compared with this ticket's; count of past tickets per shared category |
| Transfer sheet | reasons; people | `GET /vrms/lookups/transfer_reason`; `GET /vrms/mechanics/available` minus you |
| To check tab | shown; rows | `vrms_permissions.keys` holds `ticket.verify` and `ticket.view_all` (Verify), `ticket.assign` (transfers); `view=signoff` rows with `afterPhotoCount`, `afterPhotoThumbUrl`; `GET /vrms/transfer-requests` |
| Replacement picker | rows, free or busy, preselect, optional | roster `total`, `occupied`; `transferRequest.suggestedMechanic.id`; ticket `mechanics.length > 1` |
| Close sheet | outcome shown; costs shown or dimmed; odometer floor | `truckInVmms`; the CLOSED move's `needs === 'costs'` and `can.editCosts`; `odometerReading` |
| "+38 km since it came in" | distance | typed `closingOdometer` minus `odometerReading` |
| Inbox rows | group, earlier count, line, now tag | grouped `groups[]` (`latest`, `items`, `itemCount`, `unreadCount`); item `data`; cached ticket `status` |
| Notification preview | title, body | preference type `example` (AC-37) |
| Today list, Maintenance rows | which work orders, order | `maintenance_schedules` where `status IN ('OVERDUE','DUE')`, `deletedAt IS NULL`, and `assignedMechanicId` (VMMS mechanic) or `chiefMechanicId` (VMMS chief) equals the signed in `user.id` (VMMS's Dashboard rule, `DashboardScreen.tsx`); `startDate` within a status |
| Bottom bar disabled text | the reason | the app's map of `blockedBy` codes (AC-18) |
| Inbox event name | short name | the app's map of the 17 VRMS `type` values; VMMS's `kind` labels |
| To check count | number | `signoff` `total` plus `waitingCount` |
| Replacement pick | id sent | roster `mechanicId` as `replacementMechanicId` |
| Haptics | when | AC-6's actions |

**Key invariants**:
- Buttons and screens are decided from `moves[]`, `can`, `canRequestTransfer` and the permission keys, never from a role code (umbrella invariant).
- One write path: every mechanic write goes through the outbox, online too (child 0001).
- The chief's decisions are never queued.
- VMMS's screens keep their content; only the frame around them changes. The VMMS client never calls `/vrms/`, the VRMS client never calls `/vmms/` (umbrella contract). The Dashboard's Maintenance rows read VMMS's local cache only.
- A signed link (photo, thumbnail) is never stored beyond its screen; the cached copies keep ids, not links.
- Nothing remounts a tab to open a ticket.

**Security model**:
- No new access: every route already checks its permission (`ticket.work`, `ticket.checklist.edit`, `knowledge.suggest`, `ai.use`, `ticket.verify`, `ticket.assign`, `mechanics.view`). The phone hides what the keys don't allow; the server still refuses.
- `knowledgeHint` is computed only for callers who may suggest; `example` holds sample text, no real data.
- New cache tables hold the same kinds of data the phone already caches, belong to one person and are cleared at sign out. No tokens in SQLite.
- No regulated data.

**Configuration required**: none new (no env vars). Settings already exist: `knowledge.group_min_size`, `tickets.require_costs_to_close`, `tickets.due_soon_hours`.

**Critical test scenarios** (unit tests on the rules; screen tests once each screen is locked):
- Shell: a both systems person sees five labelled tabs; back on a ticket returns to the list at the same scroll place; a push opens the ticket on top of the Repairs stack and an open Send flow keeps its text. Verifies **AC-1**, **AC-2**, **AC-19**.
- Lost access: an admin removes the VRMS role; the next refresh answers 403; the Repairs tab, the Today Repairs rows and the VRMS inbox rows go, VMMS keeps working. Verifies **AC-4**.
- Mechanic day: Juan opens a sent back job (remark shown, "Sent back 2 times"), ticks the last steps, gets the Suggest card for a changed known fix, sends through S2 with an After photo, and finds the job in Waiting. Verifies **AC-7**, **AC-8**, **AC-14**, **AC-19**, **AC-23**, **AC-36**.
- Offline: in airplane mode, edit steps, move a photo, ask for a transfer and suggest a fix; back online all four send in order; a chief changing the steps meanwhile makes the step edit Not applied with "Someone changed these steps". Verifies **AC-22**, **AC-38**.
- Chief: Ramon opens To check, returns one job with remarks, closes another with a closing odometer below the opening (error under the field), then above it; with costs required and no cost right, Verify is dimmed and Return works; approves a transfer with Juan's suggestion preselected. Offline, the decisions are disabled. Verifies **AC-25** to **AC-30**.
- Inbox: three unread tickets in New; Mark all as read, Undo brings the VRMS ones back. Verifies **AC-31**, **AC-32**.
- Notifications: a failed save reverts the switch with Retry; the preview matches a real push of that type. Verifies **AC-33**, **AC-34**, **AC-37**.
- Dashboard: a both systems mechanic with one overdue work order and one late repair sees both in Today, late first. Verifies **AC-35**.
- Server: `sendBackCount` counts two returns; `afterPhotoThumbUrl` is null outside For verification; `knowledgeHint` is null without `knowledge.suggest`. Verifies **AC-36**, **AC-37**.
- Cache: a version 2 database upgrades to 3 with its outbox rows intact; sign out clears the new tables. Verifies **AC-39**.

## Build plan

Facade (row 76's approach): each screen lands first on data the app already has, matched to its board, then gets its writes, the outbox and the server facts. The shell goes first as its own quick PR because it touches VMMS's frame and everything else sits on it. Mobile work is on branches from the shared `development` (`feat/`), one PR per task group; the server task is its own welinc-backend-vrms branch and can run beside tasks 3 to 6.

1. **Gate**: add the packages (`npx expo install`), then prove a sheet, a toast, a haptic, a drag list and a native stack with the gesture root on Reanimated 4 and Expo 56, first in a new development build (the old dev client lacks the native modules) and then in a preview APK. Satisfies **AC-5**, **AC-6** (gate only).
2. **Shell, in two PRs after the merge freeze ends (after the mock on Dec 5)**. PR 2a: the providers (gesture root, sheets, toaster) and the navigator wrapping today's screens, the same look, `version` 1.1.0, push routing by name, the lost access path. PR 2b: the bottom tab bar with labels and Lucide icons, big titles, VMMS's header out and its search into their title rows, the six system alerts replaced. VMMS's tests pass on each. From PR 2a on, no update is published to the 1.0.0 runtime. Satisfies **AC-1** to **AC-6**, **AC-41** (version).
3. **Read screens on today's data**: My tickets (K6: To do sections, Waiting, Done with `view=done`, the working on bar, search, skeletons, empty, offline), the ticket (H3 header, Work, Photos, Info, History with the truck and timeline, the AI row and sheet read only, the known fix sheet and Safety strip, the bottom bar from `moves[]`, Retry), cache version 3 with `in_done`, `vrms_knowledge_entries`, `vrms_permissions`. Satisfies **AC-7** to **AC-18**, **AC-24**, **AC-39**.
4. **Mechanic writes through the outbox**: the six new kinds and their replay rules with unit tests; Start work confirm, S2 send flow, Not applied, photo move and remove, ticks with haptics; Ask for a transfer and Withdraw (X1), Edit steps (E2), the Suggest card on reason 1 (K3b-B), the AI ask and rating. Satisfies **AC-19** to **AC-23**, **AC-38**.
5. **Server facts** (welinc-backend-vrms `feat/phone-row-facts`): `sendBackCount`, `afterPhotoCount`, `afterPhotoThumbUrl`, `knowledgeHint`, preference `example`; grouped queries; `npm run openapi`; unit tests. Satisfies **AC-36**, **AC-37**.
6. **Chief**: To check (Q1) with `in_signoff` and `vrms_transfer_requests`, the review screen, Return, Verify and close (V1 with costs, outcome and odometer), approve with the picker, reject, the offline lock. Uses task 5's thumbnail when present, hides it until then. Satisfies **AC-25** to **AC-30**.
7. **Wire the server facts**: "Sent back N times", the To check thumbnail, the Suggest card's reason 2 and `suggestionOpen`. Satisfies **AC-7**, **AC-23**, **AC-25** (completes).
8. **Inbox** (I1c with U2): grouped view, New on top, the merge with VMMS rows, Mark all as read with Undo, the offline page in `vrms_inbox_page`. Satisfies **AC-31**, **AC-32**.
9. **Profile** (N2b): the row shape for VMMS's rows, the Repairs row and summary, Repair notifications with marks, the type sheet with `example`, Back to default, Reset, the banners. Satisfies **AC-33**, **AC-34**.
10. **Dashboard** (D3): the Today list across both systems from both caches, VMMS's overview under it, the Offline pill. Satisfies **AC-35**.
11. **Fit and finish**: the 360 px and 1.3 font scale pass, labels and touch targets, the haptics review, `OFFLINE_DATABASE.md` (the new kinds and tables), lint, `npx tsc --noEmit`, `npm test`. Satisfies **AC-6**, **AC-40**.
12. **Release**: the preview APK for 1.1.0 on staging, the over the air channel check. Satisfies **AC-41**.

## Consequences

**Positive**:
- The friction from the 2026-12-02 check goes at its root: real navigation fixes back, scroll places and the remount that lost sheets.
- The chief's default pushes (verify requested, transfer requested) finally open something they can act on.
- Mechanics need the web for nothing in their daily loop.
- One small server migration (AC-42: five nullable columns on `repair_issues`); the other server additions are read only and cheap to roll back.

**Negative / tradeoffs**:
- The shell PR changes VMMS's frame in a repo they push to daily; their open branches will conflict on `App.tsx`. Land it first and small.
- New native packages mean a new APK for every installed phone (1.1.0); an over the air update can't deliver this.
- Reanimated, gesture handler and the sheet library add build weight and a version coupling to Expo's SDK; each Expo upgrade must check them.
- Six more outbox kinds mean more replay rules to test and more ways a change can end Not applied.
- Undo on Mark all as read restores only VRMS items (VMMS has no unread route).
- `knowledgeHint` runs the knowledge grouping on each ticket detail for suggesting callers; fine at this fleet's size, a cache later if it shows in timings.

**Neutral**:
- VMMS's tabs are renamed on screen: Work orders reads **Maintenance**, Notifications reads **Inbox**.
- Linking a known fix to an issue stays on the web (no board drew it); the phone reads and suggests only.
- The working on bar leaves room for the time log row's Start and Pause.

## Follow-up

- [ ] Enroll a new scope row: **mechanic time log** (Start and Pause on the working on bar, one running job per mechanic, offline safe, hours filled in at send, the web's logged hours), its own `/architect`, built right after row 76 (decided 2026-12-03).
- [ ] PM list: the new time log row; row 76's wording (the shell now changes, see the row's Done when).
- [ ] No Expo or React Native Agent Skill is installed; consider one now that the app has navigation, sheets and Reanimated.
- [ ] `/sync` after the build: the mobile repo's `AGENTS.md` (the navigation layout, the no `Alert` rule, the outbox kinds) and backend-vrms's repairs line (the row facts).

## Migration plan

**Strategy**: strangler inside the app. The new shell wraps today's screens first; each Repairs screen is then replaced by its redesign behind the same route name, and the old `RepairsScreen`, `TicketScreen`, `ConfirmSheet` and `ResolutionSheet` are deleted once nothing routes to them.
**Phases**:
1. Shell PRs 2a and 2b (task 2) with today's Repairs screens inside the new stack, version 1.1.0, a new preview APK. Phones on 1.0.0 keep working on their own runtime until reinstalled.
2. Screen by screen (tasks 3 to 10) as over the air updates to 1.1.0 phones. The cache moves to version 3 once (task 3), in place, keeping the outbox rows.
3. The server facts (task 5) deploy to staging on their own; the phone reads them when present and hides what they feed when absent, so the order between server and phone doesn't matter.
**Rollback**: a screen PR reverts on its own (over the air). The shell PR reverts only with another new APK, because the native packages change the runtime; keep it small so a fix forward is quicker than a revert. Version 3 tables stay if code is reverted (`CREATE TABLE IF NOT EXISTS`, extra columns unused by version 2 code).
**Risks**: VMMS branches conflicting with the shell PR (land it first and small); the sheet library on Reanimated 4 (task 1's gate); the merge freeze from the evening of Dec 4 to the end of the mock on Dec 5 (no shell PR inside it); an update published to the 1.0.0 runtime after PR 2a (the workflow publishes on each merge, so the channel must target 1.1.0 from then on).
