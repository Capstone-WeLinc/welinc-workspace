# Verify: spec 0076

## Automated
- [x] Web `tsc`, `lint` (0 errors), `vitest` (25 pass)
- [x] Dispatch `scheduling-dashboard.spec.ts` (3 pass: rows no longer sent, weekly counts)
- [x] Backend `lint:ci` passes; `typecheck` shows only completion-service errors from a stale host Prisma client (not changed here)

## Manual (local browser, 2026-12-09, after rebuilding web and dispatch; Ops, CS and Admin accounts)
- [x] Badges on bookings, job orders, scheduling, approvals, fleet match the colour table
- [x] Booking filters (the status cards) on Admin and CS have no "For Verification"
- [x] Ops dashboard shows Weekly Job Volume Mon to Sun; no old table; Action Required rows unchanged
- [x] Clicking the sidebar branding opens the dashboard for Admin, CS and Ops (expanded and collapsed)
- [x] Job order list: three dots menu with View and Download PDF (Admin and Ops)
- [x] Profile photo shows after upload on Admin and CS (local; the photo was removed again). Ops uses the same page.
- [ ] Profile photo on a hosted build (the CSP fix only applies there)

## Follow-up checks (local browser, 2026-12-09)
- [ ] Job Order shows the Pending card again (Admin and Ops)
- [ ] Job Order status filter lists All Status, Pending and Distributed
- [x] CS For Approvals: Rejected red, Withdrawn grey, Approved green
- [x] Weekly Job Volume heading is title case, left aligned; chart above Today's Jobs on the Ops dashboard

## Commands
- `docker compose -f docker-compose.bms.yml up -d --build --no-deps bms-dispatch frontend` (service names per the compose file)

## Reports as Dashboard tabs (section 8, 2026-12-28)
- [x] Type check, lint (no errors), unit tests (`tests-unit/dashboardTabs.test.ts`) and production build
- [x] Daily and Monthly open straight from their links; the arrow key moves tabs and updates the URL
- [x] Operational and Monthly show their filters, Save report and Export
- [x] `/admin/reports` opens the Daily Report tab; on a narrow screen the bar scrolls sideways
- [ ] Final narrower tab size seen on screen
- [ ] Save report and both export formats from the new place; generating a forecast
- [ ] `tests/ecosystem-screens.spec.ts` (updated path, not run) and staging

## Lint warnings (section 9, 2026-12-28)
- [x] Lint with no warnings, type check, unit and session tests, production build
- [ ] In the browser: scheduling assign dialog (also from the dashboard's Assign button), truck details, date picker, CS Daily Sales

## Repository cleanup (section 10, 2026-12-28)
- [x] Web: lint, type check, unit and session tests, production build, truck rate tests
- [x] Backend and analytics: lint, type check, build and tests
- [x] Mobile: type check, three test files, Android bundle export
- [ ] Mobile app started on a device
- [x] Web UI tests (`npm run test:ui`, mocked API): 31 of 31 pass, after updating the tests to the current screens (30 of 31 failed before, with and without the cleanup). Run locally with an installed Chromium, not the Playwright bundled one

## Sales Report under Administration (section 11, 2026-12-28)
- [ ] Admin sidebar has no Reports & Analytics group; Sales Report is under Administration, opens, and the group opens and highlights on that page
