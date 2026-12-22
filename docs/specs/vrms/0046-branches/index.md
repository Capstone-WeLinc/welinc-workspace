# 0046. Branches: people work in the garages they are given

**Date**: 2026-12-08
**Status**: Proposed
**Amended**: 2026-12-12: AC-29, the picker is hidden on Audit log, Analytics and Reports.
**Scope row**: [78](../../../scope/vrms/operations.md). Also finishes row 59 (its own permission key, phone pickers).

## Summary

A Chief Mechanic sees and handles only the garages an Admin gives them, usually one. The server enforces it everywhere: lists, tickets, sign off, reports, exports and notices. Admins see every garage. A mechanic can be borrowed by another garage, and a ticket can move to another garage with a reason.

For building: two new permission keys, one small table, one garage rule inside the existing permission code, a garage picker in the top bar, and a "Move to another garage" dialog. The word on screen is "garage".

## Requirements

**User stories**:
- As a Chief Mechanic, I want to see only my garage's work, so I can run my floor without the other two in the way.
- As an Admin, I want to choose which garages each Chief handles, so I can cover for a Chief who is away.
- As a Chief Mechanic, I want to borrow a mechanic from another garage, or pass a ticket to the garage that has the truck.

**Acceptance criteria**:

*Who sees what*
- **AC-1**: A person with `garages.all` (Admin by default) works in every garage. Anyone else with `ticket.view_all` is **limited**: they read the tickets of the garages they were given, plus tickets assigned to them anywhere. This covers Chief Mechanics and custom roles such as Garage supervisor and Parts clerk. Mechanics without `ticket.view_all` are unchanged.
- **AC-2**: The server applies AC-1 to every read and action in the Coverage table. A change to someone's garages counts from their next request.
- **AC-3**: A limited person uses their wider rights (sign off, assign, costs, due date, edit, unlock, outside shops, time fixes, transfers) only on tickets in their garages. On a ticket they are borrowed for, they act as a mechanic: read it, work it, tick and edit its steps, add photos. Nobody signs off a ticket they are assigned to, as today.
- **AC-4**: Admins can sign off in every garage.
- **AC-5**: A limited person who opens a ticket outside their garages gets 403 `OTHER_GARAGE` and the page says "This ticket is at Pulilan. Ask an Admin if you need it." with a link back to Repairs. A search never finds that ticket.
- **AC-6**: A limited person with no garage sees only tickets assigned to them. Dashboard and Repairs say "You have no garage yet. Ask an Admin to add one."

*Giving garages*
- **AC-7**: On the Users page, someone with `team.garages.manage` (Admin by default) ticks the **Garages they handle** for a limited person. Nobody changes their own. Covering for an absent Chief means ticking a second garage, and unticking it later.
- **AC-8**: The Users page shows each limited person's garages, and "No garage" when they have none. A line above the table counts active people with "No garage" and filters to them.
- **AC-9**: **Home garage** (spec 0040) stays a separate field: it is where a mechanic works, and it drives the pickers. It now needs `team.garages.manage` too. Changing one field never changes the other.
- **AC-10**: Both changes are recorded with who, before and after.

*Viewing one garage*
- **AC-11** (changed 2026-12-12, AC-29): The top bar has a garage picker for people with `ticket.view_all`. One garage: plain text, no menu. Several: "All my garages" (default) and each one. Admin: "All garages" (default) and each one. It is remembered per person on that device.
- **AC-12**: The picker drives the dashboard, Repairs (except the assigned to you views), History, the sidebar counts, transfer requests, referrals, expedites, and the outside shop and Team sections. It replaces the Garage filter on Repairs and History. Opening a ticket never changes it.
- **AC-13**: The counts for All open and Waiting for sign off follow the picker, and each equals its list's total. "Assigned to me" and its count show the person's repairs at every garage.
- **AC-14**: With one garage picked, rows don't repeat the garage. Otherwise each row shows it.

*Borrowing*
- **AC-15**: Every assign picker, web and phone, starts with the ticket's garage only. Typing in the picker's search also finds assignable people from other garages, and anyone assignable can be picked, on New ticket and when editing mechanics. On a ticket, a mechanic whose home garage differs from the ticket's reads "Juan dela Cruz, from Pulilan".
- **AC-16**: A garage's Team shows people whose home is there, people with no home garage, and anyone on one of its open tickets. Jobs the viewer can't read show only as a count, "1 at another garage".

*Moving a ticket*
- **AC-17**: Someone with `ticket.assign` who may act on the ticket can **Move to another garage** while it is Open, Assigned, In progress or On hold. They pick any other active garage, type a reason (5 to 500 characters), and choose "Keep the mechanics on it" (default) or "Take them off".
- **AC-18**: The move is recorded with the reason. Its assigned mechanics and the new garage's people with `ticket.assign` get a notice. Due date, hours, photos and history stay. A limited person who can no longer read it goes back to Repairs with "REP-… moved to Marikina".
- **AC-19**: New ticket fills in the truck's home garage when a truck is picked, unless the person already chose one. It stays editable. A limited person creates tickets only in their own garages.

*Notices, reports and the rest*
- **AC-20**: A notice sent by permission goes to holders with `garages.all` and to holders given that ticket's garage. Notices to assigned people are unchanged.
- **AC-21**: Reports, exports and Analytics count only tickets the person may read. Garage choices list only their garages. A scheduled report uses the subscriber's garages at send time.
- **AC-22**: Opening a ready made report from the Reports page fills in the picked garage. Saved reports and links keep their own filters. A saved report filtered to a garage the person doesn't have says "This report is for Pulilan, which isn't one of your garages."
- **AC-23**: **Truck history** (confirmed 2026-12-09): for a truck they may open, a limited person sees its repairs at every garage. Other garages' rows show no names, no costs and no ticket link.
- **AC-24**: The knowledge base stays one library for the company, and its totals count every garage. Ticket rows and links appear only for tickets the person may read.

*Rollout and phone*
- **AC-25**: The migration gives each lead (`mechanics.is_lead`) their home garage as their garage. Anyone still without one falls under AC-6 and AC-8.
- **AC-26**: Until `garages.all` has synced from welinc-auth, nobody is limited.
- **AC-27**: The phone app in use today keeps working, with the lock applied by the server. An update adds the picker for people with several garages, the picker order and the "from Pulilan" label.
- **AC-28**: The demo data shows all of it: three Chiefs with one garage each, borrowed mechanics, trucks repaired away from home, and moved tickets. No seeded sign off breaks the lock. (2026-12-11, spec 0032 AC-8c) Lent mechanics no longer get a ticket of their own: each lend adds one hand from the next garage to that garage's Assigned showcase ticket (its late job), and only one moved ticket is kept (Marikina to Pulilan, On hold); the other two moves are dropped.

- **AC-29** (added 2026-12-12): The top bar garage picker is not shown on `/audit-logs`, `/analytics` and `/reports` (each has its own garage filter: specs 0045 AC-31, 0043 AC-22, 0041 AC-50). People without `ticket.view_all` see their garage as read only text in the top bar on every page.

## Decision

**Chosen option**: Option 2: one garage rule in the permission code, switched by a permission key.

The caller's garages become part of their ability (the object that says what a person may do), so every existing check picks them up. Checks that only looked at a key also check the ticket.

**Implementation skills**: `nestjs-best-practices`, `prisma-client-api`, `prisma-cli` (`.claude/skills/`)

## Rationale

See [rationale.md](rationale.md).

## Feature design

### Data model

```prisma
// Spec 0046: the garages a limited person handles. Not the home garage (mechanics.garage_id).
model PersonGarage {
  authUserId String   @map("auth_user_id") @db.Uuid
  garageId   String   @map("garage_id") @db.Uuid
  createdAt  DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  person VrmsPerson @relation(fields: [authUserId], references: [authUserId], onDelete: Cascade)
  garage Garage     @relation(fields: [garageId], references: [id], onDelete: Cascade)

  @@id([authUserId, garageId])
  @@index([garageId])
  @@map("person_garages")
}
```

Migration `20261212000000_person_garages` creates the table, then inserts one row per `mechanics` row with `is_lead`, `is_active` and a `garage_id`, joined to `vrms_people`. If that timestamp is no longer the newest at build time, use a later one. Someone who leaves VRMS loses their rows through the cascade.

### Permission keys (welinc-auth catalog)

| Key | Label | Admin | Chief | Mechanic | Locked |
|---|---|---|---|---|---|
| `garages.all` | Work in every garage | on | off | off | Admin |
| `team.garages.manage` | Set people's garages | on | off | off | Admin |

Custom roles get no cell for a new key, so both start off for them. Moving a ticket uses `ticket.assign`; its description gains "and move a ticket to another garage". Add both keys to VRMS's `catalog.ts` too.

### The garage rule (backend)

- `GarageAccess.forPerson(sub, keys)` answers `null` (every garage) or a list of garage ids:
  - `null` when `garages.all` is held, or `hasSynced('garages.all')` is false.
  - `[]` without `ticket.view_all`.
  - Otherwise the person's `person_garages` rows, read fresh each time. A failed read fails the request, never opens it.
- `abilityFor(user, garages)` and `buildAbility(userId, keys, garages)` take that answer. The guard and `report-subscriptions.job.ts` are the only callers.
- `garagesOf(ability)` gives the list back to code that writes SQL, the way `owners` keeps the user id.
- With a list, `here = { garageId: { in: garages } }` is the condition on these `RepairTicket` actions: `verify`, `administer`, `editCosts`, `assign`, `edit`, `editDueDate`, `unlock`, `overrideStatus`, `addDocuments`, `removeAny`, `create`.
- `read`, `editChecklist` and `addFiles` get `here`, plus `mine`.
- Without `ticket.view_all` but with one of those wider keys, a person's right stays as it is today (the read check already limits them to assigned tickets).
- New ticket actions replace checks that only looked at a key: `outsource`, `outsourceCosts`, `outsourceApprove`, `manageTime`, `respond` (from `integration.respond`). Each has the same condition.
- `scopeSql` for a limited person: `(t.garage_id = ANY(garages) OR <assigned to me>)`.
- Any ticket passed to `subject()` must carry `garageId` and its assignments. A missing field denies.

### Coverage

| Area | What changes |
|---|---|
| Repairs list, History, search (words and meaning), live refresh | `readableTickets` covers them. Add `garageId` filtering to the views; the `mine`, `active`, `sentBack` and `done` views ignore it. Live signals carry only ids |
| Ticket page, timeline, files, seen marks, AI hints | `readableTickets` or the `read` check. `findOne`, `loadForEdit` and `loadForDueDate` answer `OTHER_GARAGE` (AC-5) |
| Ticket edits | Each route checks its own action on the loaded ticket, not only `read`: assign, details, issues, due date, costs, unlock, override |
| Sign off, issue reviews, fix note | `verify` now carries the garage |
| `can` flags on tickets | From the same actions, so a button never shows for a refused action |
| Outside shops | Ticket actions check `outsource*`. Directory figures and jobs count readable tickets. `holderCount` counts approvers who can act on that ticket |
| Attachments | `removeAny`, `verifier` and the outsource flags are checked against the ticket, not the type |
| Time fixes | `manageTime` on the ticket |
| Transfer requests | List by `assign` scope and `garageId`. Approve, reject and `canDecide` also need `assign` on the ticket |
| Referrals, expedites, register requests | Admin by default. A limited holder sees referrals and register requests by the truck's or request's garage, expedites by the ticket's. One with no garage needs `garages.all`. Answers check the same |
| Team roster, released tickets, a person's open tickets | AC-16. Each person gets `elsewhere`, the open tickets the caller can't read. Released tickets are limited to readable ones |
| Release all of a person's tickets | Needs `garages.all`, because it touches every garage |
| `/vrms/mechanics/available`, `/vrms/config/garages` | Unchanged: borrowing and moving need every mechanic and garage |
| Reports | `scopeSql`. Mechanic workload rows for a limited person: home garage in theirs, or an assignment in scope |
| Saved, shared and scheduled reports, exports | The viewer's or subscriber's scope at run time. Files already sent stay sent |
| Analytics (spec 0043) | `factsSql` uses `scopeSql`, AI rows included. `choices.garages` lists only theirs. By garage hides when there is one. Until 0043 replaces them, the old analytics routes need `garages.all` |
| Audit log (spec 0045) | Admin by default. For a limited holder, list, detail, choices and export add the ticket scope, and rows about no ticket are left out. Until 0045 ships, the old routes do the same. Deliveries need `garages.all` |
| Truck history | AC-23. A limited person may open a truck whose home garage is theirs, or that has a ticket they may read. Any other is 404, unless they hold `vehicle.manage` |
| Comeback links | Matching still looks at every garage. An unreadable earlier ticket shows as plain text |
| Knowledge base | AC-24. Reviewing and publishing stay company wide, including a decision that updates open tickets' steps |
| VMMS, BMS and welinc-auth service routes, background jobs | Unchanged. No message to VMMS or BMS changes |

### API

| Endpoint | Method | Inputs | Output | Auth | Errors |
|---|---|---|---|---|---|
| `/vrms/permissions/me` | GET | none | adds `garages: { all: boolean, items: {id, name}[] }` | signed in | |
| `/vrms/people/:authUserId/garages` | PUT (new) | `garageIds: uuid[]` (may be empty) | `{ garages }` | `team.garages.manage` | 400 unknown or inactive garage newly added, 403 own account, 404 |
| `/vrms/people` | GET | none | each person adds `limited`, `garages` | `team.manage` | |
| `/vrms/mechanics/:authUserId/garage` | PUT | as today | as today | `team.garages.manage` (was `team.manage`) | as today |
| `/vrms/repairs/:id/move-garage` | POST (new) | `garageId`, `reason`, `keepMechanics: boolean`, `lastUpdatedAt` | `{ id, repairNumber, garage, canOpen }` | `ticket.assign` | 400 same or inactive garage, 403, 404, 409 stale, 409 `CANT_MOVE_NOW` |
| `/vrms/nav/counts`, `/vrms/transfer-requests`, `/vrms/referrals`, `/vrms/mechanics/roster`, outside shops and expedite lists | GET | adds `garageId` (optional) | same shape | as today | a garage the caller doesn't have gives an empty result |
| `/vrms/config/vehicles` | GET | none | adds `garage: {id, name} \| null` | as today | |

Setting a person's garages sends them the existing `permissions` live message, so open tabs reload `me`.

**The move**, in one transaction: lock the ticket, check status and `lastUpdatedAt`, set `garageId`, write `GARAGE_CHANGE` with the reason as its note, then take the mechanics off if asked, then notify. Taking them off does what the mechanics edit does today: clocks stop, a waiting transfer by one of them closes, and an Assigned ticket goes back to Open. If they stay, a waiting transfer stays and the new garage decides it.

**Why not later statuses**: at an outside shop, bring the truck back first. For verification, sign off or send back first, so a move can't be used to pick who signs off.

### Notices

- `byRule` for a `permission` rule keeps holders who have `garages.all` through any role, or a `person_garages` row for the event's garage. `rolesHolding('garages.all')` gives the roles. Before the key syncs, everyone is kept.
- The garage is the ticket's. Referral, retirement and register events pass the truck's garage in a new optional `NotifyEvent.garageId`. With none, only `garages.all` holders get it.
- New type `ticket.moved_garage`: "REP-… moved to Marikina", category `REPAIR`, to `assigned` and holders of `ticket.assign`. Bell and push on, email off.

### Value sourcing

| Where | Value | Source |
|---|---|---|
| Top bar picker | choices | `me.garages.items`: active garages for Admin, else the person's rows |
| Top bar picker | remembered pick | `localStorage`, keyed by user id; an unknown or lost garage falls back to the default |
| Old link `/repairs?garage=` | picked garage | read once into the picker when allowed, then dropped from the address |
| Dashboard | tickets | the two list calls with `garageId`; "Your work" from `view=mine` |
| Users page | `limited` | holds `ticket.view_all` and not `garages.all`, from their roles |
| "from Pulilan" | home garage | `mechanics.garage_id`; `mechanics[]` on a ticket gains `homeGarage`. None set: no label |
| `OTHER_GARAGE` message | garage name | the ticket's garage, only for callers with `ticket.view_all` |
| Move dialog | garages | `/vrms/config/garages` without the ticket's own |
| Move result | `canOpen` | the `read` check on the moved ticket |
| New ticket | home garage | `garage` on `/vrms/config/vehicles` |
| Audit | garages handled | new action `PERSON_GARAGES_CHANGED`: field `person` (name), field `personGarages` (names joined, before and after) |

Spec 0045's wording table gains `PERSON_GARAGES_CHANGED` under Assignment: "Garages changed", titled "Carl Santos’s garages".

### Key invariants

- Every ticket has exactly one garage.
- A list, its count and its export use the same scope.
- No role name is checked anywhere; only keys.
- Filters narrow the scope and never widen it.

### Security model

The server decides; the picker is only a view. Nobody can give themselves a garage. A limited person can move a ticket out of their garage but can't pull one in. Names of mechanics and garages are visible to everyone in VRMS, because borrowing needs them.

### Critical test scenarios

- A Marikina Chief's list, count, search, report and export hold Marikina tickets plus their own assigned ones. Verifies **AC-1**, **AC-13**, **AC-21**.
- Route sweep: for every route with a ticket id, a Marikina Chief gets 403 or 404 on a Pulilan ticket and nothing is written. Verifies **AC-2**, **AC-3**, **AC-5**.
- A Marikina Chief borrowed on a Pulilan ticket can work it, but can't sign off, assign, move it or change its due date. Verifies **AC-3**.
- An Admin signs off a ticket whose Chief worked on it. Verifies **AC-4**.
- An Admin adds Pulilan to the Marikina Chief, then removes it: the next request follows each time. Verifies **AC-2**, **AC-7**.
- A person sets their own garages: 403. Verifies **AC-7**.
- A Chief with no garage sees only assigned tickets and the message. Verifies **AC-6**.
- Moves: kept mechanics, mechanics taken off, stale ticket, For verification, at a shop. Verifies **AC-17**, **AC-18**.
- A sign off request in Pulilan reaches Pulilan's Chief and Admins only. Verifies **AC-20**.
- A scheduled report runs after its Chief lost a garage. Verifies **AC-21**.
- With the key not synced, nobody is limited. Verifies **AC-26**.

## Build plan

Tracer Bullet: the lock works end to end first, then each part thickens it. Each slice ends with lint, build and its own unit tests green.

**Slice 1: keys and garages handled** (small)
1. welinc-auth: the two keys and the `ticket.assign` description. Satisfies **AC-1**, **AC-7**.
2. Backend: migration, VRMS catalog, `GarageAccess`, `me.garages`, the PUT route, `people` fields, the audit action. Satisfies **AC-7** to **AC-10**, **AC-25**, **AC-26**.
3. Web: Garages they handle on the Users page, the "No garage" line. Satisfies **AC-7** to **AC-9**.

**Slice 2: the lock** (large, backend; merge as one)

4. `buildAbility` with garages, the new ticket actions, `scopeSql`, `OTHER_GARAGE`. Satisfies **AC-1** to **AC-5**.
5. Every other row of the Coverage table. Satisfies **AC-2**, **AC-3**, **AC-16**, **AC-21**, **AC-23**, **AC-24**.
6. Notices by garage and `holderCount`. Satisfies **AC-20**.
7. The route sweep test, which fails when a new ticket route isn't listed in it. Satisfies **AC-2**.
8. Seed: garages for Chiefs, supervisors and parts clerks, and an Admin (not another garage's Chief) signing off a Chief's own work. Ships with the lock. Satisfies **AC-28**.

**Slice 3: the picker** (medium)

9. Backend: `garageId` on counts and lists. Satisfies **AC-12**, **AC-13**.
10. Web: picker, dashboard, Repairs, History, sidebar, Team, the no garage and other garage messages, report start. Satisfies **AC-5**, **AC-6**, **AC-11** to **AC-14**, **AC-16**, **AC-22**.

**Slice 4: borrow and move** (medium)

11. Backend: move route, `ticket.moved_garage`, `homeGarage` on mechanics, `garage` on vehicles. Satisfies **AC-15**, **AC-17** to **AC-19**.
12. Web: Move dialog in the ticket's menu, "from" labels, New ticket prefill. Satisfies **AC-15**, **AC-17** to **AC-19**.
13. Seed: borrowed mechanics, away repairs, reasons on moved tickets. Satisfies **AC-28**.

**Slice 5: phone** (medium, `welinc-mobile-vrms_vmms`)

14. Picker for several garages on To check and Team, picker order, "from" labels, the other garage message. Moving a ticket stays on the web. Satisfies **AC-15**, **AC-27**.

## Migration plan

**Strategy**: add first, then switch on.
**Phases**:
1. welinc-auth with its catalog sync, then slice 1. Once the key syncs, nothing is limited yet, because the lock arrives in slice 2.
2. Check the Users page: every Chief has a garage. Staging needs its Chiefs' home garages set (reseed or by hand) before the migration fills them in, or the garages ticked by hand after it.
3. Slice 2, then 3 to 5.

**Rollback**: turn `garages.all` on for Chief Mechanic (and any custom role) in the portal. That lifts the lock without a deploy.
**Risks**: a missed route leaks another garage's ticket, so the sweep test ships with the lock. A Chief without a garage sees an almost empty app, so phase 2 comes first.

## Consequences

**Positive**:
- Each Chief's screens, counts and notices are about their own floor.
- Access is enforced by the server, which is easy to show in a defense.

**Negative / tradeoffs**:
- A garage whose only Chief is away or worked on the ticket waits for an Admin.
- Parts clerks and Garage supervisors are limited too, so an Admin must give them garages.
- One more small query per request for limited people.
- A report can include a repair the Chief was borrowed for at another garage. The Garage filter removes it.

**Neutral**:
- Amends spec 0015 (Chief sees every garage), 0005 AC-6 (garage starts empty), 0022 (Team), 0031 and 0034 (who is told), 0036 (truck history), 0040 (the key).
- A moved ticket takes its whole history to the new garage.

## Follow-up

- [x] **Truck history (AC-23)** confirmed on 2026-12-09: other garages' rows show, without names, costs or a ticket link.
- [ ] `/vrms/permissions/me` and other replies change shape. The API docs file is not regenerated.
