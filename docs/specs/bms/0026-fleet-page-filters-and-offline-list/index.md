# Vehicle & Team Availability: garage and truck type filters, "Managed in VMMMS", the list while VMMMS is offline

Status: pushed, not yet in a pull request. Backend branch: `BMS/vmms-fleet-integration` in `welinc-backend-bms` (into `development`), shared with [spec 0025](../0025-vmms-fleet-receivers/index.md); web branch: `BMS/fleet-page-filters-and-offline-list` in `welinc-web-bms` (into `development`); workspace branch: `docs/bms-vmms-fleet-integration` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms` (the dispatch service's fleet reads) and `welinc-web-bms` (the Vehicle & Team Availability page, for Admin and Operations). No migration. `welinc-mobile-bms` is not changed. These are three Flow A items in [bms-vmms-integration.md](../../../integration/bms-vmms-integration.md).

## 1. Filter by garage and truck type

**Problem:** the Vehicles tab had only a status filter. Finding "Available trucks in the Valenzuela garage" meant typing the garage into search and reading every card.

**What it does:**

- Two dropdowns next to the status filter, on the Vehicles tab only: **All Garages** and **All Truck Types**.
- Their options are the garages and truck types of the trucks in the list, each once and sorted. A truck with no garage or type is left out of those options, and it only shows when that filter is on "All".
- The filters combine with status and search. For example: Valenzuela + Available.
- Changing a filter goes back to page 1. Changing tabs resets all filters.
- When nothing matches, the message says "Try another filter or search term".

## 2. "Managed in VMMMS"

**Problem:** nothing on the truck page said where truck details come from, so it wasn't clear why BMS can't edit them.

**What it does:** the truck details window shows a note under the summary: **"Managed in VMMMS.** The plate, model, capacity, garage and status are changed in VMMMS." The cards and the window already had no edit buttons, and that stays as it is.

## 3. The last list while VMMMS is offline

**Problem:** BMS kept the truck list for only 30 seconds. After that, when VMMMS was down, the page showed "Vehicle data could not be loaded" and no trucks at all.

**What it does:**

- **Backend:** dispatch keeps the last list VMMMS sent, both trucks and garages. When VMMMS doesn't answer (3 s timeout, 5xx, network error), the list routes answer with that last copy instead of 503.
  - While VMMMS is down, dispatch asks again at most every 10 s, so each page load doesn't wait for the timeout.
  - Once VMMMS answers again, the list is fresh again.
- **Assigning still refuses.** The fresh read before an assignment never uses the copy, so it still answers 503 `FLEET_UNAVAILABLE` while VMMMS is down. Showing an old copy is fine; acting on one isn't.
- **Where the list came from:** `GET /bms/config/vehicles/availability?include=fleet` (and `/vehicle-availability?include=fleet`) answers `{ vehicles, fleet: { offline, updatedAt } }`.
  - `offline`: true when the list is the last copy.
  - `updatedAt`: when VMMMS last answered.
  - Without `include=fleet`, both routes answer the plain list as before.
- **Page:** while `offline` is true, an amber note shows above the trucks: **"VMMMS offline, last updated Nov 21, 9:40 AM.** Truck statuses may be out of date. Trucks can't be assigned until VMMMS is back." The time is in Manila time.
- **Only when BMS has never had a list** (VMMMS down from the moment dispatch started) does the page still show "Vehicle data could not be loaded".

## Not in this change

- The copy lives in memory, one per dispatch replica. A dispatch restart while VMMMS is down loses it until VMMMS answers again.
- The Scheduling page reads the same list (`/bms/config/vehicles`). It gets the last copy too while VMMMS is down, but no offline note yet.

## Testing

- `bms-dispatch-service/src/fleet/vmms-fleet.provider.spec.ts`: fresh before and after a good answer; the last list with its time when VMMMS goes down; an assignment still refused with 503; no asking again for 10 s, then fresh once VMMMS is back; 503 when there's no list yet.
- `welinc-web-bms/tests-unit/fleetSource.logic.test.ts`: reading `{ vehicles, fleet }` and a plain list; the Manila time label; the filter options.

## Deploy notes

- No migration and no new settings.
- Deploy the backend before the web app, or together. The page also reads a plain list, so a new web app with an old backend still works, without the offline note.
