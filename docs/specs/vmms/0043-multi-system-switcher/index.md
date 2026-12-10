# 0043. Multi-system switcher destinations

**Status**: Implemented; interactive acceptance pending  
**Scope**: [Login, roles, and session controls](../../../scope/vmms/index.md#1-login-roles-and-session-controls)

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## Summary

Let a signed-in VMMS Admin or multi-system user move directly to another web
system they can access, from the VMMS top-bar switcher.

## Decisions

- Show the switcher under the existing shared rule: two or more `user.systems`
  entries, or VMMS Admin. A missing systems list counts as empty.
- Follow the shared system-switcher layout: a Launcher pill, the current VMMS
  card first, other known systems from `user.systems` in BMS then VRMS order,
  and Suite management last when available.
- Show each other system's role tag from `user.systemRoles`. Use “Admin” if
  that system's roles include `ADMIN`; otherwise use its first role in catalog
  order, named from `GET /auth/systems`. Do not show a blank role tag.
- Do not display systems the session does not list, unknown system codes, or
  phone-only systems.
- Open another system through the existing portal handoff
  `/?from=VMMS&open=<SYSTEM>`. The portal rechecks access and starts its normal
  handoff. The Launcher pill opens `/?from=VMMS`.
- Show Suite management for a suite admin or when any `user.systemRoles` entry
  includes `ADMIN`. The VMMS Admin role remains a fallback when new fields are
  absent.
- VMMS passes through the existing `user.systemRoles` and `user.suiteAdmin`
  fields from shared auth. The fields are display-only; no role or account is
  changed by switching systems. No shared auth contract or database change is
  required.

## Acceptance criteria

1. A multi-system Operations user sees the VMMS switcher, current VMMS first,
   and each other known system in their session's `user.systems`.
2. Other system rows show the role tag from `user.systemRoles`, using the
   catalog's display name and role order.
3. Selecting another system starts the portal's existing `open` handoff for
   that code, without requiring a separate system selection.
4. A system absent from `user.systems`, an unknown code, or a phone-only system
   is never offered.
5. The current VMMS entry is marked as current. Suite management appears last
   for a suite admin or a user with Admin access in any system.
6. The Launcher pill opens the general launcher, and a one-system non-Admin
   user still has no switcher.

## Verification status

Implementation and checks are recorded in [verify.md](verify.md). Interactive
SSO handoff acceptance remains separate from code-level checks.
