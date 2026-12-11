# Verify: Customer Service verifies and finalizes post-service records · spec 0039

Steps derived from [spec 0039 acceptance criteria](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `welinc-backend-bms`: `npm test` (completion 148, booking 128 and the other services), `typecheck`, `lint:ci` and `build` pass
- [x] (AC-1) Unit tests: a driver submission without an issue gives `Pending Review`, with an issue `Issue Reported`; `finalized` stays false; a resubmission before finalizing is accepted
- [x] (AC-3) Unit tests: a CS save never finalizes, follows the issue checkbox, and ignores a sent `postServiceStatus: 'Finalized'`
- [x] (AC-4) Unit tests: finalize sets `finalized`, `finalizedBy`, `finalizedAt`; the status becomes `Completed`, or stays `Issue Reported`; a missing or draft record is refused
- [x] (AC-5) Unit test: the edit and finalize routes carry only `CUSTOMER_SUPPORT`; list, page and record carry Admin, CS and Operations; the driver routes only `DRIVER`
- [ ] (AC-5) Over HTTP with real sign-ins: Admin and Operations get 403 on edit and finalize
- [x] (AC-6) Unit tests: after finalizing, a second finalize, a CS edit and a driver submission each get 409 `POST_SERVICE_FINALIZED` and change nothing
- [x] (AC-7) Unit test: finalize with an old `version` gets 409 `POST_SERVICE_CHANGED` with `current`
- [x] (AC-8) Unit tests: `GET /post-service/page` tabs and counts are All, Pending Review, Completed, Issue Reported for both pages; a finalized issue stays under Issue Reported; `tab=Finalized` is refused
- [x] (AC-10) Unit tests: catalog prices, "20×20×20 Box" matches "20x20x20 Box", an unknown name gives 400, a saved price survives a catalog change without reading the catalog again
- [x] (AC-10, AC-11) Unit tests: repeated catalog names aggregate into a quantity, and price × quantity calculates the add-on and booking totals in cents
- [x] (AC-10) Locally, booking's `GET /internal/booking/protective-materials` answers the five catalog items with their prices
- [x] (AC-11, AC-12) Unit tests: no draft and no collection before finalizing; with ₱3,000 + ₱530 add-ons − ₱1,000 down payment the draft is ₱2,530 for the finalizing CS user only, with the driver's method; ₱2,530.01 is refused
- [x] (AC-15) The migration on the local database: 928 seeded records, all `Finalized`, became finalized and Completed; the one CS-saved record (DEMO-BN-0149) became Pending Review with `finalizedBy` cleared
- [x] (AC-15) The backfill priced the one local record saved before this change (DEMO-BN-0149: 20x20x20 Box ₱130 + Cling Wrap ₱400 = ₱530); its `updated_at` is unchanged
- [x] (AC-16) After re-seeding the last two days' 5 unpaid demo jobs locally, they are open in Pending Review with the driver's reported method and no collections
- [x] `welinc-web-bms`: `npm run typecheck`, `npm test` (49 pass), `npm run lint` (0 errors) pass
- [x] `welinc-mobile-bms`: `npx tsc --noEmit` and `npx expo export --platform android` pass
- [x] Quantity implementation: focused backend tests (48 passed), backend/mobile/web typechecks, Android export, web tests (89 passed), targeted CS-page lint (0 errors; 2 fast-refresh warnings at existing exports), and web build with local development URL placeholders

## Web / manual

- [ ] (AC-3, AC-4, AC-9) CS: Review and finalize shows the driver's report (submitted time, booked and reported method, add-ons payment, add-ons with prices), the total with add-ons, down payment and remaining balance; Save keeps the status; Finalize asks for confirmation and then shows Completed (or Issue Reported)
- [ ] (AC-9, AC-10, AC-11) CS: the driver report and add-on picker show saved quantities and line totals; plus/minus updates the selected add-ons total and remaining balance; saving preserves the chosen quantities
- [ ] (AC-6) CS: a finalized record has View only
- [ ] (AC-7) CS: finalizing after the driver resubmitted shows "changed" and reloads the list
- [ ] (AC-5) Admin: no edit or finalize; View shows the same record view; exports work
- [ ] (AC-8) Both pages: tabs and cards show All / Pending Review / Completed / Issue Reported
- [ ] (AC-12) Daily Sales shows a booking only after finalizing, for the full amount with add-ons

## Mobile / manual

- [ ] (AC-13) The add-on list shows the catalog names, prices and quantity controls; changing quantities updates the total correctly and still shows offline after one sync
- [ ] (AC-1) A submission shows as Pending Review on the CS page; with Issue Reported ticked, as Issue Reported
- [ ] (AC-6) After CS finalizes, the card says "Finalized" and the form opens read-only with "This record is finalized and can no longer be changed."
- [ ] (AC-14) A booking without a requested payment method shows no "Booked as" hint
- [ ] Running the app shows no yellow warnings when offline or when a refresh fails
