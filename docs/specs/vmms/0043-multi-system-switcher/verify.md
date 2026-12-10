# Verification — 0043 Multi-system switcher destinations

## Code checks

- [x] Review the VMMS switcher code with the current system, Launcher, other
  accessible systems, role tags, and Suite management.
- [x] Confirm offered systems are limited to known codes in `user.systems`,
  ordered BMS then VRMS, with VMMS omitted from the other-system list.
- [x] Confirm each other-system link uses the portal `open` handoff.
- [x] Pass through and read `user.systemRoles` and `user.suiteAdmin` for role
  tags and Suite management visibility.
- [x] VMMS backend `npm run build` and VMMS web `npm run build` passed after the
  reference alignment update.
- [x] UI detector completed; it reports the existing 9px notification badge
  font-size advisory in `Navbar.tsx` (line 473), unrelated to this change.

## Interactive acceptance

- [ ] As `multi.lead`, open BMS and VRMS directly from the VMMS switcher without
  an extra launcher selection; confirm the portal handoff completes.
- [ ] As `multi.mixed`, confirm only VRMS is offered beside VMMS.
- [ ] As a one-system Operations user, confirm the switcher is hidden.
- [ ] As a one-system Admin user, confirm the switcher and Suite management
  destination remain available.
