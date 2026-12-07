# Verify: VRMS repair integration, server side · spec 0057

Tick an item only after it has been checked.

## Automated

- [x] Backend lint, typecheck, build and tests pass (dispatch: 244 tests).

## Local stack, 2026-12-05, real service tokens through the suite gateway

- [x] Migration applied.
- [x] Route 9: a real truck lists its trips; `days=99` answers 400; no token answers 401.
- [x] Route 10: a new update 202, the same again `duplicate: true`, a changed body 409 (sent as a cancelled ticket on a made up truck, then removed).
- [x] Route 12: an unknown request 404.
- [x] Route 13 from BMS's client: a truck with no repair answers `{ repair: null }`.
- [x] Route 11 from BMS's client: VRMS answers 404 `NO_OPEN_REPAIR`.

## Web, 2026-12-05 (headless browser, with a pretend repair update, removed afterwards)

- [x] Web lint (no errors), typecheck, tests and production build pass.
- [x] Operations: the flag shows on Scheduling and Job Order, and opens the dialog.
- [x] Customer Support: the flag shows on Bookings.

## Flow 3 rehearsal, 2026-12-05 (one local stack, real VRMS ticket; databases restored afterwards)

- [x] Opening a ticket in VRMS filled the truck's status fields in BMS.
- [x] VRMS's own trips view lists the truck's two trips (route 9).
- [x] Operations: the dialog showed ticket, status, issues done, expected back and reason; the expedite request reached VRMS.
- [x] Accepting in VRMS with a new date showed the answer and new date in BMS.
- [x] Admin: Retry resent a request (its failure was set by hand in the database), the Vehicle details Repair section, and the flag on Bookings.
- [x] Expedite answer and affected trip notifications were created.

## Full flow rerun, 2026-12-05 (19 checks, all passed; databases restored afterwards)

VRMS actions went through its API, not its screens. BMS was checked in the browser.

- [x] Today's trip flagged; the 10 December trip flagged only once the expected date moved to 11 December.
- [x] Operations bell shows the affected trip and the accepted expedite.
- [x] Customer Support sees the flag and repair, without the expedite form.
- [x] With VRMS stopped, a request stays pending and is delivered after VRMS returns.
- [x] Cancelling the ticket clears the truck fields and flags, and VRMS declines the waiting request.
- [x] Found and fixed: the expedite form was hidden while VRMS was down.

## Still to check

- [ ] Flow 3 together with the VRMS group.
- [x] Closing a ticket as repaired (cancel was tested too; finishing was run live on 2026-12-07 during spec 0066).
- [ ] Staging.
