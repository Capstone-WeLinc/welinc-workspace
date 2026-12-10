# Verification

Checks derive from the acceptance criteria in [index.md](index.md).

## Backend

- [x] Backend production build passes.
- [ ] Verify both sources can transition read to unread and repeat requests are idempotent.
- [ ] Verify malformed IDs, unknown sources, other-user rows, and unassigned/deleted maintenance schedules cannot be changed.
- [ ] Verify total and unread counts cover both sources.

## Web

- [x] Web TypeScript and production build pass.
- [ ] Verify read group items show the action; using it updates the item and badge without closing or dropping the group.
- [ ] Verify API failure preserves the original state and exposes the existing retry/error feedback.
- [ ] Verify unread/read filters and next-page continuation still work.

## Runtime

- [ ] Exercise the action against local general and maintenance inbox rows.
- [x] No migration is required.
