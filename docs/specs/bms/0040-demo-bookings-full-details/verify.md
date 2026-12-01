# Verify: Demo bookings with full booking details · spec 0040

Steps derived from [spec 0040 acceptance criteria](index.md). Ticked only where it was actually checked.

## Automated

- [x] `welinc-backend-bms`: `npm run audit:ci` (0 vulnerabilities), `typecheck`, `lint:ci`, `build` and `npm test` pass. `test/demo-contract.test.mjs` has 10 tests, 2 of them new:
  - the shares, add-on counts, amounts, `total_amount`, down payment bounds and the empty-catalog stop;
  - the balance after the down payment and the collection methods.
- [x] (AC-10) `welinc-web-bms`: `npm run typecheck`, `npm test` (49 pass) and `npm run lint` (0 errors) pass; `NewBookingWizard.tsx` has no lint warnings left
- [ ] Step 2 still fills the exact pickup and delivery addresses and the ZIP code when the barangay changes, and a typed ZIP is kept
- [ ] (AC-10) `welinc-web-bms`: `npm run build:prod` with the CI's `VITE_*` values

## Migration

- [x] (AC-11) `prisma migrate deploy` in the local booking container applied `20261202090000_card_payments_to_xendit`. The local data had no card bookings, so the update itself changed no rows there.

## Local data, after the full seed (`node welinc-backend-bms/scripts/seed-demo.mjs`)

The seed planned and inserted 1,015 bookings. It removed 147 old demo bookings and kept 3 that had been edited (DEMO-BN-0145, 0146, 0149). It assigned 948 trips and completed 928 jobs with their payments.

- [x] (AC-1) Payment methods: GCash 33.6%, COD 23.5%, Xendit 22.1%, BDO 20.5%. Only the 3 kept old bookings have none.
- [x] (AC-2) 31.9% have add-ons; every count from 1 to 5 appears (66, 64, 71, 62, 61 bookings); all names are catalog names
- [x] (AC-3) 39.1% have a down payment; none is outside 30% to 50% or off a multiple of ₱10
- [x] (AC-4) Amount = rate + add-ons + insurance + COD charge, checked for every planned booking by the contract test. `total_amount` matches, for example "₱9,670.00".
- [x] (AC-5) Insurance 20.4%, permit 15.9%, special handling 35.4%, pickup landmark 50.4%
- [x] (AC-6) Every collection is the booking's amount minus its down payment (837), or half of that for a partial payment (72); 0 differ
- [x] (AC-7) Collection methods are only GCash, Cash, Xendit and BDO; every one matches the booked method (0 mismatches); no BPI
- [x] (AC-8) The old demo rows were replaced; only the 3 edited bookings remain
- [x] (AC-9) A second full seed inserted and removed nothing in booking, dispatch and completion

## Screens

- [x] (AC-10) The New Booking wizard's payment step shows GCash, BDO, Xendit and Cash on Delivery (local web, after restarting the dev container)
- [ ] (AC-10) A booking made with BDO is saved as `BDO`, adds no charge, and shows "Booked as: BDO" on the phone
- [ ] The mobile job order shows "Booked as: GCash" (or COD / BDO / Xendit), and a down payment where there is one
- [ ] The web booking details show the add-ons, insurance and landmarks
