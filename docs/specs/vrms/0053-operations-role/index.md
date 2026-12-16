# 0053. Operations role: a built in VRMS role that follows repairs across every garage

**Date**: 2026-12-16
**Status**: Proposed

## Summary

VRMS gets a fourth built in role, **Operations**, for the person on the fleet side who needs to know when trucks come back. They see every repair in every garage with its due date and hold, answer VMMS referrals and BMS expedite requests, read the dashboard, analytics and reports, and hear when a repair runs late. They do no wrench work, are never assigned tickets, don't see or approve money, and change nothing in the workshop except due dates.

For building: it is a catalog change in welinc-auth (one role, its default cell on every key, and `garages.all` no longer Admin only), one recipient rule in the VRMS backend, and one demo person in the suite seed. **No new permission keys, no migration, no web or portal code.** Every page already follows keys, never role codes (suite spec 0018 child 0002, AC-34).

## Requirements

Panel ask 3 (final defense, Dec 12): "an Operations role in VRMS". BMS and VMMS already have Operations users (route 10 repair updates and route 12 expedite answers go to BMS Operations; VMMS Operations confirms odometer readings and retirement requests). VRMS is the only system without one, so the person who plans trucks has to ask a Chief Mechanic by phone when a truck is ready.

**User stories**:
- As an Operations user, I want to see every open repair in every garage with its due date, hold and status, so I can plan which trucks are back when.
- As an Operations user, I want to accept VMMS referrals and answer BMS expedite requests, so the other systems get an answer without waiting on a workshop.
- As an Operations user, I want to hear when a repair is overdue or a hold runs past its date, so I can move trips before a customer is let down.
- As a suite admin, I want Operations to be a ready role I pick when adding a person, and I want to tune it on the Roles page like Chief Mechanic.

**Acceptance criteria**:

*The role (welinc-auth catalog)*
- **AC-1**: `prisma/catalog/vrms.ts` adds the built in role `OPERATIONS`, name **Operations**, description "Follows repairs and due dates in every garage and answers VMMS and BMS", ceiling `level`, last in the role list (after Mechanic: a side role, not a step in the workshop line). `maxRolesPerUser` stays 1.
- **AC-2**: Every VRMS key gets an Operations default. On: `ticket.view`, `ticket.view_all`, `ticket.due_date.edit`, `integration.respond`, `analytics.view`, `reports.view`, `reports.export`, `config.read`, `mechanics.view`, `knowledge.view`, `garages.all`. Every other key is off (the full table is in Feature design).
- **AC-3**: `garages.all` loses `adminOnly` and gets `lockedRoles: ['ADMIN', 'CHIEF_MECHANIC']`. Admin stays always on, Chief Mechanic stays always off (as today, where `ADMIN_ONLY` blocked it), Mechanic stays blocked by its `defaults` ceiling, Operations is a normal switch, on by default. Suite spec 0024 AC-1's list of Admin only keys becomes four (`team.manage`, `team.garages.manage`, `settings.manage`, `audit.view`); the build amends 0024 with a dated note.
- **AC-4**: `npm run catalog:sync` adds the role and its cells with their defaults (existing behaviour: `cellInserts`), bumps the matrix version once, and VRMS picks up the new keys within 60 seconds. No `permission_changes` rows are written for the inserts (as for any new cell).
- **AC-5**: The portal needs no code change: Operations appears on the Roles page (a `level` role, so Admin only keys read "Admin only"), in Add a user and Give access, and in the role filter. The Roles page shows `garages.all` as "Always on" for Admin, "Always off" for Chief Mechanic, "Not part of this role" for Mechanic, and a switch for Operations and custom roles.
- **AC-6**: A custom role copied from Operations keeps `garages.all` on (it is no longer dropped by 0024 AC-5). A custom role copied from Chief Mechanic keeps it off. Existing custom roles keep their cells (they have no `garages.all` row, which reads as off).

*What an Operations user gets in VRMS (no VRMS code change, checked by test or by hand)*
- **AC-7**: Sidebar: Dashboard, Repair tickets (with Referrals under it), Repair history, Analytics, Reports, Knowledge base. No Users, Audit logs or Settings. No New repair button, no sign off count.
- **AC-8**: Dashboard: the manager board for all garages (spec 0047), with the garage picker. Repairs list, search, history and exports cover every garage (`garages.all`, spec 0046 AC-1). Truck history shows every garage's rows with names and links (they are not limited), costs hidden.
- **AC-9**: On a ticket they can read everything except costs, outside shop money and receipts (no `ticket.costs.view`, no `ticket.outsource.costs`), and can change only the due date (set by hand or back to automatic, spec 0030). Every other action is hidden in the UI and refused with 403 by the server, as for any role without the key.
- **AC-10**: They can accept or reject referrals, answer expedite requests and retry failed deliveries in every garage (`integration.respond` with `garages.all`, spec 0046 coverage table).
- **AC-11**: They are never on the mechanic roster (`ticket.assignable` off), so no picker offers them and the Users page shows them with "All garages" (spec 0050 AC-3, unlimited and off the roster).
- **AC-12**: The VRMS tab of the shared phone app stays for Mechanic and Chief Mechanic (`allowedRoles` in `clients.seed.ts` is unchanged). An Operations user who signs in there gets "This app is for Mechanic and Chief Mechanic accounts." Operations works on the web.

*Notices (VRMS backend, one rule)*
- **AC-13**: `ticket.overdue` and `hold.late` add the recipient rule `{ kind: 'permission', key: 'ticket.due_date.edit' }` ("whoever can move the date hears when it slips"). Admin and Chief Mechanic already get both through `ticket.verify` and `ticket.hold.approve`, so nothing changes for them (one notice per person, as today). Garage scope applies as for every permission rule (spec 0046 AC-20). Operations can turn the email off in their notice preferences like anyone else.
- **AC-14**: Referral, expedite and retirement notices reach Operations through `integration.respond`, unchanged.

*Demo person (suite seed)*
- **AC-15**: `people.json` (welinc-auth, version bumped) adds one active office person: id `00000000-0000-4000-8000-000000001401`, `vrms.ops@welinc.com`, a Full name picked while building (unique in the file), password group `ops` (`ops1234`), contact `+639171401001`, role VRMS `OPERATIONS`. VRMS's copy of people.json is updated in the same build (`seed:check` passes).
- **AC-16**: The id range **1401 to 1499: VRMS Operations** is added to suite spec 0006's range table and `docs/integration/seed-accounts.md` gets the row. The staging reseed (`scripts/seed-demo.sh staging`) makes the login; only the lead runs it.
- **AC-17**: Docs: `docs/context/vrms/roles-and-users.md` gets an Operations row and drops the stale enum line (`CUSTOMER_SUPPORT, OPERATIONS` with no permissions).

## Decision

**Chosen option**: Option 1: a built in role in the catalog, using only existing keys, with `garages.all` opened to non admin roles under a lock for Chief Mechanic.

**Implementation skills**: `nestjs-best-practices` · `prisma-cli` (catalog sync dry run) (all in `.claude/skills/`)

## Rationale

See [rationale.md](rationale.md).

## Feature design

### Operations defaults (AC-2)

| Subgroup | Key | Operations |
|---|---|---|
| Daily work | `ticket.view` | on |
| | `ticket.assignable`, `ticket.work`, `ticket.checklist.edit`, `ticket.files.add`, `ai.use` | off |
| Assigning and planning | `ticket.view_all`, `ticket.due_date.edit`, `integration.respond` | on |
| | `ticket.create`, `ticket.edit`, `ticket.assign` | off |
| Costs and documents | `ticket.costs.view`, `ticket.costs.edit`, `ticket.documents.add` | off |
| Outside shops | `ticket.outsource`, `ticket.outsource.costs` | off |
| Checking work | `ticket.verify`, `ticket.hold.approve`, `ticket.time.manage`, `ticket.files.remove_any` | off |
| Overrides and approvals | all four | off |
| Records | `analytics.view`, `reports.view`, `reports.export`, `config.read`, `mechanics.view` | on |
| | `audit.view` (Admin only), `reports.manage`, `reports.labour.view`, `vehicle.manage` | off |
| Knowledge | `knowledge.view` | on |
| | `knowledge.suggest`, `knowledge.edit`, `knowledge.publish` | off |
| Admin | `garages.all` | on |
| | `team.manage`, `team.garages.manage`, `settings.manage` (Admin only), `lookups.manage` | off |

Eleven keys on. Since its ceiling is `level`, a suite admin can later turn on anything except the four Admin only keys (for example `ticket.costs.view` or `ticket.create`), with a note, as for Chief Mechanic.

### Catalog code shape

`defaults(admin, chief, mechanic)` becomes `defaults(admin, chief, mechanic, operations)` and every call gets its fourth value from the table. `garages.all`:

```ts
{
  key: 'garages.all',
  // ...label and description unchanged
  defaults: defaults(true, false, false, true),
  // Spec 0053, AC-3: Admin always on, Chief always off; Operations and custom roles may hold it
  lockedRoles: ['ADMIN', 'CHIEF_MECHANIC'],
}
```

The comment above `permissions` ("Admin on and the other roles off unless its spec says otherwise") stays true; new keys after this spec need an Operations value too.

### What changes where

| Repo | Change |
|---|---|
| welinc-auth | `prisma/catalog/vrms.ts` (role, fourth default, `garages.all`); `people.json` (one person, version); catalog and ceiling tests that list VRMS roles or the five Admin only keys (`catalog.spec.ts`, `role-ceilings-migration.db-spec.ts` keeps its migration time snapshot) |
| welinc-backend-vrms | `notification-catalog.ts` two recipient lists (AC-13) and its test; `prisma/seeds/people.json` copy; `built-in-roles.testing.ts` already lists `OPERATIONS` |
| welinc-web-vrms, welinc-web-portal | none (checked by hand after the sync, AC-7 to AC-11) |
| workspace docs | spec 0006 range row, `seed-accounts.md`, `roles-and-users.md`, spec 0024 dated note |

### Security

- No new power: Operations holds only keys that already exist and are already checked on the server. The only widened rule is that `garages.all` may be held by a non admin role. It is a read scope (which garages), not a management power; Chief Mechanic stays locked off so spec 0046's "Chiefs answer for their garages" holds.
- Money stays with Admin and Chief Mechanic by default. Mechanics are untouched (their ceiling is `defaults`).
- A custom role can now hold `garages.all`. That is a deliberate suite admin choice with a note, logged in `permission_changes`.

### Critical test scenarios

- welinc-auth unit: the catalog loads with four VRMS roles; `role-ceiling` blocks `garages.all` as `LOCKED` for Admin and Chief, `NOT_IN_ROLE` for Mechanic, free for Operations and custom roles; the sync dry run on a copy of today's catalog lists one role added and its cells inserted and no ceiling turn offs. Verifies **AC-1** to **AC-4**, **AC-6**.
- welinc-auth unit: `POST /auth/admin/roles/VRMS` copying from Operations keeps `garages.all` on and `dropped` is empty. Verifies **AC-6**.
- welinc-auth unit: `seed:check` and the manifest checks pass with the new person. Verifies **AC-15**.
- Backend unit: `ticket.overdue` and `hold.late` reach a holder of only `ticket.due_date.edit` in the ticket's garage, and an Admin still gets one notice, not two. Verifies **AC-13**.
- Manual, local stack (no Playwright until lock in): sign in as `vrms.ops@welinc.com`, walk the sidebar pages, open a ticket in each garage, change a due date, accept a referral, and see a 403 on a cost read. Verifies **AC-7** to **AC-12**.

## Build plan

All of it fits before Dec 22 (about half a day for one builder). Order: welinc-auth first, then the backend, then the reseed.

1. **welinc-auth** (branch `feat/vrms-operations-role`): catalog role and defaults, `garages.all` lock, tests, `people.json`. PR into `development`. Satisfies **AC-1** to **AC-6**, **AC-15**.
2. **welinc-backend-vrms** (branch `feat/operations-notices`): the two recipient rules with a test, the people.json copy. Can be built in parallel with step 1; merge after it. Satisfies **AC-13**, **AC-14**, **AC-15**.
3. **Workspace docs** (in the build's workspace PR): spec 0006 row, `seed-accounts.md`, `roles-and-users.md`, spec 0024 note. Satisfies **AC-16**, **AC-17**.
4. **Local check**, in a local stack turn: `catalog:sync`, seed, the manual walk. Satisfies **AC-7** to **AC-12**.
5. **Staging** (lead): deploy both, then `seed-demo.sh staging --confirm`. Not within 2 hours of the integration defense.

## Consequences

- Operations sees every garage by default, so overdue and late hold notices come from all three garages. With the seed's overdue tickets the bell will be busy on staging; that is the honest picture of the demo data.
- "Admin only" now means four keys, not five. A future spec that wants a key held only by Admin and Operations can follow the same pattern (drop `adminOnly`, lock the roles that must not hold it).
- A role named Operations made as a custom role on staging before this ships would show next to the built in one. The catalog sync does not check names against custom roles; check the Roles page on staging before the deploy.
- VMMS and BMS copies of people.json fall one version behind. Nothing breaks: their seeds read only their own system's roles, and the new person holds none.

## Follow-up

- If Operations should raise priority (an internal expedite), split `ticket.edit` so priority has its own key, instead of handing out the whole edit.
- A "Trucks back this week" view (expected back dates across garages) would suit Operations; the dashboard's due list covers it for now.

## Needs VMMS/BMS

Nothing they must act on. Optional, ready to send:

> VRMS adds one seed login (vrms.ops@welinc.com, VRMS Operations) to people.json. Nothing in your seed changes. Copy welinc-auth/prisma/seeds/people.json over yours when convenient so `seed:check` passes.
