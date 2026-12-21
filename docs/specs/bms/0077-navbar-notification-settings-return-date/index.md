# 0077: VMMMS style sidebar, Notification settings and the maintenance return date

**Status:** merged. Backend and web branch `BMS/sidebar-notification-settings-return-date`; spec branch `docs/bms-sidebar-notification-settings-return-date`.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-web-bms` and `welinc-backend-bms` (booking and dispatch).

## 1. Sidebar, as in VMMMS (web)

Applies to Admin, Customer Support and Operations. The top bar keeps its look and breadcrumb.

- **Groups** are normal rows, with no uppercase headings or dividers. Sub-pages are indented along a thin line.
- Groups start closed and open on click, each on its own (before, one at a time). The group holding the current page is open.
- The footer uses the VMMMS sizes; the collapse button and the brand block keep their BMS look.
- **Below 1280px** the sidebar is hidden. A menu button in the top bar opens it as a drawer from the left. The drawer closes on picking a page, the close button, Escape or a click outside. This replaces the narrow icon rail below 768px.
- **From 1280px** the sidebar stays, and collapses to icons as before.
- BMS keeps its own pages and icons. VMMMS's red count badges are not included.

## 2. Notification settings

A gear in the bell opens the settings inside the same panel, with a back arrow.

- Each person sees the categories of their BMS roles. **Work waiting on you is always on**; the rest can be turned off.
- Turning one off hides it from that person's web bell, unread count, toasts and desktop pop-ups. Turning it on brings back the earlier ones still within 60 days.
- **Desktop notifications** is a switch for this browser: new notifications pop up while the tab is in the background.
- **Reset to defaults** turns every category back on.
- The mobile inbox is not affected.

| Category | Roles | Can turn off |
|---|---|---|
| Requests to review | Admin | No |
| WeLinc changes to review | Admin | No |
| New bookings from WeLinc | Admin, Customer Support (CS added 2026-12-16, [0021](../0021-notifications-booking-actions-history-view/index.md) section 6) | Yes |
| Decisions on your requests | CS | Yes |
| Possible duplicate bookings | CS | No |
| Bookings that need a new date | CS | No |
| Post-Service details ready | CS | Yes |
| Bookings that need a team | Operations | No |
| Crew conflicts | Operations | No |
| Job orders | Operations | Yes |
| Cancelled bookings | Operations | Yes |
| Trips affected by repair or maintenance | Operations, CS | No |
| Repair updates | Operations, CS | Yes |

The list lives in `bms-booking-service/src/notifications/notification-categories.ts`. A new notification kind that is in no category is always shown.

### API (booking, Admin, CS and Operations only)

- `GET /notifications/preferences`: `{ categories: [{ key, group, label, description, required, enabled }] }`
- `PUT /notifications/preferences/:key` with `{ "enabled": false }`
- `POST /notifications/preferences/reset`

New table `notification_mutes` (`user_id`, `category`). A row means off.

## 3. Maintenance details and return date

`GET /vmms/fleet/vehicles` already sends `expectedBackAt` (`YYYY-MM-DD` or `null`) for trucks under maintenance. BMS now reads it:

- Under maintenance: BMS shows the VMMMS date, or none when VMMMS has none.
- Under repair and otherwise: unchanged (the VRMS date).

It shows wherever BMS already showed an expected return date, such as the Operations dashboard. No new field or endpoint, and nothing is stored.

**Reason, Since and Remarks (2026-12-16).** VMMMS also sends `statusReason`, `statusSince` and `statusRemarks`, as required by [spec _root/0020](../../_root/0020-bms-vmms-maintenance-vehicle-details/index.md). BMS had not been reading them. Under maintenance, BMS now shows the VMMMS value, and uses its own stored value only when VMMMS has none. `statusSince` is shown as the Philippine date. Under repair and otherwise: unchanged.

**Not changed:** which bookings get flagged for maintenance. That still follows confirmed maintenance dates (spec 0072) and the existing fallback window, not this date.

## Deploy notes

- Run the booking migration `20261210120000_notification_mutes`.
- Rebuild booking, dispatch and web.
