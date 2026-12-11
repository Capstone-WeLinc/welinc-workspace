# Verify: work-order start timestamp

## Acceptance checks

- [ ] Successful `START` stores a server timestamp.
- [ ] A second `START` after work is returned or rejected preserves the original timestamp.
- [ ] Creating, editing, or making a schedule due/overdue does not set `startedAt`.
- [ ] Schedule API responses return the persisted value, including null for historical records.
- [ ] Web work-order details and Maintenance Logs display the timestamp or “Not started”.
- [ ] VMMS mobile work-order details display the same timestamp or “Not started”.
- [ ] Existing workflow permissions and assignment checks remain unchanged.

## Implementation status

- Implemented in backend, web, and mobile source. PostgreSQL and SQLite migrations are included. The checks remain unchecked until integrated verification is run.

## Verification status

- Passed: backend build and web build.
- Passed: mobile TypeScript check.
- Pending: apply migrations in the deployed database and integrated browser/device acceptance.
- Not run: automated tests.

