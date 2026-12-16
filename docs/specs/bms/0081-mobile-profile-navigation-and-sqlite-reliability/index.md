# 0081. Mobile Profile navigation and local-data reliability

**Date**: 2026-12-16  
**Status**: Implemented  
**Scope**: `welinc-mobile-bms` only.

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## Summary

Move mobile Availability and File a Leave out of primary navigation and into Profile for both Drivers and Helpers. Keep them as separate destinations, preserve their existing user-specific data and workflows, and keep Profile selected while either destination is open.

Also prevent concurrent mobile database writes from competing during initial data loading, use the active development API host when an outdated local address is configured and Expo provides a current local host, and align the Notifications tab label with the other tab labels.

No web, desktop, backend, API contract, database schema, or migration changes are part of this spec.

## Requirements

- **AC-1 — Mobile bottom navigation:** Availability is not a bottom navigation item for either role. Drivers retain Home, Job Orders, Post Service, Notifications, and Profile. Helpers retain their existing role-appropriate destinations, with Profile accessible and Availability removed.
- **AC-2 — Profile organization:** Profile retains Account, BMS Information, and Account actions. Existing role-specific information remains role-aware, including Driver license for Drivers. Availability and File a Leave are separate clickable rows under BMS Information for both roles.
- **AC-3 — Availability destination:** Tapping Availability opens the existing availability functionality. It continues to load and save the authenticated user's own schedule through the existing state and data logic; Driver and Helper data remain separate.
- **AC-4 — Leave destination:** Tapping File a Leave opens a dedicated mobile view, not an inline Profile form and not the Availability destination. The existing submission and approval workflow remains unchanged.
- **AC-5 — Navigation state:** The in-screen back control from Availability or File a Leave returns to Profile. Profile remains highlighted in the bottom navigation while either view is open.
- **AC-6 — Leave status:** Pending, Approved, and Rejected continue to use blue, green, and red respectively, and each request displays its status text.
- **AC-7 — Responsive Profile rows:** Profile remains scrollable above the bottom navigation. Settings rows retain touch targets, wrapping subtitles, and aligned trailing chevrons.
- **AC-8 — Tab label sizing:** Notifications uses the same standard label size as the other bottom navigation items.
- **AC-9 — Development API host:** In development, when Expo provides a local host, an outdated configured local-network API host must not prevent use of that current host. Hosted API URLs and the Android emulator's `10.0.2.2` address remain supported. Expo tunnel sessions that do not provide a local host require a reachable development API address in local configuration.
- **AC-10 — SQLite write ordering:** Mobile exclusive transactions are serialized through one queue. Availability repository mutations use that queue, and initial job-order, availability, and notification loading runs sequentially. Automatic foreground, reconnect, and periodic refreshes wait until initial user-data loading has finished.
- **AC-11 — Data and service boundaries:** Availability and leave APIs, authentication, authorization, workflow state, and role-aware user ownership do not change. No records are merged, deleted, or migrated as part of this navigation change.

## Design

The Profile screen owns the Availability and File a Leave navigation state. Both destinations reuse the existing availability and leave-request state and submission logic, while rendering their content as separate views. Because navigation remains within Profile, the bottom tab selection does not change.

The shared SQLite exclusive-transaction queue coordinates exclusive writes across the mobile app. Availability writes use the same queue so they cannot race job-order or notification reconciliation. Initial loads are ordered so notifications are built after job orders and availability has finished loading.

Development API resolution follows Expo's current local host when available. Tunnel mode may not expose a local host, so the development configuration must point to a gateway reachable from the phone. This is not a production endpoint or authentication change.
