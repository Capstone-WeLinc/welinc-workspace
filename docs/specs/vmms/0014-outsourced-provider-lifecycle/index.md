# 0014. Outsourced provider lifecycle

**Status**: Implementation in progress; provider soft-delete migration and regression verification pending
**Scope**: [Vehicle management](../../../scope/vmms/index.md#2-fleet-vehicle-management); [Maintenance scheduling and alerts](../../../scope/vmms/index.md#3-maintenance-scheduling-and-alerts)

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## Summary

Complete Operations' outsourced-provider catalog actions without changing how
maintenance schedules store provider names or how new schedules select active
providers. Deleting a provider archives it with `deleted_at`; it does not
physically remove the catalog row.

## Sources and decisions

- VMMS BRD/RTM FR-06.1 and FR-11.4.
- Existing Operations-managed provider catalog and
  `MaintenanceSchedule.outsourcedProvider` historical snapshot.
- User decision (2026-12-04): use `deleted_at` for soft deletes so catalog
  records and their relationships remain recoverable.
- An unused provider can be renamed or archived. Once any schedule references
  it, its name is immutable and it cannot be archived; Operations may still
  update its contact person, phone, address, and active status.

## Behavior and API

- Define a provider as used when any maintenance schedule references its name,
  case-insensitively. Include all schedule states and soft-deleted schedules
  so retained history is protected.
- Include `usageCount` in the provider list response for the Operations UI.
- Operations may rename and archive providers with a zero usage count.
- A used provider cannot be renamed or archived. Operations may update its
  contact person, phone, address, and active status while preserving its name.
- Return a conflict when attempting to rename or delete a used provider.
- `DELETE /config/outsourced-providers/:id` sets `deleted_at` and
  `is_active=false` for an unused provider. Repeating the delete is idempotent.
- Deleted providers are excluded from the catalog list. Creating a provider
  with the same name as a deleted provider restores that record, keeps its ID,
  replaces the submitted contact details, and sets it active.
- A deleted provider cannot be edited or toggled by ID; the same-name create
  path is the restoration path.
- Active providers remain required for new outsourced schedules. An existing
  schedule may retain its same provider after that provider is deactivated,
  but inactive providers are not valid for new assignments or replacements.
- Admin retains read-only access. All mutations remain Operations-only.

## Acceptance criteria

1. Provider list entries include the number of schedules referencing each
   provider, including completed, cancelled, and soft-deleted schedules.
2. Operations can rename or soft-delete a provider with no references; names
   remain unique case-insensitively.
3. Rename and delete of a referenced provider return a conflict and leave its
   name and schedule history unchanged.
4. Operations can update contact details and activate/deactivate referenced
   providers without changing the provider name; inactive providers are
   excluded from new schedule assignments.
5. Editing an existing schedule can preserve its same inactive provider.
6. Admin can list providers but cannot create, edit, toggle, or delete them.
7. Deleting an unused provider sets `deleted_at`, disables it, and preserves
   the database row; a repeated DELETE remains successful.
8. A same-name create restores the archived provider record, preserving its ID
   and applying the submitted contact details.
9. Existing historical schedules and their provider-name snapshots remain
   unchanged.

## Data, migration, and security

- Add nullable `outsourced_providers.deleted_at` and an index through a Prisma
  migration. Provider usage is derived from existing schedule name snapshots
  and includes soft-deleted schedule rows.
- Preserve existing case-insensitive duplicate-name validation.
- Enforce usage restrictions and Operations role authorization in the API;
  UI controls are not an authorization boundary.
- No shared auth, gateway, analytics, or other-system changes.

## Affected repositories

- `welinc-backend-vmms`: provider usage, rename/delete guards, soft-delete
  migration, restoration on same-name create, and guarded delete route.
- `welinc-web-vmms`: usage display, conditional edit/delete controls, and
  archive confirmation copy.

## Delivery status

The prior hard-delete lifecycle implementation is complete. The soft-delete
revision is in progress; migration, focused tests, builds, and interactive
browser acceptance remain pending.
