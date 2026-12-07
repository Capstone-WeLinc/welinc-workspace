# Verify

- [x] Unit tests in `vrms.spec.ts` (21 pass): `reopened`, and the key helpers.
- [x] Real service against the local dispatch database, ticket opened, closed, reopened, closed again: statuses, truck details, trip flags, and distinct keys (`...`, `:v2`, `:reopened-v3`, `:v4`).
- [x] Real VRMS Admin reopen (2026-12-07): ticket REP-20261112-ZM3B put from Closed to In progress with the status override on a truck temporarily linked to a made-up VMMS id. VRMS sent BMS a repair update (delivery SENT, 202); BMS stored it and filled the truck's repair reason. Closing it again was stored as version 2 and cleared the details. Test rows were removed and the link undone.
- [ ] The bell notice itself on screen after a reopen (the test used a made-up booking, so the booking service had nothing to show it on).
- [ ] Staging.

Note: the VRMS ticket now has two extra status overrides in its history.
