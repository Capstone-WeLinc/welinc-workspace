> Historical decision record. The current contract is [Module 1](../0040-admin-operations-page-access/index.md), based on VMMS repository behavior.

# Rationale — 0043 Multi-system switcher destinations

Back to [index.md](index.md).

## Context

VMMS showed a switcher for Admin and multi-system users, but its only system
entry was VMMS. The Home link sent users to the portal launcher, where they
had to choose another system. The suite contract already supports opening a
specific allowed system through the launcher's `open` parameter, and VRMS uses
that behavior for direct system cards.

## Decision

Show one direct destination for each other supported web system present in the
current session's `user.systems`. Filter against known systems, keep the
launcher order (BMS, VMMS, VRMS), exclude the current VMMS entry, and link to
the portal with `from=VMMS&open=<SYSTEM>`. The portal remains the authority for
checking and launching access.

Use the same card hierarchy as the VRMS switcher: Launcher pill, active system,
other held systems with role tags, then Suite management when available. VMMS
refresh will pass through `user.systemRoles` and `user.suiteAdmin`, which are
already returned by shared auth. Role names come from the public
`GET /auth/systems` catalog. These fields remain display-only.

Keep this entirely within VMMS and its existing auth contract. The portal's
`open` parameter performs the handoff and checks access, so VMMS does not
duplicate system URLs or authorization logic.

## Alternatives considered

- **Keep only Home:** users must make an extra selection in the launcher.
- **Link directly to configured app URLs:** bypasses the portal's established
  single-use handoff and duplicates system URL configuration in VMMS.
- **Add an account or role switch:** changes identity or permissions and is
  outside the system-launcher behavior requested here.
