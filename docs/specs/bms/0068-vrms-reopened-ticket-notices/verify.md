# Verify

- [x] Unit tests in `vrms.spec.ts` (21 pass): `reopened`, and the key helpers.
- [x] Real service against the local dispatch database, ticket opened, closed, reopened, closed again: statuses, truck details, trip flags, and distinct keys (`...`, `:v2`, `:reopened-v3`, `:v4`).
- [x] Real VRMS Admin reopen (2026-12-07): ticket REP-20261112-ZM3B put from Closed to In progress with the status override on a truck temporarily linked to a made-up VMMMS id. VRMS sent BMS a repair update (delivery SENT, 202); BMS stored it and filled the truck's repair reason. Closing it again was stored as version 2 and cleared the details. Test rows were removed and the link undone.
- [ ] The bell notice itself on screen after a reopen (the test used a made-up booking, so the booking service had nothing to show it on).
- [ ] Staging.

- [x] Second live check (2026-12-07): a truck with real BMS trips linked to its real VMMMS truck, its open ticket moved from For verification to In progress with a future due date. VRMS sent BMS the updates (202), and BMS gave Operations and Customer Support an "Affected by repair" notice for each of the 3 real trips up to the expected return, none for the later one. VMMMS refused its own copy of the event (409), so the truck stayed Available there.

Note: the test tickets were put back and the test rows removed from BMS and VRMS. VRMS's audit log is append-only, so about nine test entries (status overrides, one due-date change and the undo moves) remain on the two tickets.
