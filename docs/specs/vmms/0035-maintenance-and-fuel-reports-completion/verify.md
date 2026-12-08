# Verify: Maintenance and fuel reports completion

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

Steps derived from the acceptance criteria in [index.md](index.md).

## Local implementation

- [x] Build the VMMS web admin after adding completed maintenance cost rows,
      monthly fuel spend, and richer anomaly log values -> AC-1, AC-2
      Evidence: `npm run build` passed. The Impeccable detector returned no
      findings for `MaintenanceReports.tsx`.
- [x] Build the VMMS backend after expanding the relational fuel fixtures
      -> AC-3, AC-4
      Evidence: `npm run build` passed, including Prisma client generation.
- [x] Run `npm run seed` in the local `welinc_vmms_backend` development
      container -> AC-3
      Evidence: the command completed successfully and reported all 36 vehicle
      and 171 maintenance-schedule fixtures processed.
- [x] Query the local development database for persisted fuel coverage and
      anomaly examples -> AC-3, AC-5
      Evidence: 864 fuel fill-ups cover 36 vehicles at 24 rows each; six
      anomalies are present (two open and four resolved); four station rows are
      present (including the earlier generic VMMS demo station).
- [x] Check arithmetic, order, and threshold consistency for all seeded fuel
      records -> AC-5
      Evidence: a read-only query found every cost equals liters multiplied by
      price per liter within cent rounding; entry dates and odometers increase
      chronologically for every vehicle; all six anomalies link to their
      vehicle's fill-up and fall below their rolling baseline by more than the
      persisted threshold.

## Follow-up acceptance

- [ ] Run the expanded seed a second time and compare deterministic fixture
      IDs/counts and protected rows for duplicate-free refresh -> AC-4.
- [ ] Open Maintenance Reports as an authorized Admin or Operations user;
      verify the report-period table, search, sort, pagination, and parts/labor
      totals against the completed-cost export -> AC-1.
- [ ] Open Fuel Reports; verify selected-period monthly spend, open/resolved
      counts, measured-versus-baseline anomaly values, and matching CSV/XLSX/PDF
      rows. Follow Review queue and verify Fuel Management opens on anomaly
      detection -> AC-2.
- [ ] Verify role filtering and export authorization remain in force for
      report and anomaly access -> AC-1, AC-2.
- [ ] Verify the original seed protections remain intact after rerunning:
      integration rows, attachment metadata, unrelated operational rows, and
      append-only audit history -> AC-4.
