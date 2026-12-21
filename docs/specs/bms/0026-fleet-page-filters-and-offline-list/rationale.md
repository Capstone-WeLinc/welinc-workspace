# 0026. Vehicle & Team Availability: filters, "Managed in VMMMS", the offline list: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

BMS reads VMMMS's trucks live and caches the list for 30 s. Assigning reads the one truck fresh. The rule agreed with VMMMS on 2026-11-27 ([fleet-api.md](../../../integration/fleet-api.md#bms-rules)): when VMMMS is down, show the last copy with "VMMMS offline, last updated …", and keep refusing assignment with 503.

## Decision 1: how the page learns the list is an old copy

### Option 1: a response header (`X-Fleet-Offline`)

**Pros:** the list keeps its shape.
**Cons:** the browser reads it across origins only if the suite gateway exposes it. That list (`X-Request-Id, Retry-After`) is shared config in the workspace repo's `infra/gateway/`, so changing it is a suite-wide change for one BMS page.

### Option 2: always answer `{ vehicles, fleet }`

**Cons:** it changes the shape every caller gets.

### Option 3: an opt-in query, `?include=fleet` (chosen)

**Pros:** the page asks for the extra field. Every other caller keeps the plain list. The source comes from the same request as the list, so the two always match. The web app also reads a plain list, so the order of deploys doesn't matter.
**Cons:** two answer shapes on one route, both covered by tests.

## Decision 2: where the copy is kept

### Option 1: in the database

**Pros:** it survives a dispatch restart.
**Cons:** a new table and writes on every list read, to cover a rare case (VMMMS down *and* dispatch restarted).

### Option 2: in memory, next to the existing 30 s cache (chosen)

**Pros:** small, with no writes, and it reuses the code path that already exists. The spec states what's lost on a restart.

## Decision 3: how often to ask a down VMMMS again

Each try waits up to 3 s. Asking on every page load would make every load slow while VMMMS is down. Asking again every 10 s keeps loads quick, and the page still turns fresh within about 10 s of VMMMS coming back.

## Decision 4: filter options

The options come from the trucks in the list, not from a separate garages call. So an option never leads to an empty list, and the page needs no extra request. It uses the same `StatusFilter` dropdown as the status filter, so the controls look and behave the same.

## Decision 5: "Managed in VMMMS" placement

The cards had no edit buttons already, so the note goes where someone looks for details: the truck details window, under the summary. Putting it on every card would add noise to a page of many cards.

## Rationale

Each part reuses what's there (the cache, the dropdown, the details window) and needs nothing from VMMMS or the shared gateway. The rule that matters most, never assigning from an old copy, is enforced by the code path that already existed and is covered by a test.
