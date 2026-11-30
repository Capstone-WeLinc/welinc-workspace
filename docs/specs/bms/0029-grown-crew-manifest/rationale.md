# 0029. BMS crew seed follows the grown people.json: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

The suite's demo baseline ([demo-data.md](../../../integration/demo-data.md)) grows the crew to about 24 drivers and 42 helpers, scaled to a small to medium regional trucking company like WeLinc. WeLinc's own figures from months ago were 24 drivers, 42 helpers and 35 trucks. The counts are demo data, so they only need to be about right. The lead asked BMS to refresh its copy of `people.json` and drop the exact count check in `seed-crew.mjs` in the same change.

## Decision 1: what replaces the exact count check

### Option 1: change the numbers to 24 and 42

**Pros:** still catches a wrong or partial copy of the manifest.
**Cons:** breaks again the next time the manifest grows or shrinks, which is exactly what just happened.

### Option 2: no check at all

**Pros:** simplest.
**Cons:** an empty or wrong file would "succeed" and link nobody, with no warning.

### Option 3: require at least one driver and one helper (chosen)

**Pros:** follows the manifest whatever its size, and still fails loudly on an empty or broken file.
**Cons:** doesn't catch a copy that is only partly out of date. The refresh copies the auth file byte for byte, which covers that.

## Decision 2: the live check and integration test

They expected exactly 12 and 20 too. Counting the groups in `people.json` keeps them strict, since they still expect every manifest person to be linked, without having to edit them again when the manifest changes.

## Decision 3: how BMS gets the same licences as VRMS

### Option 1: copy the 24 numbers into a BMS file

**Pros:** easy to read.
**Cons:** a second list to keep in sync; a new driver in people.json would have no licence until someone adds it.

### Option 2: ask VRMS for them

**Pros:** one source.
**Cons:** a new call between systems, just for demo data, and the seed would need VRMS running.

### Option 3: the same formula as VRMS (chosen)

**Pros:** VRMS works the licence out from the person's fixed id. Using the same few lines gives the same number for every driver, now and for anyone added later, with no list and no call.
**Cons:** if VRMS changes its formula, BMS has to change too. The code comment points to the VRMS file.

## Decision 4: which existing licences the seed replaces

### Option 1: replace every licence on each run

**Pros:** always matches VRMS.
**Cons:** wipes licences that admins type in Team Management, on every reseed, staging included.

### Option 2: replace only empty ones and `DEMO-` placeholders (chosen)

**Pros:** keeps real edits, matching the seed's promise that existing profiles are kept. `DEMO-` was only ever made by this seed, so it's safe to replace.
**Cons:** licences set by hand earlier (like our local `N01-…` ones) stay different until someone clears them. We fixed ours once by hand.

## Rationale

The crew size belongs to the suite manifest, not to BMS code. Reading it from the manifest means the next change to the people list needs only a new copy of the file.
