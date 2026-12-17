# Verification

## Source checks

- [x] Admin-only controller and service checks reject non-Admin roles.
- [x] Drafts require a date, scope, official authority/reference, HTTPS source URL, and valid optional local-time boundaries.
- [x] Only a different Admin can publish a draft; publication requires a review note.
- [x] Published rows cannot be edited. Revocation requires a reason and preserves the original published evidence.
- [x] Create, edit, publish, and revoke each append an audit snapshot. Publish/revoke advances the policy calendar revision transactionally.
- [x] Trip eligibility uses only published, non-revoked exceptions, checks route scope and partial-day overlap, and returns the active policy revision without changing existing response fields.
- [x] The BMS route and service scope remain unchanged.
- [x] Web Admin can create drafts, edit drafts, publish another Admin's draft, and revoke a published entry with a reason; it displays source and audit history.

## Runtime checks

- [ ] Apply the migration in an authorized environment and verify the initial calendar works with no exception rows.
- [ ] Add and publish a simulated exception; verify BMS-facing eligibility changes immediately without a redeploy.
- [ ] Verify a revoked entry no longer affects a new decision while its published audit snapshot remains available.
- [ ] Complete joint BMS trip assignment/start acceptance in staging.
