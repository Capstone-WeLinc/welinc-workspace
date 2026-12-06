# Verify: post-service booking load · spec 0063

Tick an item only after it has been checked.

## Automated, 2026-12-06

- [x] New tests (`booking-client-0063.spec.ts`): 7,485 ids go as 15 batches with never more than 3 at once, the answers keep their order, and a 500 with a JSON message, a 502 with plain text and a 500 with no body each give the expected error text.
- [x] Backend CI sequence passes: `lint:ci`, `typecheck`, `build` and `test` (all five services; completion 166 tests).
- [x] The existing completion client tests (`clients-0038.spec.ts`) still pass.

## Local

- [x] `GET /post-service/page?rules=admin` answers 200 with the local data before the change (691 submitted records).
- [x] The same call after the change answers 200 with the same page (checked in the browser on the Admin Post-Service page).

## On staging, after the deploy

- [ ] Reload CS Post-Service 5 times: no red error.
- [ ] The first load takes under about 3 seconds (it was 2 to 4 seconds, once 51).
- [ ] If an error still shows, its text now includes booking's reason; send that text.
- [ ] A report submitted from the mobile app appears under Pending Review once it is not yet finalized.
