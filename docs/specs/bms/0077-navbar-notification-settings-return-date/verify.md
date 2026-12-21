# Verify: spec 0077

## Automated
- [x] Backend `lint:ci`, `typecheck`, `build`, `test`
- [x] Web `lint` (0 errors), `typecheck`, `test`, `build:prod`

## Local, 2026-12-10 (Operations account)
- [x] Gear opens Notification settings; required switches are disabled
- [x] Turning "Job orders" off saves; Reset to defaults turns it back on
- [x] At 390px the menu button opens the drawer; picking a page closes it
- [x] The live VMMMS response includes `expectedBackAt`
- [x] Admin sidebar: sub-pages indented, collapses to icons

## Notification settings, all web roles, 2026-12-10

Browser test as `bms.admin2@`, `bms.cs2@` and `bms.ops2@`, with temporary notices added for each account and deleted afterwards.

| Check | Admin | CS | Operations |
|---|---|---|---|
| Lists only its own categories (3, 6, 6), one switch each | Pass | Pass | Pass |
| Required switches are locked on, and the server refuses to turn them off (400) | Pass | Pass | Pass |
| Another role's category is refused (404) | Pass | Pass | Pass |
| Every optional category, turned off, leaves the bell and lowers the unread count | Pass | Pass | Pass |
| Required notices still show; the bell panel hides muted ones | Pass | Pass | Pass |
| The choice is still saved after a page reload | Pass | Pass | Pass |
| Turning a category back on restores earlier notices | Pass | Pass | Pass |
| Reset to defaults turns everything on and restores the unread count | Pass | Pass | Pass |
| Desktop notifications switch turns on and off | Pass | Pass | Pass |
| A new notice raises a desktop pop-up while the tab is hidden | Pass | Pass | Pass |

- [x] All checks above
- [x] Reset to defaults is greyed out when everything is on (checked as Admin)
- [ ] A real operating system pop-up (the test recorded the browser call and simulated the hidden tab)

## Maintenance details, 2026-12-16
- [x] Unit test: reason, start day (Philippine date) and remarks come from VMMMS

## Still to check
- [x] The Vehicle & Team Availability panel shows Reason, Since, Expected back and Remarks for a truck under maintenance (CAK 9043, TGD 908; local browser, 2026-12-16)
- [ ] A truck under maintenance in VMMMS shows its date on the Operations dashboard
