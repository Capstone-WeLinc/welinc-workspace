# 0088: The truck list follows the selected garage

**Status:** Built and checked locally (2026-12-21, browser checks in verify.md); pushed, not yet in a pull request.

## What changes

1. **Assign window.** Admin and Operations use the same page (`pages/admin/Scheduling.tsx`), so both get this. The Vehicle list shows only available trucks that belong to the selected garage. A truck VMMMS has no garage for stays in every list. Changing the garage clears a chosen truck that belongs to another garage, and its helpers, so the crew is picked again for the new truck.
2. **Server.** Saving an assignment is refused (409 `TRUCK_GARAGE_MISMATCH`, "<plate> belongs to <garage>, not <garage>. Choose a truck from <garage>.") when the truck's VMMMS garage is not the garage chosen for the booking. The same rule applies to the save and to swapping a flagged booking's truck (against the booking's garage). It is checked once, before the save; a retry of a saved command is not checked again. Subcon has no truck, so nothing is checked.
3. **Borrowing a truck (added 2026-12-21).** The Vehicle field has a **Show trucks from other garages** checkbox, off by default. Turning it on lists every available truck, each other-garage truck labeled with its own garage. Choosing one sends `borrowFromOtherGarage: true`, and only then does the server accept a truck from another garage. Turning the checkbox off drops a chosen truck of another garage. Opening an assignment that already uses a borrowed truck turns it on.
4. **Replacement trucks.** The list of trucks that can replace a flagged booking's truck is limited to the booking's garage.

## Why

The truck list ignored the garage, so a Cavite truck could be assigned to a Marikina booking, and the server accepted it: it only checked that the garage exists.

## What does not change

- The garage list, the garage field being required, and which garages exist (they come from VMMMS).
- Truck availability rules (status, In Transit, maintenance, number coding, same slot).
- The swap of a flagged booking's truck has no borrowing: its replacement still has to belong to the booking's garage.
- Existing assignments are not touched; the rule applies when one is saved or a truck is swapped.

## Where

- Web: `src/lib/garage-match.ts` (shared rule), `pages/admin/Scheduling.tsx`. `pages/operations/OperationsScheduling.tsx` is not imported anywhere (no route uses it); it is left unchanged by this spec.
- Dispatch: `src/fleet/garage-match.ts`, `FleetService.assertTruckInGarage`, called from `validateAssignment`, `confirmAssignment` and `replaceFlaggedVehicle` in `dispatch.service.ts`.
