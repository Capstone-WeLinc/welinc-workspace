# 0051. Rationale: click-to-collapse BMS sidebar

Decision record for [index.md](index.md). The index is the implementation contract.

## Context

The BMS web sidebar was a permanently collapsed 64px rail that widened to 240px when hovered. It overlaid the page, revealed labels with hover selectors, and did not use the already-persisted `sidebarCollapsed` state in `AppContext`. The result differed from the VRMS click-controlled sidebar and was difficult to operate consistently without a pointer.

## Decision 1: use explicit persisted sidebar state

Reuse `sidebarCollapsed` and `toggleSidebar` from `AppContext`, which already persist the user's choice under `welinc_sidebar`. The sidebar and the page spacer use the same state so the main content moves with the rail instead of remaining underneath it.

**Rejected:** Keep hover expansion and add a toggle icon. That would retain the behavior specifically being replaced and make the toggle state ambiguous.

## Decision 2: render labels from state, not hover

Show labels and group controls in the expanded state; show icon-only controls with accessible labels and native titles in the collapsed state. Keep section accordion buttons click-operated. Clicking a section icon in the collapsed rail expands the sidebar and opens that section.

**Rejected:** Keep hidden labels and reveal them with `group-hover`. That would leave the old hover-driven interaction in place.

## Decision 3: match the VRMS title header treatment

Use the same 36px W tile, 10px gap, title/subtitle type sizes, top spacing, and separator as the VRMS `SidebarTitle`. Show `BMS` as the system title and the signed-in user's role as the subtitle; use `Admin` for the BMS `Administrator` role.

**Rejected:** Keep the old `WeLinc Logistics / Booking Management (BMS)` copy and shorter, vertically centered row. The reference uses the system name and current role instead.

## Decision 4: keep one sidebar navigation model across viewport sizes

Keep the fixed sidebar rail and matching content offset visible at all viewport widths. At narrow widths, start with a 64px rail and allow in-place expansion through the same toggle or section icons. Keep that narrow-screen expansion local so the existing saved desktop preference remains unchanged.

**Rejected:** Add a separate mobile menu button and navigation sheet. This duplicates the existing navigation and introduces extra open/close interactions that are not needed.

## Decision 5: keep this frontend-only

Navigation entries continue to come from `getNavItems(user.role)`, and existing route guards remain unchanged. Collapse state and navigation rendering do not require new server data or authorization logic.

## Not changed

- BMS role-to-menu mappings, URL destinations, route guards, or API permissions.
- Backend services, database schema, seed data, or migrations.
- Ordinary hover-color feedback on links and buttons; only hover-driven expansion and label revelation are removed.
