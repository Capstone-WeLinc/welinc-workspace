# 0040. Admin and Operations page access

**Date**: 2026-12-04  
**Status**: Implemented; browser acceptance pending  
**Scope**: VMMS web page navigation and route access

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Admin and Operations share VMMS web page access except for Admin-only Settings
and Audit Logs, and the Operations-only Requests & reviews queue. Existing
feature-level permissions remain unchanged, except Checklist Templates CRUD,
which is shared with Operations under
[spec 0041](../0041-checklist-template-operations-access/index.md).

## Behavior

- Both roles can see and open shared VMMS pages, from navigation and by direct
  URL, except the role-specific destinations below.
- Settings and Audit Logs remain available only to Admin, as do their
  existing API permissions.
- Requests & reviews is visible and reachable only to Operations. Admin is
  redirected to the dashboard when opening its direct URL. Operations retains
  the existing review actions and related API permissions.
- Manage People continues to link to the shared portal's Admin area and is
  visible only to Admin. It is not a VMMS page.
- Existing action permissions remain unchanged except the checklist-template
  CRUD extension in spec 0041. Examples include Admin-only analytics
  synchronization and settings changes, Operations-managed fleet workflows,
  and the existing fuel anomaly and work-order permissions.
- Mobile-only roles remain outside the VMMS web application.

## Acceptance criteria

1. Admin and Operations see the same shared VMMS page navigation, except
   Settings, Audit Logs, Manage People, and Requests & reviews.
2. Admin and Operations can open each shared VMMS page by direct URL.
3. Operations cannot open Settings or Audit Logs; Admin can.
4. Admin cannot see Requests & reviews and is redirected from its direct URL;
   Operations can see and open it.
5. Manage People remains Admin-only and continues to open the shared portal.
6. Page access does not grant or remove other feature-level permissions,
   except Checklist Templates CRUD, as specified in spec 0041.
7. Chief Mechanic and Mechanic remain blocked from the VMMS web application.

## Security and scope

Page visibility and route redirects are user-interface controls. Existing API
role guards remain authoritative and are not broadened by this change. No
shared auth, portal, backend API, database, or mobile changes are included.

## Affected repository

- `welinc-web-vmms`: centralize page access policy and apply role-specific
  exceptions consistently to navigation and direct page routes.

