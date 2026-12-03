# 0051. Click-to-collapse BMS sidebar

**Date**: 2026-12-04  
**Status**: Implemented locally; verification is recorded in [verify.md](verify.md).  
**Scope**: `welinc-web-bms` sidebar, shared application layout, and top bar. The VRMS sidebar is a visual and interaction reference only. No backend, API, database, or permission changes are required.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

## Summary

Replace the BMS sidebar's hover-to-expand rail with explicit click-to-collapse and click-to-expand behavior following the VRMS sidebar pattern. The expanded desktop sidebar occupies 240px; the collapsed icon rail occupies 64px, and the main content reserves the matching width instead of sitting behind an expanding overlay.

Use the existing saved sidebar preference and role-filtered navigation entries. At phone widths, hide the desktop rail and expose the same navigation in a hamburger-triggered sheet that closes on navigation, Escape, or backdrop click.

## Acceptance criteria

- **AC-1 — Click toggle:** The VRMS-style panel toggle collapses and expands the desktop sidebar when clicked. Pointer hover alone never changes its width or label visibility.
- **AC-2 — Width and layout:** Expanded and collapsed widths are 240px and 64px, respectively. Main content follows the selected width and is not covered by the desktop sidebar.
- **AC-3 — Persistent choice:** The existing `welinc_sidebar` local-storage choice remains the source for desktop collapsed state.
- **AC-4 — Navigation groups:** Section accordions remain click-operated. Selecting a section icon while the rail is collapsed expands the rail and opens that section; selecting a page preserves its existing destination.
- **AC-5 — Mobile navigation:** Below the desktop breakpoint, the rail is replaced with a menu button and navigation sheet. The sheet closes after selecting a route, pressing Escape, or selecting the backdrop.
- **AC-6 — Existing access:** `getNavItems` remains the source for role-based menu entries; protected routes, links, and permissions are unchanged.
- **AC-7 — Branding:** Keep the BMS WeLinc brand header and footer mark while matching the VRMS sidebar's spacing, icon scale, toggle treatment, and navy styling.
- **AC-8 — Scope:** This change is limited to the BMS web client. It adds no backend endpoint, schema, migration, or authorization behavior.

## Implementation

The shared BMS layout reads `sidebarCollapsed` and `toggleSidebar` from `AppContext`. Desktop group labels and item labels render according to that explicit state rather than `group-hover` selectors. The navbar provides the phone menu trigger; the sidebar renders its role-filtered entries in a dismissible mobile sheet.

Detailed checks: [verify.md](verify.md).
