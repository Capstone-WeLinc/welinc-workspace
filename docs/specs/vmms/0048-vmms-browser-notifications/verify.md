# Verification

Checks derive from the acceptance criteria in [index.md](index.md).

## Web behavior

- [x] Web TypeScript and production build pass.
- [ ] Verify enabling asks for permission and the switch follows granted, denied, unsupported, and disabled states.
- [ ] Verify the setting is browser-local and disabling removes it.
- [ ] Verify initial inbox items and read items do not generate popups.
- [ ] Verify only new unread items observed during hidden-tab polling generate one tagged popup.
- [ ] Verify clicking a popup focuses VMMS and routes through the existing notification action allow-list.

## Regression

- [ ] Verify notification inbox, account switching, read state, polling, and channel preferences remain unchanged.
- [ ] Verify no API or database migration is introduced.
