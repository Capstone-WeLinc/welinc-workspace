# Sidebar and top bar like VMMMS, notifications like VRMS

Status: pushed, not yet in a pull request. Web branch: `BMS/sidebar-matches-vmms` in `welinc-web-bms` (into `development`); workspace branch: `docs/bms-sidebar-matches-vmms` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches only `welinc-web-bms`: `src/components/Sidebar.tsx`, `src/components/Navbar.tsx` and `src/components/shared/NotificationBell.tsx`. No backend, no migration, no mobile change. The references are `welinc-web-vmms/src/components/Sidebar/Sidebar.tsx` and `Navbar/Navbar.tsx` for sections 1 and 2, and `welinc-web-vrms/src/components/layout/notifications/` (VRMS spec 0031) for section 3. VMMMS and VRMS aren't changed.

## 1. Sidebar

**Problem:** the BMS sidebar works like the VMMMS one (a narrow rail that opens on hover, one section open at a time), but it looks different. It's wider, its header is taller, its items are smaller, and it uses a lot of yellow. Moving between the two systems feels like two different products.

**What it does:** the sidebar now uses the VMMMS sizes and colors.

| | Before (BMS) | Now (same as VMMMS) |
|---|---|---|
| Rail width, closed / open on hover | 80px / 280px | 64px / 240px |
| Header height | 80px | 64px |
| Background | `#020849` | `#0f1445`, footer slightly darker (`bg-black/15`) |
| Nav items and section buttons | 36px squares | 40px squares |
| Current page | yellow pill, dark text | light see-through pill (`white/13`), white bold text |
| Hovered item | `white/10`, light blue text | `white/8`, white text |
| Section label (shown when open) | yellow | small grey-white caps (`white/55`) |
| Open or current section | yellow icon on a tinted button | white icon, no tint |
| "Current page is in here" dot on a closed section | yellow `#f4c400` | yellow `#e8b800` |
| Separator between sections | very faint, below | `white/8`, with equal space above and below |
| Avatar in the footer | yellow circle | see-through white circle, white initials |
| Account menu | `#061056`, light blue text, red "Sign out" | `#1a2158`, white text, soft red "Sign out" |
| Focus ring | yellow | white |
| Logo | BMS logo image in a 40px yellow-bordered frame | VMMMS's 36px yellow badge with a navy "W" |
| Name and role in the footer | left-aligned | role centered under the name, as in VMMMS |
| Nav item and section icons | 18px | 24px (see the note below) |

**Icon size note:** the VMMMS code says `h-4.5 w-4.5` (18px), but its Tailwind 3.4 has no `4.5` size and its config doesn't add one, so the class does nothing and the icons show at lucide's default 24px. BMS uses `h-6 w-6` to match what VMMMS actually shows. If VMMMS ever fixes the class to 18px, BMS should follow. Fonts already matched: both apps use the same system font (Tailwind's default) and the same text sizes (`text-sm` 14px, `text-xs` 12px, labels 10px). The footer icons (18px house, 14px chevron), the 36px avatar and the top bar icons were already the same size.

What stays:

- The "Booking Management (BMS)" subtitle under "WeLinc Logistics", so the header still says which system you're in.
- Every behavior: opening on hover over the page (not pushing it), one section open at a time, the section with the current page opening on navigation, the account menu opening upward on `<body>`, "Back to home" only for people who can switch systems.
- The menu items and roles themselves (`getNavItems`).
- The space kept for the closed rail shrinks from 80px to 64px, so pages get 16px more width.

## 2. Top bar

**Problem:** the top bar already matched VMMMS except the notification bell, which was a bordered square.

**What it does:**

- The bell is a round button with no border. Its look and badge now follow VRMS (section 3), which replaced the VMMMS yellow badge this section first used.
- The gap between the breadcrumb and the bell is the VMMMS 8px.
- The breadcrumb and the dark mode colors stay as they are. VMMMS has no dark mode.

## 3. Notifications, like VRMS

**Problem:** the BMS bell opened a small window in the middle of the screen over a dark backdrop, with a colored icon per notification and "View all N notifications" at the bottom. VRMS's bell drops a panel down from the bell, with Unread and All, which is quicker to scan and doesn't hide the page.

**What it does:** the bell and its panel use the VRMS layout, sizes and colors (VRMS's design tokens, copied as values: navy `#1a1f6e`, hover `#eef1f6`, text `#0f172a` and `#5b6779`).

| | Before (BMS) | Now (same as VRMS) |
|---|---|---|
| Bell | 18px icon, grey | 20px icon, dark; light grey circle on hover and while open; 44px on phones |
| Badge | small yellow, 9px text, corner outside the bell | navy `#1a1f6e`, white 12px numbers, 20px tall, white ring, tucked on the corner; "99+" above 99 |
| Where the panel opens | centered on the screen, dark backdrop | drops from the bell, right-aligned, 400px wide, up to 560px tall, no backdrop. Below 640px: a full height sheet from the right with a close button |
| Panel header | navy bell tile, "Notifications", "N new" chip, "Mark all read" only when there are unread | "Notifications" (18px), "Mark all read" button with a double check icon, always there and greyed out at 0 |
| Filter | none | **Unread** (the default each time it opens) and **All** switch, like VRMS's segmented control |
| Each row | colored icon tile, title, time with a colored dot, message, grey background | navy unread dot on the left (none when read), title (bold when unread), message cut to 2 lines, time underneath; white, divider lines, light grey on hover |
| Time | "5m ago", "2h ago", "3d ago" | "5 minutes ago", "2 hours ago", "3 days ago", then the date ("Nov 21, 2026") after a week |
| More | first 5, then "View all N notifications" | first 20, then "Show more" adds 20 |
| Empty | grey bell, "You're all caught up" | VRMS's tile with a ringing bell; Unread: "You're all caught up", All: "No notifications yet" |
| First load | nothing shown | 3 grey placeholder rows |
| Load failed | nothing shown, tried again later | "Couldn't load your notifications." with **Retry** (and a short line under the list when older items are still shown) |
| Screen readers | "Updated …" | new notifications are announced ("New notification: …"), as in VRMS |

What stays:

- The data: `GET /notifications` every 15 s while the tab is visible and on focus, the toast for new items, opening a row marks it read and goes to its page, Mark all read.
- Escape and a click outside close the panel (Radix popover / dialog).

Left out, because BMS has nothing to back it:

- VRMS groups rows by repair ticket (plate chip, ticket number, "N updates", a chevron to open the group). BMS notifications have no ticket, so each row stands alone.
- VRMS's gear (notification settings) and "Mark as unread". BMS has no notification settings or unread route.
- The person who did it. The BMS list doesn't send a name.
- The colored icon per kind of notification, which VRMS doesn't have.
- VRMS's fonts (Inter, IBM Plex Mono). BMS keeps its system font; the badge uses the system monospace.

The BMS list is the newest 40, so Unread, All and "Show more" work on those 40 in the browser. Older ones aren't reachable from the bell, as before.

## Not in this change

- The pages themselves and the mobile app.
- The backend: no unread filter or paging on `GET /notifications`.
- VMMMS's `ConfirmationModal` before sign out. BMS still signs out straight from the account menu.

## Testing

- No automated tests cover these components (web-bms tests cover the session and some page logic, not the sidebar or the bell). Checked with `tsc` and ESLint, then by eye; see [verify.md](verify.md).

## Deploy notes

- No new settings. Restart `welinc_bms_frontend` locally after pulling, as it doesn't hot-reload Windows edits.
