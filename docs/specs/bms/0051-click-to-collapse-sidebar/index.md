# 0051. Click-to-collapse BMS sidebar

**Date**: 2026-12-04  
**Status**: Implemented locally; verification is recorded in [verify.md](verify.md).  
**Scope**: `welinc-web-bms` sidebar, shared application layout, and top bar. The VRMS sidebar is a visual and interaction reference only. No backend, API, database, or permission changes are required.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

## Summary

Replace the BMS sidebar's hover-to-expand rail with explicit click-to-collapse and click-to-expand behavior following the VRMS sidebar pattern. The expanded desktop sidebar occupies 240px; the collapsed icon rail occupies 64px, and the main content reserves the matching width instead of sitting behind an expanding overlay.

Use the existing saved sidebar preference and role-filtered navigation entries. Keep the same sidebar rail and matching page offset at every viewport width. At narrow widths, start with a 64px collapsed rail and allow it to expand in place; do not add a separate mobile menu or sheet.

## Acceptance criteria

- **AC-1 — Click toggle:** The VRMS-style panel toggle collapses and expands the desktop sidebar when clicked. Pointer hover alone never changes its width or label visibility.
- **AC-2 — Width and layout:** Expanded and collapsed widths are 240px and 64px, respectively. Main content follows the selected width and is not covered by the desktop sidebar.
- **AC-3 — Persistent choice:** The existing `welinc_sidebar` local-storage choice remains the source for desktop collapsed state.
- **AC-4 — Navigation groups:** Section accordions remain click-operated. Selecting a section icon while the rail is collapsed expands the rail and opens that section; selecting a page preserves its existing destination.
- **AC-5 — Responsive rail:** The sidebar rail and matching page offset remain visible at every viewport width. At narrow widths the rail starts collapsed; the same toggle and navigation groups expand it in place. Narrow-screen expansion does not change the saved desktop preference. There is no separate mobile menu or sheet.
- **AC-6 — Existing access:** `getNavItems` remains the source for role-based menu entries; protected routes, links, and permissions are unchanged.
- **AC-7 — Branding:** Match the VRMS title header's 36px W tile, 10px icon-to-copy gap, 16px system title, 12px role subtitle, top spacing, and separator. Show `BMS` and the signed-in user's BMS role; keep the footer mark.
- **AC-8 — Scope:** This change is limited to the BMS web client. It adds no backend endpoint, schema, migration, or authorization behavior.

## Implementation

The shared BMS layout reads `sidebarCollapsed` and `toggleSidebar` from `AppContext` for desktop. At narrow widths it starts with a local collapsed rail that can expand in place without changing the saved desktop preference. Group labels and item labels render according to the active collapsed state rather than `group-hover` selectors. The navbar does not add a separate mobile menu trigger.

Detailed checks: [verify.md](verify.md).
