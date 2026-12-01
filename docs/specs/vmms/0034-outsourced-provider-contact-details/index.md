# 0034. Outsourced provider contact details

**Status**: Approved; implementation complete  
**Scope**: [Vehicles, garages, and fleet records](../../../scope/vmms/index.md#2-vehicles-garages-and-fleet-records)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Allow Operations to save optional contact person, phone, and address details for each outsourced provider. Include those values in the existing VMMS fleet provider response used by VRMS.

## Behavior

- Provider create and update accept `contactPerson`, `phone`, and `address` as optional strings. Empty or whitespace-only values are stored as `null`; non-empty values are trimmed.
- Provider settings list and mutation responses include all three nullable fields.
- Provider settings UI can enter and edit all three fields while preserving existing name, activation, duplicate, and usage rules.
- `GET /vmms/fleet/outsourced-providers` remains active-only, name-ordered, and `no-store`; each item is `{ id, name, contactPerson, phone, address }`, with missing values represented as `null`.
- Add nullable database columns without changing existing provider records or the schedule's provider-name snapshots.

## Acceptance criteria

1. Operations can create a provider with or without contact details and edit each field later.
2. Provider settings show saved contact details and can clear them.
3. Data persists through the VMMS database and existing providers remain valid with null details.
4. Route 8 returns `providers: { id, name, contactPerson, phone, address }[]` for active providers only, ordered by name, with no-store caching.
5. Existing authorization and provider lifecycle rules remain unchanged.

## Affected repositories

- `welinc-backend-vmms`: nullable provider columns, DTO/service persistence, route 8 response.
- `welinc-web-vmms`: provider settings create/edit and list fields.
- Shared integration documentation: route 8 response shape.

## Delivery status

Backend and web production builds pass. Database migration, API behavior, and interactive UI acceptance remain unverified at runtime.
