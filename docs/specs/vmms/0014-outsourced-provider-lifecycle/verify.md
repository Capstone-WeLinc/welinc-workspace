# Verify: Outsourced provider lifecycle · spec 0014

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

Steps derived from the acceptance criteria in [index.md](index.md).

## API / automated

- [x] List providers and verify `usageCount` includes schedule history across
  statuses, including soft-deleted schedules → AC-1
- [x] Rename and soft-delete an unused provider; verify `deleted_at` is set,
  `is_active` is false, and repeated DELETE is idempotent → AC-2, AC-7
- [x] Create a provider with the archived name; verify the same ID is restored
  with submitted details and `deleted_at` cleared → AC-8
- [x] Attempt rename/delete for a used provider; verify conflict responses and
  unchanged provider/schedule data → AC-3
- [x] Activate/deactivate a used provider; verify new schedule assignments
  reject inactive providers → AC-4
- [ ] Update contact details for a used provider; verify its name and stored
  schedule provider names remain unchanged → AC-4, AC-9
- [x] Edit a schedule retaining its same inactive provider; verify it saves,
  while switching to that inactive provider is rejected → AC-5
- [ ] Verify Admin can read the catalog but cannot mutate it → AC-6
- [ ] Verify existing schedule snapshots are unchanged after archive/restore
  and the migration preserves existing provider rows → AC-9

## UI / manual

- [ ] As Operations, verify unused providers offer edit/archive and used
  providers allow contact edits while keeping the name disabled and archive
  unavailable.
- [ ] Confirm archive requires a confirmation, explains that provider history is
  retained, and API errors are displayed.
- [ ] As Admin, verify provider actions are read-only.

## Commands

- [x] Run focused provider lifecycle tests and build `welinc-backend-vmms`.
- [x] Build `welinc-web-vmms`.
- [x] Added create/update mutation DTO validation and HTTP role/validation
  coverage for the outsourced-provider controller.
- [x] Re-ran the provider controller and service suites on 2026-11-24:
  `npx jest src/modules/vmms/config/config.controller.spec.ts src/modules/vmms/config/config.service.spec.ts --runInBand`
  passed with 8 tests across 2 suites.
- [x] Re-ran `npm test -- --runInBand src/modules/vmms/config/config.service.spec.ts`
  on 2026-12-04; 9 tests passed. Backend and web production builds passed.
- [ ] Apply and verify the `outsourced_providers.deleted_at` migration.

## Acceptance-criteria coverage

- AC-1 through AC-7 are covered by provider API, schedule validation, role,
  and UI checks above.
