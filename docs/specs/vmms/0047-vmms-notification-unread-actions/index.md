# 0047. VMMS notification unread actions

**Status**: Implemented; build passed, runtime verification pending  
**Scope**: [Maintenance scheduling and alerts](../../../scope/vmms/index.md#3-maintenance-scheduling-and-alerts)

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## Summary

Allow a signed-in VMMS user to mark one of their inbox notifications unread again. Match the notification panel interaction used by VRMS while retaining VMMS notification sources, grouping, roles, and API ownership.

## Behavior

- Add `PATCH /notifications/inbox/:source/:id/unread` for `general` and `maintenance` source rows.
- Derive the recipient from the authenticated identity. Reject malformed IDs and unknown sources; never update another user's item or a maintenance item no longer assigned to the caller.
- Repeating the action is safe. Return the update count and the caller's current total and unread counts.
- The VMMS bell exposes “Mark as unread” for read items. Updating the unread count must not close the group or discard loaded items.
- Existing mark-read, read-all, pagination, category filters, and mobile behavior remain unchanged.

## Acceptance criteria

1. A user can mark a read notification unread from the VMMS web inbox.
2. Only an item owned by that user (and still assigned in the maintenance source) can be changed.
3. Repeated requests are idempotent and the response reports accurate inbox counts.
4. An unread item remains visible in the currently open group and updates the bell count without losing the current page.
5. Existing mark-read, read-all, cursor, category, and mobile contracts remain compatible.

## Affected repositories

- `welinc-backend-vmms`: authenticated, user-scoped unread endpoint.
- `welinc-web-vmms`: group item action and immediate count/state update.

No shared service, VRMS, BMS, or VMMS mobile changes are included.

## Delivery status

The backend endpoint and web action are implemented. Backend and web production builds passed. Local runtime behavior checks remain pending; see [verify.md](verify.md).
