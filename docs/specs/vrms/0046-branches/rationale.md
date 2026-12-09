# 0046. Branches: decision record

## Context

WeLinc repairs trucks at Pulilan, Marikina and Sta. Rosa. Tickets and trucks have a garage, and mechanics have a home garage (spec 0040), but nothing else follows it. Every Chief sees, signs off and gets notices for all three garages. A ticket can't change garage after it is created.

VRMS decides rights by permission key, through one ability object per request. Most ticket reads go through `readableTickets`, and reports through `scopeSql`. Some actions only check the key.

## Decisions taken

- A Chief is limited, by the server, to the garages an Admin gives them.
- When a Chief is away, an Admin adds that garage to another Chief. Admins can always sign off.
- Borrowing a mechanic means assigning them. There is no loan record.
- Admins and Chiefs move tickets, with a reason.
- The screen says "garage", as VMMS and BMS data do.

## Options considered

### Option 1: Own garage as a starting view

Everyone can still open every garage; the app starts on their own.

**Pros**: small change, and any Chief can cover at once.
**Cons**: no real access control. Not picked.

### Option 2: One garage rule in the ability, switched by a key (chosen)

**Pros**: existing checks pick it up, custom roles work, and the matrix can lift it without a deploy.
**Cons**: checks that only look at a key must be found and changed.

### Option 3: Database row level security

PostgreSQL itself hides other garages' rows.

**Pros**: a forgotten check can't leak.
**Cons**: jobs, sync and service routes need every row, Prisma needs a session setting per request, and it can't express "read but not sign off" simply.

## Rationale

Option 2 fits how VRMS already works. The main risk is a missed check, and the route sweep test answers it.

- **A key, not the Chief role**: VRMS never checks role names. It also limits Parts clerks, whose role already says "every ticket at their garage".
- **A separate table from the home garage**: a Chief covering two garages still works in one, and parts clerks have no mechanic row.
- **No garage means no tickets**: the garages are given by an Admin, so none given is none seen. The migration and the Users page line keep that from surprising anyone.
- **A borrowed Chief acts as a mechanic**: otherwise being assigned to one ticket would hand them another garage's decisions.
- **Truck history stays visible**: a mechanic fixing a comeback needs to know what another garage already did. Names and costs stay hidden. Confirmed on 2026-12-09.

## Evidence from the code (2026-12-08, `origin/development`)

- `GARAGE_CHANGE` is written only by the seed.
- These looked only at a key: outside shop actions, time fixes, transfer decisions, `removeAny` and `verifier` in attachments, the roster routes, and the old analytics routes, which have no ticket scope at all.
- Truck history opens every truck to `ticket.view_all`.
- The catalog sync leaves custom roles' cells alone, so a new key is off for them.
- The seed lets another garage's Chief sign off when a Chief worked on the ticket. The lock forbids that.
- Migration `20261211100000_audit_erasure_no_ticket` is merged, so audit rows about no ticket no longer block an erasure.

## How other products do it

- RTA Fleet360: a default facility, a switcher in the top bar, and only the facilities a user may access. https://docs.rtafleet.com/fleet360-articles-table-of-contents/home-menu-table-of-contents/working-facility-selection-option/
- UpKeep: people limited to one or several locations, notices included. https://help.onupkeep.com/en/articles/6699722-location-based-permissions-for-users-in-upkeep
- Fleetio: a person's record set limits every page, report and dashboard. https://help.fleetio.com/en_US/record-sets
- AssetWorks: a truck has an assigned shop but can be repaired at any authorized one. https://fleet.des.wa.gov/Fleet/help/fleet_equipment_rtf/fleet_equipment_locations.htm
