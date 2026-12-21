# 0031. Like VRMS: switcher, profile button, WeLinc strip and Inter: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

On 2026-12-01 the BMS group asked for the VRMS grid button in the top bar, with how it works, in BMS, without changing VRMS. The same day they added the VRMS profile button (initials that lead to the profile page), then asked to replace the sidebar footer with VRMS's WeLinc strip, and finally to make Inter the font of the whole BMS.

## Decision 1: copy the VRMS panel, or only the button

### Option 1: a grid button that just opens the portal launcher

**Pros:** tiny change; no new user fields.
**Cons:** it would do the same as "Back to home"; it isn't what VRMS does.

### Option 2: the full VRMS panel (chosen)

**Pros:** same behavior as VRMS: one click to another system, your role on each card, Suite management for admins. The links go through the portal launcher's existing `open` handling, so no portal change.
**Cons:** BMS has to keep `systemRoles` and `suiteAdmin` from the refresh answer, and read the role catalog for names.

## Decision 2: where the role names come from

### Option 1: show the role codes as they are

**Pros:** no extra request.
**Cons:** "C_TIRE_SPECIALIST" isn't readable, and VRMS shows names.

### Option 2: read welinc-auth's public catalog, fall back to plain words (chosen)

**Pros:** same names as VRMS and the portal; one small cached request.
**Cons:** one more call on load; if it fails, the plain words fallback still reads well.

## Decision 3: colors

VRMS uses its own theme tokens (`bg-accent`, `text-primary`). BMS doesn't load that theme, so the panel uses the same hex values written out, the way the BMS bell already does (spec 0027 section 3). The bell and the grid button look alike.

## Decision 4: "Back to home" in the sidebar (first kept, then removed)

At first it stayed, since it wasn't part of the request. When the footer became VRMS's strip (decision 6), it went: the panel's Launcher pill goes to the same place.

## Decision 5: the profile button opens a menu, not the profile page directly

### Option 1: clicking the initials goes straight to the profile page

**Pros:** one click.
**Cons:** not what VRMS does; VRMS's initials open a menu.

### Option 2: a menu with Your profile and Sign out, like VRMS (chosen)

**Pros:** works the same in both systems; Sign out is also in reach from the top bar.
**Cons:** two clicks to the profile page.

The menu reuses BMS's existing profile route per role and the existing sign out, so nothing new decides where you land.

## Decision 6: the sidebar footer

### Option 1: keep the BMS footer next to the new top bar buttons

**Pros:** nothing moves for people used to it.
**Cons:** Profile, Sign out and the launcher would each be in two places; VRMS's footer doesn't have them.

### Option 2: VRMS's strip only (chosen)

**Pros:** matches VRMS; every account action has one home, the top bar.
**Cons:** people used to the sidebar account row have to find it in the top bar.

VRMS's strip also holds a collapse button. BMS leaves it out: its rail opens on hover (spec 0027), so there is nothing to collapse.

## Decision 7: Inter for the whole app

The footer's "WeLinc Logistics" first got Inter on its own, to match VRMS's footer. After trying Inter on the Admin dashboard, the BMS group chose it for all of BMS.

### Option 1: Inter only where BMS copies VRMS (the footer)

**Pros:** BMS keeps looking like VMMMS, which also uses the computer's default font.
**Cons:** two fonts side by side in one screen.

### Option 2: Inter everywhere (chosen)

**Pros:** one font across BMS, the same as VRMS and the portal's look; it reads the same on every computer instead of depending on the system font.
**Cons:** BMS no longer matches VMMMS's font; one more font download (Inter from Google Fonts, cached by the browser).

Set once in Tailwind's `sans` list rather than per page, so every page and pop-up gets it and nothing needs a font class.
