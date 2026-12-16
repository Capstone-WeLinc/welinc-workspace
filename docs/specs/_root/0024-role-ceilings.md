# 0024. Role ceilings: editable roles that can't exceed their level

**Date**: 2026-12-10
**Status**: Accepted (built 2026-12-10)

## Summary

Roles stay editable in the portal, but each one now has a ceiling (the most it may ever hold). The Admin role can't be changed at all. Chief Mechanic can gain anything except five Admin only permissions. Mechanic can only lose permissions, never gain them. A custom role can hold anything except the Admin only five. The ceilings live in the welinc-auth catalog, so only a pull request can change them, and the server refuses any change above a ceiling.

## Context

Spec 0018 gave the portal a Roles page: built in roles can't be renamed or deleted, a few cells are locked to their default (`lockedRoles`), every other switch is editable, and custom roles (copied from any role) may hold any key, even `team.manage` and `settings.manage`, with only a warning. Nothing stops a Mechanic being switched on for costs or settings, or a custom role quietly becoming a second Admin.

Two rules came from the team: mechanics never see money, and the role that runs the system must never be weakened. Today both depend on whoever edits the Roles page. Fleet tools handle this with fixed admin roles (Fleetio: Owner and Administrator can't be modified) or fully fixed built in roles with Duplicate to customize (Samsara).

## Requirements

**User stories**:
- As a suite admin, I want to tune Chief Mechanic and Mechanic in the portal without being able to push them past their level, so that a mistake can't give a mechanic admin power or money.
- As a suite admin, I want custom roles for special jobs (a lead mechanic) that can never become a second Admin.

**Acceptance criteria**:
- **AC-1**: The catalog marks a permission `adminOnly: true`. For VRMS exactly these five: `team.manage`, `garages.all`, `team.garages.manage`, `settings.manage`, `audit.view`. The sync stores it on `system_permissions.admin_only`.
- **AC-2**: Each built in role of a system with permissions has a `ceiling` in the catalog: `locked` (every cell always equals its default), `level` (may hold any key that isn't `adminOnly`), or `defaults` (may hold only keys whose catalog default is on for it). VRMS: Admin `locked`, Chief Mechanic `level`, Mechanic `defaults`. The field is optional in the type: it defaults to `locked` for the `isSystemAdmin` role and `level` for the others. The sync stores it on `system_roles.ceiling` and, for a system with permissions only, refuses a catalog where the `isSystemAdmin` role isn't `locked` or where a non admin role's default turns on an `adminOnly` key.
- **AC-3**: A custom role's ceiling is always `level`, whatever role it was copied from (stored on its row when it is made).
- **AC-4**: `PATCH /auth/admin/permissions/:system` checks every change before saving, in this order: `UNKNOWN_ROLE`, `UNKNOWN_PERMISSION`, then 409 `LOCKED_CELL` (a `locked` role or a `lockedRoles` cell, any direction), then 409 `ABOVE_ROLE_LEVEL` (a real off to on change above the role's ceiling; sending `allowed: true` for a cell already on is a no op, as today). Any failure refuses the whole request with nothing saved; the error's `details.cells` lists every failing `{ role, key }` and the message names the first: "[Role name] can't have [label]." Turning a cell off is allowed on any role that isn't `locked`, and still needs a note (`NOTE_REQUIRED`, as today). Custom roles are checked with their stored `level` ceiling.
- **AC-5**: Making a custom role (`POST /auth/admin/roles/:system`) copies the source's cells but saves every `adminOnly` key as off (its change row `before: null, after: false`). The answer adds `dropped: key[]` beside `{ role, cells, version }`.
- **AC-6**: On deploy, the sync turns off every cell above its role's ceiling: built in roles (Admin: every cell reset to its default, not only `lockedRoles` cells) and custom roles, live or archived. This changes 0018 AC-30 for turn offs only: the sync still never adds or resets a custom cell otherwise. One `permission_changes` row per cell (actor "Catalog sync", note "Above its level, turned off"), one cell never logged twice, the dry run lists every turn off, and the matrix version is bumped by the sync's existing bump so VRMS reloads permissions. The sync sends no alert (as today).
- **AC-7**: `GET /auth/admin/roles/:system` adds `ceiling` to each `roles[]` entry, `adminOnly` to each permission, `adminOnlyHeld` (count of `adminOnly` keys on) to each role, and `blocked: { [roleCode]: 'ALL_LOCKED' | { [key]: 'LOCKED' | 'ADMIN_ONLY' | 'NOT_IN_ROLE' } }` for every cell the role can't change or turn on. The portal reads these, never works the rule out itself.
- **AC-8**: In the portal, a blocked cell shows its value as text instead of a switch: "Admin only" for `ADMIN_ONLY`, "Not part of this role" with "Make a custom role for this" for `NOT_IN_ROLE`, and today's "Always on" or "Always off" for `LOCKED`. A blocked cell that is still on (before the first sync) reads "On, will be turned off". The Admin role page (`ALL_LOCKED`) shows no switches, hides Reset to defaults, and shows one line: "The Admin role can't be changed. Make a copy to start a custom role." On other roles, Reset to defaults skips blocked cells; after a reload, a draft drops changes to cells that are now blocked (as it does for locked cells today); a 409 `ABOVE_ROLE_LEVEL` shows its message in the review dialog. Blocked cells are skipped by a group or subgroup switch, and its heading says "N locked" or "All locked" beside the name (amended 2026-12-12).
- **AC-9**: The New role dialog, copying from a role with `adminOnlyHeld` above 0, says "[N] Admin only permissions won't be copied." The 0018 warning ("can manage the team and change settings", `RoleReviewDialog.tsx`) is removed, since a custom role can no longer hold those keys.
- **AC-10**: VRMS changes nothing: it keeps reading keys from the token and `/auth/me`. A permission removed by AC-6 is gone at the next permissions refresh. Temporary access and role assignment don't touch cells, so they are unaffected.
- **AC-11**: Systems without permissions (VMMS, BMS today) see no change: no `ceiling` in their catalog files, `ceiling` stays null on their rows, no validation runs for them.

## Options considered

### Option 1: Built in roles fully read only, copy to customize (Samsara)
**Pros**: every built in role always matches its spec. **Cons**: every small tune (like this week's Chief toggles) needs a custom role or a code change.

### Option 2: Only Admin fixed, others free (Fleetio)
**Pros**: simple. **Cons**: a Mechanic can still be switched on for money or settings.

### Option 3: Editable roles under a ceiling (chosen)
**Pros**: keeps portal tuning, makes the two team rules impossible to break, one rule covers custom roles too. **Cons**: one more concept on the Roles page; the catalog carries ceilings.

## Decision

**Chosen option**: Option 3: editable roles under a ceiling, with the Admin role locked and five Admin only keys.

## Rationale

The risks are a Mechanic gaining money or admin power and the Admin role being weakened. A ceiling on Mechanic (its defaults) and a locked Admin stop both, while Chief stays tunable. Custom roles get the same `level` ceiling as Chief whatever they copy, so a lead mechanic role is possible (a suite admin's deliberate choice) but a second Admin is not. Keeping ceilings in the catalog means only a reviewed pull request can raise one; the portal and the server both read them, and only the server decides.

## Feature design

**Data model** (welinc-auth, one migration `role_ceilings`):
- `system_permissions.admin_only boolean NOT NULL DEFAULT false`, written only by the sync.
- `system_roles.ceiling varchar(10) NULL`, CHECK in (`locked`, `level`, `defaults`). The migration fills it for systems with permissions (VRMS: `ADMIN` `locked`, `CHIEF_MECHANIC` `level`, `MECHANIC` `defaults`, every custom row `level`), then adds CHECK `NOT is_system_admin OR ceiling IS NULL OR ceiling = 'locked'`. So the PATCH enforces ceilings from the moment the migration runs, before the first sync. Null for VMMS and BMS.
- Catalog types: `PermissionDefinition.adminOnly?: boolean`, `RoleDefinition.ceiling?: 'locked' | 'level' | 'defaults'` (default as AC-2).

**Sync plan** (`permission-plan.ts`, `catalog-plan.ts`, `catalog-sync.ts`): `RoleRow`, `sameRole` and the role upsert carry `ceiling`; the permission upsert carries `admin_only`. The plan computes turn offs from the catalog file (ceilings and defaults of built in roles) and the stored `level` of custom roles, before any write, into a new `ceilingOffs: CellRow[]` with its own `CellChange.note`. `ceilingOffs` counts toward the version bump and appears in `describePermissionPlan`. A cell already reset by a `lockedRoles` reset is not repeated.

**Out of scope writers**: `prisma/permissions-import.ts` (the one off VRMS import, refused once edits exist) is not run again; the sync's new key inserts use catalog defaults, which AC-2 keeps within ceilings; custom roles get no row for a new key (read as off).

**The rule** (one function in welinc-auth, `role-ceiling.ts`, used by the PATCH check, the copy, the sync and the `blocked` map):
- `locked` role: every cell blocked `LOCKED`.
- `lockedRoles` cell (kept from 0018): blocked `LOCKED`.
- `adminOnly` key on a non `locked` role: blocked `ADMIN_ONLY` (can't be on).
- `defaults` role, key default off: blocked `NOT_IN_ROLE` (can't be on). Key default on: may be switched off and back on.
- Otherwise free.

**API surface** (changes only; guards as spec 0018):
| Endpoint | Method | Change | New errors |
|---|---|---|---|
| `/auth/admin/roles/:system` | GET | adds `roles[].ceiling`, `roles[].adminOnlyHeld`, `groups[].permissions[].adminOnly`, `blocked` | none |
| `/auth/admin/permissions/:system` | PATCH | ceiling check before saving (AC-4 order), whole request refused | 409 `ABOVE_ROLE_LEVEL` with `details.cells` |
| `/auth/admin/roles/:system` | POST | saves `adminOnly` cells off on the copy | answer adds `dropped` |

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| Blocked cell text | reason per cell | `blocked` from the GET, built by `role-ceiling.ts` |
| "On, will be turned off" | cell on and blocked | `cells` plus `blocked` |
| Copy note count | N | the source role's `adminOnlyHeld` |
| 409 message | role name, label | `system_roles.name`, `system_permissions.label` |
| Sync turn offs | which cells | `role-ceiling.ts` over live `role_permissions` |
| History line | actor, note | "Catalog sync", "Above its level, turned off" |

**Key invariants**: no cell is ever on above its role's ceiling (enforced by the PATCH, the copy and the sync); the `isSystemAdmin` role is always `locked`; only the catalog sets `adminOnly` and built in ceilings.

**Security model**: unchanged from 0018 (suite admins change roles). The ceiling is enforced on the server; the portal display is a convenience.

**Critical test scenarios**:
- Chief switched on for `ticket.create`: saved. Chief switched on for `settings.manage`: 409 `ABOVE_ROLE_LEVEL`, verifies **AC-2**, **AC-4**.
- Mechanic switched on for `ticket.costs.view`: 409; Mechanic `ai.use` off then on: saved, verifies **AC-2**, **AC-4**.
- Any change to an Admin cell: 409 `LOCKED_CELL`, verifies **AC-4**.
- Copy from Admin: no `adminOnly` cell on the new role, `dropped` lists them, verifies **AC-5**.
- Sync over a matrix with Mechanic costs on and a custom role with `audit.view`: both off, two history rows, version bumped, verifies **AC-6**.
- Portal: Admin page has no switches; Mechanic's costs row reads "Not part of this role", verifies **AC-7**, **AC-8**.

## Build plan

1. welinc-auth: catalog types (`catalog.types.ts`), VRMS catalog (`adminOnly` on five keys, `ceiling` on three roles), sync validation, migration `role_ceilings` (columns, backfill, CHECK), `role-ceiling.ts` with unit tests. Satisfies **AC-1**, **AC-2**, **AC-3**, **AC-11**.
2. welinc-auth: sync plan (`permission-plan.ts`, `catalog-plan.ts`, `catalog-sync.ts`: ceiling on role rows, `ceilingOffs`, notes, dry run), PATCH check (`matrix.service.ts`), copy (`custom-roles.service.ts`), GET fields (`roles-admin.service.ts`). Satisfies **AC-4** to **AC-7**, **AC-10**.
3. welinc-web-portal: blocked cell text, Admin page line and hidden Reset, Reset skipping blocked cells, draft recheck after reload, the 409 message, New role dialog note, remove the 0018 warning, tests. Satisfies **AC-8**, **AC-9**.
4. Contract 0001 minor version Changes line (new fields, new 409). Note in spec 0018: custom role powers and AC-30 changed by this spec.

## Consequences

**Positive**: the money rule and the Admin role can't be broken from the portal; custom roles stay useful without becoming a second Admin.

**Negative / tradeoffs**: giving a Mechanic anything new needs a custom role; raising a ceiling needs a pull request; the first deploy may silently turn off cells someone set by hand (logged in History).

**Neutral**: `lockedRoles` stays for single cell locks; the Admin role's `lockedRoles` entries become redundant but harmless.

## Follow-up

- [ ] Read the sync's dry run on staging before the apply
- [ ] Check staging after deploy: which cells AC-6 turned off (role History tabs).
