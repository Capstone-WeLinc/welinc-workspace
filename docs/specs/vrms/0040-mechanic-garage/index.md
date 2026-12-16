# 0040. Mechanic garage and pickers that put the matches first

**Date**: 2026-12-04
**Status**: In Progress
**Scope row**: 59. Mechanic home garage (partly: no separate permission key yet)

## Summary

Each mechanic can have a home garage. Mechanic, known fix and outside shop pickers list what fits the context first and the rest below. Nothing is hidden or blocked (user testing note: automatic dropdown filters).

## Decisions

- The garage is a real field, `mechanics.garage_id`, optional. Not guessed from ticket history.
- Sort first, never filter out: garages lend people, and no garage set must never hide a mechanic.
- Setting it uses the existing `team.manage` key. A separate "move a mechanic" key waits (scope row 59).
- The server does not enforce the garage on assignment.

## Acceptance criteria

- **AC-1**: In a "Link a known fix", "Common issue" or "Known fix" picker, once a system is chosen its fixes come first under the system's name and the rest follow under "Other systems". With no system chosen the picker is as before. In the Add issue dialog, picking a fix from another system also switches the System field.
- **AC-2**: In Send to outside shop, shops near the ticket's garage come first under "Near <garage>", the rest under "Other shops". The server marks `near` from the shop's free text address: Sta. Rosa is Laguna, Marikina is Marikina or Rizal, Pulilan is Bulacan. No address or no near shop: one plain list.
- **AC-3**: `mechanics.garage_id` is a nullable foreign key to `garages` (migration `20261207000000_mechanic_garage`). The roster sync never writes it.
- **AC-4**: Someone with `team.manage` sets or clears a mechanic's garage on the Users page. The change is recorded with who, before and after.
- **AC-5**: `GET /vrms/mechanics/available` carries the garage (id and name, or null) for every caller; load and contact details stay as limited as before.
- **AC-6**: New ticket, Assign, Reassign and both transfer dialogs list the ticket garage's mechanics first, then "Other garages"; mechanics with none show under "No garage set". The repair list's mechanic filter is searchable and follows the same order (amended 2026-12-12): with a garage picked in the top bar its mechanics come first under the garage's name, then "Other garages"; with All garages it is one A to Z list (spec 0004, AC-4).
- **AC-7**: Seeds give each seeded mechanic the garage of their crew.
- **AC-8**: The web works against a backend without these fields: the lists show as before.

## Out of scope

Phone pickers, garage based permission rules, enforcing the garage on assignment.

## Rollout

Hosted data needs a reseed or the garages entered on the Users page.
