# Verify: click-to-collapse BMS sidebar · spec 0051

Steps derived from [spec 0051 acceptance criteria](index.md). Mark only checks actually completed.

## Automated

- [x] `welinc-web-bms` typecheck and production build pass.
- [x] `welinc-web-bms` lint passes (0 errors; 26 existing warnings).
- [x] Existing session and unit tests pass.
- [x] Focused sidebar UI tests pass for desktop toggle, persistence, hover, groups, and mobile dismissal.
- [x] Source inspection confirms there are no hover-to-expand width or label-reveal selectors in the BMS sidebar.

## Desktop workflow

- [x] On a desktop viewport, the expanded sidebar is 240px and the page begins after it.
- [x] Click the VRMS-style toggle; the sidebar collapses to 64px and the page follows.
- [x] Click again; it expands to 240px. Reload and confirm the last choice is restored.
- [x] Hover over the sidebar and its category icons; neither action changes the collapsed state.
- [x] In the collapsed state, click a category icon and confirm the rail expands with that category open.
- [ ] Navigate to a page in every role-appropriate menu and confirm route and active-state behavior remain unchanged.

## Mobile workflow

- [x] At a viewport below 768px, no fixed desktop rail or desktop spacer obscures the page.
- [x] Open the menu from the top bar; confirm the BMS branding and admin navigation appear.
- [x] Confirm route selection, Escape, close button, and backdrop click close the sheet.
- [ ] Confirm the selected route and role restrictions remain unchanged.

## Regression

- [x] No backend, migration, or permission changes are required or introduced.
- [x] VRMS and VMMS repositories remain unchanged.
