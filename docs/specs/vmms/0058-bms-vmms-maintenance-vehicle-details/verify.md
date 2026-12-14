# Verification: BMS vehicle details from VMMS

Implementation and runtime acceptance are tracked separately.

- [ ] Generate Prisma Client and validate the new Vehicle dimensions column/migration.
- [ ] Build the VMMS backend and web app.
- [ ] Verify the fleet list/detail DTOs include dimensions and active maintenance status fields, with null values outside active maintenance.
- [ ] Verify the Flow B feed requires `maintenance.schedule.read` and still checks client `bms`.
- [ ] Verify the BMS caller and authorized Auth grant together in a joint runtime environment.
