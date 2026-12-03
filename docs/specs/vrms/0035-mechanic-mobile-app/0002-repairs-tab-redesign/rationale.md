# 0035 child 0002. Phone Repairs tab redesign: rationale

The decision record for [index.md](index.md). `/develop` doesn't need this file.

## Context

The Repairs tab (umbrella spec 0035, merged into the shared `development` on 2026-12-02) works but feels unfinished. A workflow check on 2026-12-02 found:

- **Friction.** Back leaves the tab instead of closing a ticket. The list loses its scroll place. The header search covers VMMS only but sits over Repairs. Photo choices and errors use system alert boxes. Saves give no sign. Loading is a lone spinner.
- **Bugs.** The Repairs tab never hides when VRMS access is taken away (`onVrmsAccessLost` is a no op). Tapping Repairs again or a push remounts the tab and loses an open sheet's text. A ticket that fails to load has no Retry. A refused move's message can sit out of view. Steps grey out with no reason.
- **Gaps.** A mechanic can't do on the phone what the web already allows (transfer, checklist edits, the known fix, the AI diagnosis, the history), and the chief's default pushes open a ticket with no buttons.

The shared app's shell is VMMS's work: a 1,888 line `App.tsx` that switches screens with a state variable, a top row of icon tabs, a header with the system name and role, and plain `Modal` sheets. `@react-navigation/native` and `native-stack` are listed in `package.json` but nothing imports them. Most of the Repairs friction comes from that frame (no stack means no back, no scroll memory, and remounts on navigation), so fixing the tab alone can't remove it.

Forces: the mock defense is Dec 5 and the final is by Dec 20; the APK on installed phones takes over the air updates only while no native package changes; VMMS pushes to this repo daily; the server already has every route the picks need except a few read only facts; the project builds UI first on the data it has (Facade, row 76).

## Options considered

The picks came from board rounds, one screen at a time, each with three or four boards of its own layout (canvas "VRMS redesign boards", pages Phone 1 to Phone 23). Only the load bearing alternatives are listed.

### Shell and navigation

- **Keep VMMS's shell, restyle Repairs only.** Smallest change and no VMMS coordination. But back, scroll memory and remounts stay broken, and Repairs looks like a different app inside the same frame.
- **Bottom labelled tabs and React Navigation at the root (picked).** Fixes the friction at its cause and matches how every modern phone app is built. Costs a shared PR on VMMS's frame and conflicts with their branches.
- **Expo Router.** File based routes on top of React Navigation. A full move of VMMS's screens into an `app/` folder is too large for a shared repo this close to the defense.

### Sheets, toasts, icons

- **Keep RN `Modal` and `Alert`.** No native packages, so updates stay over the air. But no drag to close, no keyboard handling, and system boxes break the look.
- **`@gorhom/bottom-sheet`, `sonner-native`, `lucide-react-native` (picked).** Native sheets and toasts in the boards' look. They need Reanimated and gesture handler, so a version bump and a new APK.
- **Typing moves to full screen forms (decided Dec 3, after the package gate).** On the gate APK, sheets with text fields failed on a real Android phone: the keyboard didn't push the sheet up (flaky after the fix) and covered the inputs. So every screen where you type is a full screen form with Send or Save in the top bar: Return with remarks, Turn down a transfer, Ask for a transfer (reason chips, a note required only for Other, as the server already demands), Suggest a known fix, the AI comment and rating, and Verify and close (its odometer, costs and reason fields). No swipe back, and leaving with typed text asks first. Sheets stay for tap only choices. It is the Android pattern (Gmail, Calendar, Fleetio's app). This replaces the sheet shape of Transfer X1 and Close V1 below; their content and order stay.

### Screens (picked over)

- **My tickets K6** over one long list and two search fields: tabs by what you do next (To do, Waiting, Done) keep a busy mechanic's list short. Waiting as a parcel style tracker, as delivery apps show it.
- **Ticket T2e with the H3 header** over T1 (one long page) and T3 (an AI tab): tabs keep a 20 step job scannable; H3's tracker says where the job stands in one glance (picked over H1's ring and H2's step bar).
- **Chief Q1** (a To check tab) over Q2 (one mixed "Needs you" list) and Q3 (a one at a time triage): the chief also works their own jobs, so a separate tab keeps both clear.
- **Send S2** (one issue a page) over S1 (one tall sheet) and S3 (written on each card): one field at a time fits a phone keyboard and big hands.
- **Inbox I1c with U2 and the badge** over I2 ("Needs you" first, repeats My tickets) and I3 (grouping by truck; VMMS items have no plate); U2's New section over U1 (an edge dot) and U3 (a pill in the title).
- **Profile N2b** over N1 (push first), N3 (a tidied grid) and N4 (channel tabs): a row per type with three marks fits 390 px where three switch columns didn't.
- **Transfer X1** (one sheet) over X2 (step by step) and X3 (a pushed form): three short inputs don't need more.
- **Edit steps E2** (a full screen editor, one save) over E1 (edit in place) and E3 (each change saves with Undo): one save matches the server's whole list `PUT` with `checklistVersion`, so a stale edit fails once, not per step.
- **Suggest a known fix K3b-B** (a card on the issue at the right moment, only for two reasons) over K1 (a quiet link), K2 (a guided form) and K3b-A (at send time): it asks when the knowledge is fresh, and only when it is worth an admin's time.
- **Read the known fix F1 plus F3's Safety strip** over F2 (its own page): a sheet keeps your place; safety is never behind a tap.
- **Close V1** (one sheet) over V2 (a page at a time) and V3 (a card on the review): fastest for the common Repaired close, the same shape as the web dialog.
- **Dashboard D3** (one Today list across both systems) over D1 (a Repairs card on top, my recommendation) and D2 (Repairs tiles beside VMMS's): you chose one list of what matters today, whichever system it comes from.

### Server facts

- **Compute on the phone** from cached details and attachment lists. No server change, but it costs a request per row for the thumbnail and can't see send back history or fleet wide grouping.
- **Read only fields on the existing answers (picked).** No migration and one grouped query per page.

### Hours (asked in the recheck)

- **Typed at send (kept for now)**: optional, often skipped.
- **From status times**: wall clock, counts nights and other jobs; not labour.
- **A server time log**: the proper way. You chose it as its own scope row right after this one, so this spec only leaves room on the working on bar.

## Rationale

The shell decides most of the rest. The friction list traces to screens swapped by state with no stack, so a real navigator at the root is the only fix that removes it rather than patching each symptom. The deadline argues for React Navigation over Expo Router: the packages are already listed, VMMS's screens move in as they are, and the PR stays small enough to land first and let VMMS rebase. Native sheets and toasts force the version bump. Since a bump is already needed, haptics ride on it at no extra cost.

The screen picks share one idea: show the next action, answer every tap at once, and hide what isn't needed now. Server rules decided several shapes. The checklist `PUT` takes the whole list, so E2 has one save. The close body is one request, so V1 is one sheet. The inbox's grouped view already exists, so I1c groups per ticket. Chief decisions stay online because a queued Verify or Approve that lands after someone else decided would undo a real decision, which is the case child 0001's rule exists to prevent. Facade order fits a UI row: each screen first matches its board on data the app already caches, then gets its writes, so the redesign can be shown early while the outbox work catches up.

## Industry recheck (2026-12-03)

As of my knowledge (not verified against current releases):

| Decision | What fleet and shop apps do | Ours |
|---|---|---|
| Bottom labelled tabs, a stack per tab | Fleetio Go, Samsara Driver, ServiceTitan's technician app | Holds |
| Native sheets and toasts, no system alerts | Standard in polished field apps | Holds |
| Haptics on ticks and finished actions | ServiceTitan and most Material 3 apps | Added (you said yes) |
| My tickets by next action, an active job bar | ServiceTitan's "My day" and active job bar; Fleetio Go lists work orders by status | Holds |
| Vehicle history on the job | Fleetio and Tekmetric keep history on the vehicle | Holds (spec 0036's gate) |
| Approvals in a queue | Shopmonkey and Tekmetric | Holds (Q1) |
| Offline queue, approvals online | Fleetio Go and ServiceTitan | Holds |
| Inbox grouped per job | GitHub and Linear mobile group by thread | Holds |
| Labour time clock | Tekmetric, Shopmonkey, Fleetio | Gap, its own scope row next |
| Photo markup, VIN scan | Some field apps | Left out: little use for a garage that knows its plates, and not worth the deadline risk |
