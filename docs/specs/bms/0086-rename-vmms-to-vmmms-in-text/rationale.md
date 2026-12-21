# Rationale

## Context

The system is now named VMMMS. BMS text still used the old spelling, and the request was to rename it everywhere without changing how anything works.

## Options considered

1. **Replace every occurrence, identifiers included.**
   - Pro: nothing left to find.
   - Con: it renames the token audience, environment variables, tables, routes and JSON fields that the VMMMS, VRMS and auth groups also use. That changes API and database behavior and breaks the integration until all groups deploy together. The request said not to do that.
2. **Replace readable text only (chosen).**
   - Pro: no behavior change, no migration, no change to other groups' repos, and safe to deploy alone.
   - Con: code still says `vmms` in names and routes, so a search for the old spelling still finds hits. Those are listed in [index.md](index.md).
3. **Change screens only, leave docs and comments.**
   - Pro: smallest diff.
   - Con: leaves BMS and its docs using two names for one system.

## Rationale

Option 2. People see the name on screens, in messages and in documents, so those change. Machines read the codes, so those stay until all groups agree to move them together.

- Only capital `VMMS` is replaced, never lowercase, so file names and links keep working.
- Bare quoted codes (`'VMMS'`) are skipped, because they are values the software compares.
- Heading anchors and the links to them were updated together, so no document link breaks.
- Identifier renames, if wanted later, need their own spec with migrations and a joint deploy with the other groups.
