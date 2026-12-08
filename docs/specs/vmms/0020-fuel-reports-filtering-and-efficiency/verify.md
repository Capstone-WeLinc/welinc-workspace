# Verification — 0020 Fuel reports filtering and efficiency

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

Checks map to the acceptance criteria in [index.md](index.md). Build evidence
is separated from runtime acceptance, which remains outstanding.

## Implementation evidence

The following implementation is present in code and the web/backend builds
passed. Browser and live API behavior was not verified.

- [x] Fuel report period requests use date-only bounds; Maintenance Reports
  uses the shared Manila date range and requests bounded report data → AC-1.
- [x] The report API filters anomalies by linked fill-up date when a period is
  supplied and preserves the unbounded operational anomaly default → AC-2.
- [x] Web and backend fuel summaries use valid full-tank-cycle weighted
  distance/fuel and expose valid cycle counts with `Insufficient Data` → AC-3.
- [x] CSV/PDF/Excel export handlers use current report rows and require a
  successful audit response before generating the export → AC-4, AC-5.
- [x] The fuel export audit stores view, format, effective date bounds, actor,
  and bounded filter metadata without report rows → AC-5.
- [x] Fuel Management marks refresh failures and disables exports for stale
  data; Maintenance Reports clears prior period results and distinguishes
  loading, failure, empty, and invalid-range states → AC-6.
- [x] Web production build (`npm run build`) passed.
- [x] Backend production build (`npm run build`) passed.
- [ ] Tests were not run in accordance with VMMS repository guidance.

## Runtime acceptance still required

- [ ] Verify inclusive first/last date boundaries for all presets and custom
  periods in Fuel Management and Maintenance Reports → AC-1.
- [ ] Verify anomaly period membership follows linked fill-up date and that
  the UI/export separately show fill-up date and detection timestamp → AC-2.
- [ ] With known cycle data, verify fleet distance divided by fuel and confirm
  voided/partial entries are excluded → AC-3.
- [ ] Generate CSV/PDF/Excel for each supported view and compare the files
  with visible filtered rows and totals → AC-4.
- [ ] Confirm export audit persistence and bounded filter metadata through the
  running API/database → AC-5.
- [ ] At narrow, intermediate, and wide widths, verify report controls,
  keyboard/focus behavior, loading/error/empty/no-match states, and stale
  export blocking → AC-6.
- [ ] Verify only Admin/Operations can access report/export APIs and current
  fuel entry, voiding, anomaly, and escalation permissions remain unchanged
  → AC-7.

## Acceptance-criteria coverage

| AC | Verification |
| --- | --- |
| AC-1 | Inclusive date-only boundaries and shared period context |
| AC-2 | Anomaly membership by linked fill-up date; detection time displayed separately |
| AC-3 | Weighted valid-cycle efficiency, void/partial exclusion, and insufficient data |
| AC-4 | CSV/PDF/XLSX parity with the visible filtered view |
| AC-5 | Effective dates, view, format, actor, and bounded export audit metadata |
| AC-6 | Responsive toolbar and loading/error/stale/empty/filter states |
| AC-7 | Report authorization and fuel workflow regression checks |

## Status

The feature implementation and production builds are complete. Runtime
acceptance remains pending for API date boundaries, persisted audit records,
generated export contents, responsive/accessibility behavior, and role
regression. No tests were run.
