# Verify

Tick an item only after it has been checked.

## Automated (2026-12-21)

- [x] Backend: all four service test suites pass (gateway 115, booking 183, dispatch 399, completion 205 jest tests, plus the node tests).
- [x] Web: type check passes; the 77 tests pass.
- [x] Analytics: type check passes.
- [x] The line counts match in every repo (each changed line is one removed and one added), so there are no line-ending or whitespace changes.
- [x] A second run of the rename script finds only the identifier lines that were put back on purpose.
- [x] Backend lint, typecheck and build pass; analytics lint, typecheck, build and its 32 tests pass.
- [x] Web lint (0 errors, 29 existing warnings) and `build:prod` with the CI values pass.
- [x] The three mobile test scripts pass (8 tests).

## Identifiers untouched

- [x] Every changed non-comment code line was read once; `audience`, `system`, the role and icon maps, test fixtures and the bearer fixture are back to `VMMS`.
- [x] No change under `prisma/migrations/`, in `.env.example` names, in routes or in JSON field names.
- [x] No change in the VMMS group's, VRMS's or auth's repos or folders.

## Documents

- [x] Heading anchors that changed have their links updated (9 links in 5 files).
- [ ] Open the three main integration documents in a Markdown preview and click through a few links.
- [ ] Look at the diagrams in documents that use boxes or tables, in case one is now misaligned by a letter.

## Local app (containers rebuilt 2026-12-21, headless browser as a BMS Admin)

- [x] The seven BMS app images were rebuilt and recreated; the suite gateway answers 200 for BMS, VMMMS and VRMS health.
- [x] Admin, Utilization page: the subtitle reads "Review monthly completed-trip summaries prepared for VMMMS."
- [x] Admin, Vehicle & Team Availability, truck details: "Managed in VMMMS. The plate, model, capacity, garage and status are changed in VMMMS."
- [x] The truck list on Vehicle Availability loads from the fleet service, so the token audience (still `VMMS`) is intact.
- [x] No old spelling shows on the Utilization, Availability and Dashboard pages.
- [ ] Operations review shows "VMMMS handoff: ..." and the retry button reads "Retry VMMMS handoff" (needs an inspection with a handoff; not opened).
- [ ] Vehicle Availability with the maintenance system stopped shows "VMMMS offline" (not tried: it would mean stopping another group's service).
- [ ] The Scheduling "schedules are out of date" banner and the notification settings text (need a stale feed and the settings page; not opened).

## Staging

- [ ] Not checked.
