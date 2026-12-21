# Verify: Vehicle & Team Availability filters, "Managed in VMMMS", the offline list · spec 0026

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] Before VMMMS has answered, the source is fresh with no time; after a good answer, fresh with a time (`vmms-fleet.provider.spec.ts`)
- [x] VMMMS goes down: the list routes answer the last trucks and garages, the source is `offline: true` with the time VMMMS last answered (`vmms-fleet.provider.spec.ts`)
- [x] While the old list is shown, an assignment still answers 503 `FLEET_UNAVAILABLE` (`vmms-fleet.provider.spec.ts`)
- [x] A down VMMMS isn't asked again for 10 s; once it answers, the source is fresh again (`vmms-fleet.provider.spec.ts`)
- [x] VMMMS down with no list yet: 503 as before (`vmms-fleet.provider.spec.ts`)
- [x] The page reads `{ vehicles, fleet }` and a plain list (as fresh), and copes with an empty answer; the time label is Manila time ("Nov 21, 9:40 AM"); filter options are distinct, sorted, blank-free, "All" first (`fleetSource.logic.test.ts`)

## Web / manual

Checked in the browser by the BMS group on 2026-11-29 ("it works"), from the steps below.

- [x] Vehicles tab: "All Garages" and "All Truck Types" show next to the status filter, and not on the Drivers or Helpers tabs
- [x] Garage + status together narrow the list (for example Valenzuela + Available); changing a filter goes to page 1; switching tabs resets them
- [x] Open a truck: the "Managed in VMMMS" note shows under the summary, and there are no edit buttons
- [x] Load the page, stop `welinc_vmms_backend`, wait 30 s, reload: the trucks still show, with the amber "VMMMS offline, last updated …" note
- [x] While VMMMS is stopped, assigning a truck on Scheduling is refused (VMMMS offline)
- [x] Start VMMMS again: within about 10 s a reload shows no note
- [ ] Phone width: the three dropdowns stack and the note wraps (not reported)

## Commands

- [x] Web: `npm run lint` (no new warnings in the changed files), `npm run typecheck`, `npm test`, `npm run build:prod` with the CI's `VITE_*` values
- [x] Backend: `npm run typecheck`, `npm run lint:ci`, `npm run build`, `npm test`: every suite passes
- [x] The local dispatch container starts with the change, and the web container serves the new page code
