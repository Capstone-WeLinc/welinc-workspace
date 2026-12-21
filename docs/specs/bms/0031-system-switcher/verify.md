# Verify: switcher, profile button, WeLinc strip and Inter · spec 0031

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `npm test` in `welinc-web-bms` (run from `C:\`): 25 session tests and 46 unit tests pass, including the new `switchSystem.test.ts` and `grantFields.test.ts` cases
- [x] `npm run lint`: 0 errors; the changed files have no warnings
- [x] `npm run typecheck` passes
- [x] `npm run build:prod` with the CI's `VITE_*` values passes

## Web / manual

Open BMS (`http://localhost:8003` or through the gateway), signed in as someone who holds BMS and another system.

Checked on 2026-12-01 in a real Chromium (Playwright) on the local stack, signed in through the portal as `bms.admin@welinc.com` (with the emailed sign in code). The Operations, Customer Service, multi system and phone width runs were stopped before they finished, so those items stay open.

- [x] The grid button sits right after the bell, same size (40×40) and same hover color as the bell
- [x] Shown for a BMS Admin
- [ ] Not shown for a BMS-only Operations or Customer Service account
- [ ] Shown for someone with two or more systems
- [x] Clicking it opens the panel under the button, aligned to the right
- [x] "Launcher" opens the portal launcher with BMS marked "You're here"
- [x] The BMS card is ticked with "You are here"; clicking it goes to your dashboard and closes the panel
- [ ] Each other system you hold has a card (VMMMS before VRMS) with its icon, one line and your role there
- [ ] Clicking VMMMS or VRMS opens that system signed in, without stopping at the launcher
- [x] Suite management shows for an admin and opens the portal's `/admin`
- [ ] Suite management is not shown to someone who isn't an admin anywhere
- [x] Escape or clicking outside closes the panel; Tab moves through the cards with a visible focus ring
- [ ] Phone width: the panel fits on screen
- [x] VRMS is unchanged (`git status` in `welinc-web-vrms` is clean)

### Profile button

- [x] Admin: your initials show at the far right, after the grid button
- [ ] Operations and Customer Service: your initials show at the far right, right after the bell
- [x] The initials match your name (Bernardo Mendoza shows "BM")
- [x] Clicking them opens a menu with your initials, name and email, then Your profile and Sign out
- [x] Your profile opens the Admin profile page (`/admin/profile`)
- [ ] Your profile opens the Operations and Customer Service profile pages
- [x] Sign out asks "Sign out?", then signs you out (logout answers 204, you land on the portal sign in page)
- [x] Escape or clicking outside closes the menu
- [ ] Arrow keys move between the items (passed in one run, failed in the next because the check pressed too early; not counted)

### Sidebar footer

- [x] "Back to home" and the account row are gone from the sidebar
- [x] Closed rail: only the yellow WeLinc mark on its small tile, centered
- [x] Hovering opens the rail and "WeLinc Logistics" slides in next to the mark, like VRMS's footer
- [x] The strip is darker than the rest of the sidebar, with a faint line above it
- [x] "WeLinc Logistics" is in the same font and size as VRMS's (Inter, 13px, semibold, 1.45 line height, white at 72%)

### Inter font

- [x] The production build's base rule starts with Inter (`html,:host{… font-family:Inter,ui-sans-serif,system-ui,…`) and `dist/index.html` loads Inter from Google Fonts
- [x] Every Admin page shows Inter (all 13 Admin pages, checked on every visible text), and Inter is loaded
- [ ] Every Operations and Customer Service page shows Inter
- [x] Pop-ups show Inter: the "Sign out?" dialog, the profile menu, the bell and switcher panels, and toasts
- [x] No Admin page scrolls sideways after the font change
- [ ] Nothing overflows or wraps badly on the Operations and Customer Service pages
- [ ] On staging, the browser console shows no blocked font request
