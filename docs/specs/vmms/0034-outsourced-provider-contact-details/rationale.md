> Historical decision record. The current contract is [Module 2](../0003-operations-odometer-ownership/index.md), based on VMMS repository behavior.

# Rationale

Decision record for [index.md](index.md).

## Context

The outsourced provider catalog currently stores only a name and active state. Operations needs shop contact information when choosing and coordinating outsourced repairs, and the existing route 8 provider catalog should expose the same data to VRMS.

## Decision

Add three optional nullable strings to the VMMS-owned provider record and expose them through provider settings and route 8. Keep the existing provider ID/name relationship and schedule snapshots unchanged. Nullable values preserve compatibility with current records and callers that do not yet use the additional information.

## Alternatives considered

- Keep the fields only in the settings UI: rejected because information would not persist or reach route 8 consumers.
- Put contact details on each maintenance schedule: rejected because these describe the provider and would duplicate catalog data.
- Make the values required: rejected because existing providers and shops without known contact data must remain usable.

## Consequences

- Existing rows migrate with null contact values.
- Settings create/update contracts accept optional fields, and provider reads return nullable fields.
- Route 8 has a wider response contract; consumers that ignore unknown fields remain compatible.
