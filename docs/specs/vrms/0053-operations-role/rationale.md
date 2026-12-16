# 0053 rationale: Operations role

## Context

**How roles work today.** welinc-auth owns the VRMS role catalog (`prisma/catalog/vrms.ts`): three built in roles (Admin, Chief Mechanic, Mechanic), 43 permission keys in groups (Tickets split into six subgroups by suite spec 0018 and the perm sub work), and a default cell per role and key. Suite admins tune the cells on the portal Roles page and can make custom roles (code `C_…`) copied from any role. Suite spec 0024 put a ceiling on every role: Admin `locked`, Chief Mechanic `level` (anything except five Admin only keys), Mechanic `defaults` (can only lose keys), custom roles `level`. VRMS syncs the matrix every 60 seconds and checks keys, never role codes (suite spec 0018 child 0002, AC-34). The staging seed already has two custom roles (Parts clerk, Garage supervisor, VRMS spec 0032).

**What Operations means in the suite.** BMS Operations "plans trips and dispatch": they get VRMS repair updates (route 10), flag bookings affected by a repair and get expedite answers (route 12). VMMS Operations "runs maintenance planning and schedules": they confirm odometer readings and decide retirement requests. In both, Operations is the person who plans around trucks, not the person who fixes them. VRMS had `OPERATIONS` in an old enum but never in the catalog, so it has no role today.

**What the code already supports.** The catalog sync inserts a new role's cells with their defaults. The web, portal and backend read role names from the catalog and decide everything by key. The phone app's VRMS tab is limited to Mechanic and Chief Mechanic by the client's `allowedRoles`.

**The one gap.** Spec 0046 made `garages.all` (see every garage) Admin only, and spec 0024 listed it among the five Admin only keys. Anyone else who sees all tickets is limited to the garages an Admin ticks for them. Some things need `garages.all` outright: referrals and register requests with no garage, retrying failed deliveries, and notices about an event with no garage.

## Options considered

### Option 1: built in role with existing keys, `garages.all` opened under a lock (chosen)
A fourth catalog role, eleven existing keys on, `garages.all` without `adminOnly` but locked off for Chief Mechanic.
**Pros**: answers the panel with a real, named role in every picker; no new keys or migration; Operations truly sees the whole company, including referrals with no garage; Chiefs stay limited exactly as spec 0046 decided. **Cons**: touches the shared catalog and a suite spec (0024's list goes from five to four); a custom role can now hold `garages.all`.

### Option 2: built in role, but limited to ticked garages (keep `adminOnly`)
Same role, `garages.all` off; an Admin ticks every garage for each Operations user on the Users page.
**Pros**: no change to 0024. **Cons**: a manual step per person and per new garage; referrals and register requests with no garage, delivery retries and garage less notices never reach Operations, which is half of their job.

### Option 3: a seeded custom role ("Operations", `C_OPERATIONS`), like Parts clerk
**Pros**: no catalog change at all, only seed data. **Cons**: shows as a custom role (white chip, "copied from"), can be deleted in the portal, can't hold `garages.all`, and reads as a demo trick rather than a role of the system; the panel asked for a role.

### Option 4: new keys for Operations (for example `ticket.priority.edit`, `repairs.watch`)
**Pros**: finer control. **Cons**: new keys need the VRMS catalog, CASL rules and UI gates in both repos, and the existing keys already cover what Operations must do. Kept as follow up (priority only).

## Rationale

Operations is the planner's seat, so the defaults follow one question: what does a planner need to know when trucks come back, and what may they promise? They need to see every repair and its due date and hold (`ticket.view_all`, `garages.all`), the numbers (`analytics.view`, `reports.view`, `reports.export`, `mechanics.view` for workshop load), and the facts behind a ticket (`config.read`, `knowledge.view`). They answer the other systems' Operations (`integration.respond`): accepting a VMMS referral and answering a BMS expedite are coordination, not repair work. They may move a due date (`ticket.due_date.edit`), because the due date is the promise BMS plans trips from, and the same holders now hear when it slips (AC-13 ties the notice to the key, so no new notice setting is needed).

Everything that touches the work itself stays with the workshop: assignment, checklists, photos, verifying, holds and overrides. Money stays off by default because Operations plans time, not budget, and VRMS has always kept costs with Admin and Chief Mechanic. Creating tickets stays off because tickets come from the workshop desk or from a referral, which Operations already accepts. Because the ceiling is `level`, a company that wants Operations to see costs or open tickets switches it on in the portal with a note, no code.

Opening `garages.all` is the smallest change that lets Operations do the job. It is a read scope, not a management power; the dangerous keys (team, garages of people, settings, audit) stay Admin only. Locking it off for Chief Mechanic keeps spec 0046's rule intact.

The demo person sits in a new id range (1401) because 13xx is already the custom roles' range, and the role is last in the catalog order.

**Fits VRMS?** Yes. VRMS already sends repair status, expected back dates and expedite answers to BMS Operations; a VRMS Operations user is the in system side of that same flow, using pages that exist.

## Decisions to confirm

1. **Operations sees every garage** (AC-3). Recommended: yes, drop `adminOnly` from `garages.all` and lock it off for Chief Mechanic. The alternative is Option 2 (tick garages per person), which keeps 0024 as is but hides referrals and notices with no garage from them.
2. **No costs by default** (AC-2). Recommended: off, tunable in the portal. Say "on" if the company wants Operations to read repair spend in reports and on tickets.
3. **No ticket creation by default** (AC-2). Recommended: off. Say "on" if Operations should open tickets for breakdowns drivers report to them.

Defaults decided here that you can overturn: the name and description, last place in the role order, eleven keys on, `ticket.overdue` and `hold.late` going to due date editors, the demo login `vrms.ops@welinc.com` with id 1401, no phone app access.

## References

- welinc-auth `prisma/catalog/vrms.ts`, `src/auth/roles/catalog.types.ts`, `src/auth/roles/permission-plan.ts` (new role cell inserts), `prisma/seeds/clients.seed.ts` (`allowedRoles`), `prisma/seeds/people.json`, `prisma/seeds/custom-roles.seed.ts`
- welinc-backend-vrms `src/modules/notifications/notification-catalog.ts` (recipients), `notifications.service.ts` (one notice per person), `src/auth/permissions/widest-role.ts` (no role codes in code)
- Suite specs 0004 (roles per system), 0006 (seed ids), 0018 (roles and custom roles), 0024 (role ceilings)
- VRMS specs 0030 (due dates), 0032 (custom seed roles), 0046 (garages), 0047 (dashboard), 0050 (Users page)
- `docs/integration/repair-integration.md`, `docs/integration/bms-vrms-integration.md` (Operations in BMS and VMMS)
