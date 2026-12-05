# 0040. Admin and Operations page access parity

**Date**: 2026-12-04  
**Status**: Implemented; browser acceptance pending  
**Scope**: VMMS web page navigation and route access

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Admin and Operations have equal access to VMMS web pages. Settings and Audit
Logs remain Admin-only. Existing feature-level permissions remain unchanged,
except Checklist Templates CRUD, which is shared with Operations under
[spec 0041](../0041-checklist-template-operations-access/index.md).

## Behavior

- Both roles can see and open every shared VMMS page, from navigation and by
  direct URL.
- Settings and Audit Logs remain available only to Admin, as do their
  existing API permissions.
- Manage People continues to link to the shared portal's Admin area and is
  visible only to Admin. It is not a VMMS page.
- Existing action permissions remain unchanged except the checklist-template
  CRUD extension in spec 0041. Examples include Admin-only analytics
  synchronization and settings changes, Operations-managed fleet workflows,
  and the existing fuel anomaly and work-order permissions.
- Mobile-only roles remain outside the VMMS web application.

## Acceptance criteria

1. Admin and Operations see the same VMMS page navigation, except the listed
   Admin-only destinations.
2. Admin and Operations can open each shared VMMS page by direct URL.
3. Operations cannot open Settings or Audit Logs; Admin can.
4. Manage People remains Admin-only and continues to open the shared portal.
5. Page parity does not grant or remove feature-level permissions except
   Checklist Templates CRUD, as specified in spec 0041.
6. Chief Mechanic and Mechanic remain blocked from the VMMS web application.

## Security and scope

Page visibility and route redirects are user-interface controls. Existing API
role guards remain authoritative and are not broadened by this change. No
shared auth, portal, backend API, database, or mobile changes are included.

## Affected repository

- `welinc-web-vmms`: centralize page access policy and apply the Admin-only
  exceptions consistently to navigation and direct page routes.

