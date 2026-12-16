# Verify: spec 0081

## Automated

- [x] BMS mobile TypeScript check passed: `npx tsc --noEmit` (2026-12-16).
- [x] `git diff --check` passed for the implementation changes.
- [ ] Re-run the TypeScript check after any subsequent implementation changes.

## Manual

- [x] User confirmed the mobile app was working without errors after the SQLite and development API fixes (2026-12-16).
- [x] Verify on a Driver account that the bottom navigation is Home, Job Orders, Post Service, Notifications, Profile; Profile is highlighted on Availability and File a Leave; each back control returns to Profile.
- [x] Verify on a Helper account that Availability and File a Leave are separate Profile rows and that no Driver-only information or navigation item is shown.
- [x] Verify Driver and Helper availability each loads and saves only the signed-in user's schedule.
- [x] Verify leave requests remain separate from Availability, submit for administrator approval, and display Pending/Approved/Rejected text with blue/green/red status styling.
- [x] Verify Profile scroll, long subtitles, touch targets, chevron alignment, and separation from the bottom navigation on a small phone.
- [x] Reload the mobile app and confirm the startup, foreground, reconnect, and periodic sync paths show no SQLite `database is locked` errors.
- [x] Verify a phone on the same development network can reach the configured BMS gateway; confirm tunnel mode uses an explicitly reachable local development API address.
