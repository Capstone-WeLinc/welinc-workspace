# Verify: protective material quantity, navy delivery bar, Needs Reschedule and Job Order cards, no public tracking · spec 0065

Tick an item only after it has been checked.

## Automated, 2026-12-06

- [x] Web: `tsc` and `eslint` are clean on the changed files. `tests-unit/quantity.test.ts` (3 tests): clamp to 1..50 and whole numbers; the message at 50 and after a pushed-back typed number; no message at 1 or in between.
- [x] Booking service: `protective-materials-input.spec.ts` (9 tests): a name repeated per unit, plain names pass through, 1 and 50 accepted, quantities 0, 51, 1.5 and -2 and a line with no name rejected. All 55 booking tests pass.
- [x] `tsc` and `eslint` are clean on `Scheduling.tsx`.
- [x] `tsc` and `eslint` are clean on the Job Order page.
- [x] Gateway `routes.spec.ts` (7 tests): `/bms/public/tracking/...` no longer matches a route. Dispatch (256 tests) passes. `tsc` is clean in booking, dispatch, gateway, completion and analytics-ai.
- [x] Web CI sequence passes: `lint` (0 errors, 28 warnings that were already there), `typecheck`, `test` (25 session and 64 unit tests) and `build:prod`. Run again after the smaller stepper, the Scheduling card and the Job Order cards were made compact and Total was added for Operations, with the same results.
- [x] Backend CI passes: `typecheck`, `lint:ci`, `test` (gateway 114, booking 149, dispatch 256, completion 166, plus the analytics projection) and `build`, in all five services, and `audit:ci` (0 vulnerabilities).
- [x] Web `npm audit --omit=dev --audit-level=high` passes, and `build:prod` builds with the CI's own `VITE_*` values.
- [x] Analytics (`welinc-backend-bms-analytics-ai`) CI passes: audit (0 vulnerabilities), `prisma generate`, `typecheck`, `lint:ci`, `build`, `test:auth` (73 tests) and `test` (32 tests).

## Local, 2026-12-06

Checked in a real browser against the local stack, signed in as the seed accounts Admin (`bms.admin2`), Operations (`bms.ops2`) and Customer Support (`bms.cs2`). The wizard was driven with Unit to Unit Transfer, which needs no truck.

- [x] Scheduling, Admin and Operations: four cards in one row at 1500px (For Plotting 12, Assigned 10, Unassigned 9, Needs Reschedule 7), the fourth being Needs Reschedule.
- [x] The Needs Reschedule number equals the rows under the **Needs reschedule** filter (card 7, filter "7 of 7 items"). The three other cards and the page below are unchanged (10 + 9 + 7 = the 26 bookings listed).
- [ ] The Needs Reschedule number drops when a past unassigned booking is assigned or rescheduled, and shows 0 when none need it. Not checked: it needs the local data changed.
- [x] Job Order, Admin: Total Job Orders (701), Pending (0) and Distributed (701) show above the list; Pending filter "0 of 0 items", Distributed filter "of 701 items".
- [x] Job Order, Operations: the same three cards as Admin, Total Job Orders included (701, 0, 701), in the same places.
- [x] Job Order cards are 260px wide each (Admin and Operations), left-aligned with the page content, 16px apart (x 264, 540, 816), and at a 640px window they wrap one under another instead of stretching.
- [ ] Distributing a Job Order moves one from Pending to Distributed on both pages. Not checked: it changes data, and there are no pending Job Orders locally.
- [x] Wizard Step 2: the "Select your delivery location" bar is navy (`rgb(26, 31, 110)`) with white text, and the zone buttons below it are unchanged.
- [x] Step 3: no stepper on an unticked material. Ticking shows it between the name and the price (x 378, 472, 560) at 1, with no caption.
- [x] `+` raises the quantity; the price is unit × quantity (₱130 × 3 shows ₱390) with the caption "₱130 × 3" above 1, and no caption at 1.
- [x] `−` is dimmed at 1 and `+` at 50, and "Maximum is 50." shows at 50.
- [x] Typing 99 gives 50; typing 0 gives 1 with "Minimum is 1."; letters are ignored ("abc7x" gives 7); Enter commits the number and does not move the wizard on.
- [x] Pressing the stepper, its buttons or its number never ticks or unticks the material.
- [x] Unticking hides the stepper, and ticking again starts at 1.
- [x] The card shows no total, subtotal or item count.
- [x] The Payment step's cost summary lists "20x20x20 Box ×3 ₱390" and "Packaging Tape ×2 ₱100" with Total ₱490.
- [ ] Review step, then confirm the booking and open it: the material appears three times in its details and the amounts match. Not checked: confirming creates a booking in the local data.
- [ ] A booking made before the change still opens with the right materials.
- [x] `/bms/public/tracking/x` returns 404 through the gateway (`/bms/health` still 200). A signed-out visit to `/track/example` goes to the sign-in page and a signed-in one goes to the user's dashboard; no tracking page shows.
- [ ] The booking confirmation email still sends (or is queued) and has no tracking link. Not checked: it needs a booking made.

## On staging, after the deploy

- [ ] The same booking flow with two different materials at different quantities.
- [ ] A booking from the Wix webhook still shows its materials.
- [ ] All four BMS services start with `CUSTOMER_TRACKING_SECRET` unset.
