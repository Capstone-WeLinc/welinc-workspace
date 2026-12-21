# 0025. BMS receives VMMMS's truck status and fleet change messages: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

VMMMS sends routes A2 and A3 to `/bms/integrations/vmms/*` through the suite gateway, with a service token for audience `BMS`. BMS's gateway checked every private route for a person's login, and its copy of `@ServiceRoute` didn't check which system was calling. BMS reads VMMMS's trucks live (cached 30 s) and keeps no copy of them.

## Decision 1: where the token is checked

### Option 1: teach the gateway to accept service tokens

**Pros:** one place checks every caller.
**Cons:** the gateway would need to know every route's scope and client. That duplicates what the service already knows, and a mistake there opens a route.

### Option 2: skip the person check at the gateway for this prefix, and check in dispatch (chosen)

**Pros:** it's the same pattern as the `welinc` and `wix` integrations, and it matches how VRMS and VMMMS do it: the service owning the route checks its own scope and client. A test fails if any route under `integrations/vmms` lacks the service guard.
**Cons:** the gateway prefix is "public", so safety depends on every route there having `@ServiceRoute`. The test above covers that.

## Decision 2: checking which system calls

### Option 1: copy VRMS's newer guard (`{ clients: [...] }`, required)

**Pros:** the strictest form: every service route has to name its clients.
**Cons:** it changes the signature, so every existing `@ServiceRoute` in BMS would need editing, for no gain today.

### Option 2: VMMMS's optional client argument (chosen)

**Pros:** a two-line change, and existing calls keep working. It answers 403 `FORBIDDEN` like VRMS and VMMMS.
**Cons:** a route can still forget the client. The new routes name it, and the test checks it.

## Decision 3: what "read the record fresh" means in BMS

### Option 1: keep a local copy of VMMMS's trucks, like VRMS does

**Pros:** pages and checks work without VMMMS.
**Cons:** it's a big change: a fleet copy, a reconcile job and conflict rules. BMS's rule is to read VMMMS live and never assign from a copy.

### Option 2: drop the 30-second cache (chosen)

**Pros:** small, and the next read is fresh from VMMMS, which is all A3 asks for. It needs no extra calls to VMMMS per message.
**Cons:** it only clears the replica that got the message. The others catch up within 30 s, which is acceptable for a list.

## Decision 4: storing A2's status

### Option 1: only drop the cache, store nothing

**Cons:** the next checklist item (flag affected Job Orders) needs to know the status and the version. The contract also says BMS stores the status even for a truck it doesn't know.

### Option 2: new columns on `vehicle_dispatch_profiles`

**Cons:** profiles exist only for some trucks and hold BMS's own fields. Mixing VMMMS's state in blurs who owns what.

### Option 3: a small `vmms_vehicle_statuses` table (chosen)

**Pros:** clearly VMMMS's data, one row per truck, and the version rule fits one `INSERT … ON CONFLICT … WHERE event_version < EXCLUDED.event_version`. That statement is atomic, so two messages for one truck can never both win.

## Decision 5: duplicates

The receipt stores a hash of the checked fields in a fixed order, not the raw body, so the same message always hashes the same however JSON spacing varies. Storing the route too means an `eventId` reused across A2 and A3 answers 409 rather than a false duplicate. VMMMS treats 409 as a failure for good, which is right for a reused id.

## Decision 6: which change types A3 accepts

The contract lists today's values, but dispatch's global validation rejects bad bodies with 400, and VMMMS's A3 sender retries forever on 400 today. Limiting `changeType` to today's list would make a new VMMMS value a stuck message. Any string up to 60 characters is accepted, the same as VRMS.

## Rationale

The change stays inside BMS. It follows the contract and the patterns VRMS and VMMMS already use, and it adds the least new behaviour needed for the next checklist items to build on.
