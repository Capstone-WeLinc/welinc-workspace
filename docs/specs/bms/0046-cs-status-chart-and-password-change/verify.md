# Verify: CS dashboard and a password change that works · spec 0046

## Password change

**Fix the password change in BMS web.** Auth is a shared service that BMS does not change. It asks for `confirmPassword`, so the page asks the user to type the new password twice and sends both.

- [x] The BMS profile asks for the current password, new password, and confirmation of the new password.
- [x] The update stays disabled until all fields are filled and both new-password values match; a mismatch is shown to the user.
- [x] The request sends `currentPassword`, `newPassword`, and `confirmPassword` to the shared Auth endpoint. The BMS change does not modify Auth.
- [x] The three fields clear after a successful change.

## CS weekly bookings graph

- [x] The **Booking this week** heading matches the **Action Required** heading's font styling and layout.
- [x] The line graph displays all Monday-to-Sunday labels for the current Asia/Manila week, grouped by service date.
- [x] `Cancelled` bookings are excluded from every weekday count; missing dates show zero. The backend query filters by status and service date, independent of creation or cancellation time.
- [x] Existing dashboard KPIs and the Admin Monthly report are unchanged.
- [x] Desktop (1440 px) and phone (375 px) review shows all weekdays without page-level horizontal scrolling.

## Verification results · 2026-12-03

- [x] Password-change behavior reviewed in `ProfilePage.tsx`.
- [x] BMS backend CI passed: audit, typecheck, lint, build, and full test suite.
- [x] Web unit tests passed (52); typecheck passed.
- [x] Web lint passed with 25 existing warnings and no errors.
- [x] Web development build passed with local API and portal endpoints.
- [x] Playwright Chromium review passed for the weekly chart at desktop and phone widths; screenshots were inspected.
