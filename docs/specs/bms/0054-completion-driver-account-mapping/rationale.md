# 0054. Rationale: completion demo uses the assigned driver's account

Decision record for [index.md](index.md).

## Context

The completion demo seed creates a work outcome for each completed demo booking with a confirmed dispatch assignment and job order. The post-service form needs a submitter, and that submitter must be the driver actually assigned to the trip.

The earlier implementation queried team-booking membership for driver accounts listed in `people.json`. That file is a fixture manifest, not an exhaustive list of every valid driver account in the local Dispatch database. When Dispatch assigned a demo trip to another existing driver account, the completion seed could not find the booking in its fixture-only lookup and stopped with `ASSIGNED_DRIVER_REQUIRED_FOR_COMPLETION`.

## Decision

Dispatch is authoritative for the assignment and its linked driver record. Add a protected internal batch endpoint that resolves confirmed booking assignments to the driver's linked Auth user ID. The completion seeder calls it for the assigned completed demo bookings and records the returned ID as `submitted_by`.

The endpoint returns no fabricated account when the assignment has no driver or the driver record has no linked user. The completion seeder keeps its explicit error in those cases. This preserves truthful attribution instead of hiding invalid dispatch data with a null fallback or a fixture actor.

## Alternatives not chosen

### Continue looking up only `people.json` drivers

Rejected because the fixture list may not include every valid account that already has a Dispatch driver record and was assigned to the trip.

### Use a generic or fixture submitter when the assignee is missing

Rejected because it falsely attributes the form and hides an invalid assignment.

### Create or edit Auth users to match the demo roster

Rejected because this fix only needs to resolve an existing assignment; account provisioning and `people.json` are outside scope.
