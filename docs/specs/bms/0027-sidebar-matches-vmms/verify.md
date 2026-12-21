# Verify: sidebar and top bar like VMMMS, notifications like VRMS · spec 0027

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- Not applicable: no backend change, and no automated tests cover these components.

## Web / manual

Open BMS (`http://localhost:8003` or through the gateway) next to VMMMS and compare.

- [ ] Closed rail is the same width as VMMMS (64px); hovering opens it to the same width (240px) over the page, without pushing it
- [ ] Header: the yellow "W" badge, "WeLinc Logistics" and the "Booking Management (BMS)" subtitle look like VMMMS's header
- [ ] Footer: "Back to home" with the house icon; the see-through avatar circle with initials, the name, the role centered under it, and the chevron, as in VMMMS
- [ ] Nav item and section icons are the same size as VMMMS's (24px), and the label text is the same size
- [ ] Current page: light see-through pill with white bold text, no yellow
- [ ] Hovering an item: faint white background and white text, same as VMMMS
- [ ] Section buttons: 40px on the closed rail; grey-white caps label and chevron when open; chevron turns when a section opens or closes
- [ ] A closed section that holds the current page shows the yellow dot on the closed rail only
- [ ] Only one section is open at a time; going to a page opens its section
- [ ] Footer: "Back to home" (for people who can switch systems), avatar circle and account menu look like VMMMS; Profile and Sign out still work
- [ ] Keyboard: Tab through the sidebar shows a white focus ring
- [ ] Dark mode: the top bar still looks right
- [ ] Each role (Admin, Operations, Customer Service, …) sees its usual menu items

### Notifications (section 3)

Open BMS next to VRMS (`http://localhost:8001`) and compare the bells.

- [ ] Bell: round, 20px icon, light grey circle on hover and while open; navy badge with white numbers and a white ring, "99+" above 99, none at 0
- [ ] Clicking the bell drops the panel under it, right-aligned, about 400px wide, with no dark backdrop; the page stays visible
- [ ] Header: "Notifications", "Mark all read" with the double check icon (greyed out when nothing is unread), then the Unread / All switch; Unread is chosen each time it opens
- [ ] Unread shows only unread rows; All shows every row
- [ ] Rows: navy dot on unread ones, bold title when unread, message cut to 2 lines, "5 minutes ago"-style time; light grey on hover
- [ ] Clicking a row marks it read, closes the panel and goes to its page
- [ ] Mark all read clears the dots and the badge
- [ ] Empty Unread: ringing bell tile, "You're all caught up"; empty All: "No notifications yet"
- [ ] More than 20: "Show more" at the bottom adds 20
- [ ] Stop `welinc_bms_booking` and open the bell after a reload: placeholder rows, then "Couldn't load your notifications." with Retry; start it again and Retry loads the list
- [ ] Escape and a click outside close the panel
- [ ] A new notification still pops up a toast
- [ ] Phone width (under 640px): the bell opens a full height panel from the right with a close button
- [ ] Dark mode: the bell is still visible in the top bar

## Commands

- [x] `npx tsc -b --noEmit` in `welinc-web-bms`: no errors
- [x] Before pushing: the web CI sequence (`npm run lint`, `typecheck`, `test`, `build:prod` with the CI's `VITE_*` values) passes
- [x] `npx eslint` on the three changed files: no warnings
- [x] Compared the CSS the two running apps actually serve (VMMMS :8002, BMS :8003): the same base font, `text-sm` 14px and `text-xs` 12px in both; VMMMS has no `h-4.5` rule, so its icons show at 24px
- [x] `docker restart welinc_bms_frontend` so the container serves the new code
- [x] After the notification change: `npm run typecheck`, ESLint on `NotificationBell.tsx`, `npm test` (18 session and 46 unit tests pass); the restarted container serves the new bell and the Radix popover with no errors in its log
