# Verify: repair finished notice · spec 0066

Tick an item only after it has been checked.

## Automated

- [x] Backend lint, typecheck, build and tests pass (dispatch: 19 tests in the VRMS spec file).
- [x] Unit tests cover: open to `CLOSED`, open to `CANCELLED`, repeat, late older update, first message already finished, second open ticket, no expected date, no affected trips.

## Local stack, 2026-12-07 (real service token through the suite gateway; made up trucks and trips, removed afterwards; checked in the notification outbox)

- [x] A truck with a trip tomorrow and an open ticket: closing the ticket gives Operations and Customer Support one "Repair finished" notice for that trip.
- [x] Cancelling a ticket gives the "Repair cancelled" wording.
- [x] The same closing update again (`duplicate: true`) adds no notice.
- [x] A late older update after the close adds no notice and does not reopen the ticket.
- [x] A trip after the previous expected return date gets no notice.
- [x] A truck with a second open ticket: the notice is not sent for trips the second ticket still flags.
- [ ] The notice shows in the Operations and Customer Support bell and links to the right page.

## Still to check

- [ ] Staging.
