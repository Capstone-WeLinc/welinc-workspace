# 0048. VMMS browser notifications

**Status**: Implemented; web build passed, browser verification pending  
**Scope**: [Maintenance scheduling and alerts](../../../scope/vmms/index.md#3-maintenance-scheduling-and-alerts)

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## Summary

Let a user opt into native desktop notifications for newly received, unread VMMS inbox items while the VMMS tab is in the background. Match the local-browser preference and settings row used by VRMS without introducing a notification provider or changing VMMS delivery rules.

## Behavior

- Show the setting inside the notification bell's settings view under “This browser.”
- Request the browser's permission only after the user enables the setting. Persist the opt-in locally for that browser; disabling clears it.
- Explain unsupported browsers and denied permissions. Do not repeatedly prompt after permission is denied.
- Use the existing bounded inbox refresh to detect new unread items. Do not display items present on the initial load, previously seen items, read items, or items while the VMMS tab is visible.
- Use the notification ID as the browser popup tag. Clicking a popup focuses VMMS and follows the existing allow-listed notification action.
- Keep inbox alerts and server email/push delivery behavior unchanged.

## Acceptance criteria

1. Desktop notifications are opt-in and the browser permission prompt follows a user gesture.
2. The preference is local to the browser and remains off when storage or the notification API is unavailable.
3. Only newly observed unread items produce popups, and only while the tab is hidden.
4. Clicking a popup opens the same permitted VMMS destination as clicking its inbox item.
5. No provider, database, mobile, or other-system notification behavior changes.

## Affected repositories

- `welinc-web-vmms`: local browser preference UI and notifications from existing inbox polling.

## Delivery status

The web setting and polling behavior are implemented, and the web production build passed. Browser permission and background-tab acceptance remain pending; see [verify.md](verify.md).
