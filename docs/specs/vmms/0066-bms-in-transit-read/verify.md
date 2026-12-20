# Verification: Display BMS In Transit vehicles in VMMS

Implementation and joint runtime acceptance are tracked separately. Local source checks passed on 2026-12-20. The Auth client-scope grant merged in PR #123, and its seed test passes; target-database seeding and live BMS route acceptance remain unverified.

- [x] Backend and web builds passed; changed-file lint passed; focused backend tests passed (52 tests), and focused web status tests passed (3 tests).
- [ ] Full web Vitest run had one unrelated Number Coding draft test failure (87 passed, 1 failed); no test in the changed Vehicles status files failed.
- [x] Source wiring requests `/bms/integrations/vmms/fleet/in-transit` with a BMS audience service token configured for `fleet.in-transit.read`; Auth's client seed test passes with the merged grant.
- [x] Verify the 30-second poll interval, ID matching, response validation, five-second request timeout, and clearing after BMS errors.
- [x] Verify the Vehicles badge/filter show BMS In Transit only when VMMS status is not Under Repair or Under Maintenance.
- [x] Verify the reader has no Prisma dependency and performs no VMMS status or availability-version updates.
- [ ] Backend `tsc --noEmit` is blocked by three errors in the unchanged `maintenance-repair-hold.spec.ts` file; production backend build passed.
- [ ] In a joint environment with the Auth grant seeded, start a BMS trip and verify the VMMS label appears within one minute; complete/cancel the booking and verify it disappears.
- [ ] Run `npm run seed:clients` against the intended Auth database and verify token issuance for audience BMS and scope `fleet.in-transit.read`.
- [x] Unit test confirms a BMS 503 or malformed payload clears the previous result; live outage behavior remains part of joint runtime acceptance.
