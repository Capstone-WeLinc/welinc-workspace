# 0027. Sidebar and top bar like VMMMS, notifications like VRMS: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

The BMS sidebar was built on the same structure as VMMMS (hover-to-open rail, collapsible sections, account menu at the bottom), but kept its own sizes and a yellow-heavy look. On 2026-11-30 the BMS group asked for the nav bar to follow VMMMS's styling, layout, hover effects and behavior.

## Decision 1: how far to match

### Option 1: layout only, keep the BMS colors

**Pros:** BMS keeps its own feel (yellow active pill, yellow section labels).
**Cons:** the two systems still look like different products, and the hover effects (which are mostly color changes) wouldn't really match.

### Option 2: full match, keep the BMS logo (first choice, replaced)

**Pros:** the same sizes, colors and hover states as VMMMS, so moving between the two feels like one suite. The logo and subtitle still say which system you're in.
**Cons:** BMS loses its yellow current-page pill, which stood out more.

### Option 3: full match including VMMMS's yellow "W" badge (chosen)

**Pros:** identical headers and footers in both systems.
**Cons:** the BMS logo image no longer shows in the sidebar.

The BMS group first chose option 2, then on the same day asked for the VMMMS "W" badge and footer too, after comparing screenshots. So option 3 is what was built: the header and footer now look exactly like VMMMS's, and only the "Booking Management (BMS)" subtitle tells the systems apart.

## Decision 2: copy the classes, or share a component

### Option 1: a shared sidebar package

**Cons:** the two apps are separate repos owned by separate groups; a shared package is a cross-repo change that needs a suite spec and the VMMMS group's sign-off.

### Option 2: copy the VMMMS class values into the BMS sidebar (chosen)

**Pros:** BMS-only, no change in VMMMS.
**Cons:** if VMMMS changes its sidebar later, BMS has to follow by hand. A comment in `Sidebar.tsx` points to the VMMMS file and this spec.

## Decision 3: whose notifications to follow

Later on 2026-11-30 the BMS group asked for the notification bell and panel to follow VRMS. That replaces the VMMMS-style yellow badge from section 2. The sidebar stays VMMMS-style.

### Option 1: keep VMMMS's (a large centered window with category filters)

**Cons:** not what was asked; VRMS's drop-down panel is lighter and keeps the page visible.

### Option 2: VRMS's layout, with BMS's data (chosen)

**Pros:** the same bell, panel, rows, Unread/All switch, empty, loading and error states as VRMS.
**Cons:** the parts that need data BMS doesn't have are left out: grouping by ticket, the settings gear, "Mark as unread" and the person's name. Unread/All and "Show more" run in the browser over the 40 the list returns, instead of asking the server.

### Option 3: also change the backend (unread filter, paging, actor name)

**Pros:** Unread could reach past the newest 40.
**Cons:** a backend change for a styling request. It can come later without changing the panel's look.

## Decision 4: copy VRMS's components, or rebuild with VRMS's values

VRMS's panel is built from its own UI kit (Tailwind 4 theme tokens such as `bg-accent` and `text-caption`, its Button, SegmentedControl, Popover and Sheet). BMS is on Tailwind 3 with a different theme, so those classes wouldn't mean the same thing there.

**Chosen:** rebuild the bell in one BMS file with VRMS's values written out (colors, sizes, shadows, radii), using the Radix popover and dialog BMS already has. **Cons:** if VRMS changes its tokens, BMS follows by hand; the file names the VRMS source.

## Rationale

A full match, "W" badge included, gives users the same navigation in both systems; the subtitle still shows where they are. Copying the classes keeps the change inside the BMS repo. For notifications, VRMS's layout with only what BMS's data can back gives the same experience without backend work.
