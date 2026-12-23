> Historical decision record. The current contract is [Module 2](../0003-operations-odometer-ownership/index.md), based on VMMS repository behavior.

# 0014. Outsourced provider lifecycle: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

Provider names are stored directly on maintenance schedules as historical
snapshots; schedules do not reference the provider catalog by ID. Renaming or
removing a provider already used by a schedule would therefore make the
catalog inconsistent with retained schedule history.

## Options considered

### Allow unrestricted rename and deletion

**Rejected**: removes or changes the current catalog identity while retained
work orders and maintenance logs still show the old provider name.

### Freeze used provider name; allow contact and status changes (chosen)

Allow renaming and archival only when no schedule references the provider.
When used, preserve the provider name while allowing Operations to update
contact person, phone, address, and active status.

**Advantages**:
- Protects historical schedule snapshots without a data migration.
- Lets Operations stop new assignments without rewriting history.
- Keeps current contact details maintainable without changing the identity
  recorded in schedule history.
- Keeps the existing active-provider validation for new schedules.

**Tradeoff**: a provider with any retained schedule history cannot be renamed
or archived. A future normalized provider-ID migration would need its own
approved data migration and history-preservation plan.

## Decision update (2026-12-08): allow contact edits for used providers

Operations may update a referenced provider's contact person, phone, and
address while keeping its name unchanged. Maintenance schedules store the
provider name as their historical snapshot; they do not store these current
contact fields, so contact updates do not rewrite schedule history.

## Smaller decisions

- A soft-deleted schedule still counts as use because the schedule remains
  retained history.
- Matching is case-insensitive to align with provider duplicate validation.
- An existing schedule can keep its unchanged inactive provider when edited;
  the inactive provider cannot be chosen for a new schedule or replacement.

## Decision update (2026-12-04): soft-delete provider records

The provider DELETE action now archives an unused provider by setting
`deleted_at` and `is_active=false`. This follows the VMMS soft-delete convention
and preserves the catalog row for recovery. A provider referenced by any
schedule remains protected from deletion.

When Operations creates a provider whose name matches an archived provider,
the API restores the archived row and applies the submitted contact details.
This keeps the existing unique name constraint and avoids blocking future
re-registration while preserving the provider ID.
