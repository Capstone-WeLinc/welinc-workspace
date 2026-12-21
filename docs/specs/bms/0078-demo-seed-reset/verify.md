# 0078: Verify

## Checked on 2026-12-11

On throwaway databases with real BMS services and stand-in Auth, VMMMS and VRMS (`test/demo-seed.integration.cjs`, five trucks):

- [x] Reset refuses on production and changes nothing.
- [x] Reset empties bookings, keeps price lists, and keeps only the `people.json` drivers.
- [x] Reset then seed fills every table in section 3; a second run adds nothing.
- [x] Leave, renewal and maintenance hold states are all present.
- [x] No seeded VMMMS outbox row is waiting to be sent.
- [x] Daily Sales, crew leave and booking APIs answer with the seeded data.
- [x] Backend lint, typecheck, build and tests pass.

The test's migrate step ran with the local Prisma CLI, because the `hosting-check` images were not built.

## Not checked

- [ ] The screens in a browser with the seeded data.
- [ ] `seed-demo.sh staging` and the Bicep change (no Azure access from this machine).
- [ ] Reading open repairs from the real VRMS.
