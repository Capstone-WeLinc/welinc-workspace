> Historical decision record. The current contract is [Module 8](../0021-analytics-data-readiness-and-ai-evidence/index.md), based on VMMS repository behavior.

# Rationale

Decision record for [index.md](index.md).

## Context

VRMS provides an optional browser-local desktop notification setting in the notification panel. VMMS has a polling inbox and could offer the same browser capability without adding another service or altering required delivery channels.

## Decision

Keep the preference in browser local storage, use the platform Notification API only after explicit opt-in, and detect new inbox items from the existing refresh. Tag each popup by source and notification ID so multiple tabs update the same notification instead of creating duplicates.

The inbox remains the source of truth. Popups are an optional convenience and do not replace unread state or email/push delivery.
