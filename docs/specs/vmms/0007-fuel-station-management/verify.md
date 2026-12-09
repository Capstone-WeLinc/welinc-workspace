# Verify: Fuel station management · spec 0007

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

Steps derived from the acceptance criteria in [index.md](index.md).

## API / security

- [ ] Sign in as Operations and list active/inactive stations from the
  management endpoint
- [ ] Confirm Admin and other roles cannot list or mutate stations through
  management endpoints
- [ ] Add a station and confirm it appears in active fuel-entry and import
  selectors
- [ ] Rename a station and confirm future entries use the new name while an
  existing fill-up keeps its station-name snapshot
- [ ] Deactivate and reactivate a station; confirm active selectors exclude the
  inactive station and the management list retains it
- [ ] Test trimmed/duplicate names, empty updates, invalid booleans, unknown IDs,
  and unauthorized requests

## UI / manual

- [ ] Open Configure fuel stations in Fuel Management
- [ ] Confirm active and inactive stations are visible with clear status
- [ ] Rename, deactivate, and reactivate rows and confirm dialog data refreshes
  after successful changes
- [ ] Confirm deactivation requires/communicates that existing fill-ups remain
  available
- [ ] Confirm failures show the API error and do not optimistically report
  success

## Database / compatibility

- [ ] Apply the additive station-name snapshot migration
- [ ] Confirm existing fill-ups are backfilled from their related station names
- [ ] Confirm every new JSON, receipt, and statement-import entry stores the
  station snapshot
- [ ] Confirm active-only station selectors and fuel history remain compatible

## Commands

- [ ] Build and test `welinc-backend-vmms`
- [ ] Build and test `welinc-web-vmms`
- [ ] Run focused station management and migration tests

## Implementation evidence

- Core API routes exist for active station selection, management listing,
  creation, renaming, deactivation and reactivation.
- The `fuel_fill_ups.station_name_snapshot` field and backfill migration exist.
- New fill-ups store the station name snapshot, and fuel list/anomaly response
  mapping prefers the snapshot for historical display.
- The Fuel Management web page includes the Operations-only station
  configuration dialog with active/inactive status, rename, confirmation for
  deactivation and reactivation.
- Runtime role checks, migration application/backfill, browser acceptance and
  focused station tests remain pending.

## Acceptance-criteria coverage

- AC-1 through AC-7 by the role, station list, mutation, snapshot, migration,
  and compatibility checks above.
