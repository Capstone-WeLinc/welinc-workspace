# Verify

Checked on 2026-12-21: web typecheck, lint (0 errors) and 33 tests; dispatch type check, lint and 416 jest tests (and 44 contract tests earlier the same day). New tests cover the shared rule (web and dispatch), the server refusing a mismatch before anything is written, and the server accepting a borrowed truck only with the flag.


Browser checks on 2026-12-21, signed in as the Operations account (`bms.ops@`) on the local stack, booking BN-20261220-00001 (service date Dec 21, 2026). The Operations route runs `pages/admin/Scheduling.tsx`, the same page Admin uses.

- [x] Assign window: with a garage picked, the Vehicle list shows only that garage's available trucks: Marikina 13, Pulilan 4, Sta. Rosa 8 (no garage picked: all 25).
- [x] Pick a truck, then change the garage to another one: the truck clears ("Vehicle is required." appears) and the "Required helpers" note goes.
- [x] "Show trucks from other garages" is off when the window opens (`aria-checked=false`). Turning it on lists 25 trucks, the 12 from Pulilan and Sta. Rosa labeled with their garage ("... · Pulilan"), the 13 Marikina trucks unlabeled. Choosing a Pulilan truck under Marikina keeps it, and changing the garage with the checkbox on keeps the truck.
- [x] Turning it off again clears a chosen truck of another garage.
- [x] Saving with a borrowed truck works: a Pulilan truck (DFL 7790) saved for the Marikina booking with `borrowFromOtherGarage: true` returned 200 and the booking is Assigned. This changed that local booking (now Assigned, truck DFL 7790, garage Marikina).
- [x] Reopening that assignment (Row actions, Edit) shows the checkbox on, with DFL 7790 still selected under Marikina.
- [x] Sending a truck of another garage straight to the API without the flag is refused: `409 TRUCK_GARAGE_MISMATCH`, "DFL 7790 belongs to Pulilan, not Marikina. Choose a truck from Marikina."
- [ ] Swapping a flagged booking's truck lists only trucks of the booking's garage. Not tried in the browser: Edit is disabled on every flagged booking here (their service dates have passed). The rule is covered by a jest test (the swap is refused when the truck is from another garage and is checked against the booking's garage).
- [ ] Subcon assignment still saves without a truck or garage. Not tried: every unassigned booking here has a past service date, so Assign is disabled. The server skips the garage check for Subcon (`!subcon`), and the form code is unchanged for it.
