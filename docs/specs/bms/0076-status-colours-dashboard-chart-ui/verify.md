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
