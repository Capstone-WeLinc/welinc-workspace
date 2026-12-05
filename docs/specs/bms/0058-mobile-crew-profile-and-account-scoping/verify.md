# Verify: mobile crew profile and account-scoped data · spec 0058

Checklist derived from [spec 0058 acceptance criteria](index.md). Manual end-to-end verification against configured services remains outstanding.

Automated verification completed:

- Dispatch Prisma schema validation and client generation.
- Dispatch TypeScript typecheck; crew-profile submission/approval and license-reminder boundary/idempotency unit tests; assigned-job-order ownership tests.
- Booking notification unit tests, including personal-only listing, marking and read-all coverage.
- Gateway route tests and TypeScript typecheck.
- Mobile TypeScript typecheck.
- Web TypeScript typecheck, development build with local placeholder environment values, and ESLint for the renewal review UI.

## Profile and permissions

- [ ] Sign in as a driver with license details. Profile shows the caller's license number, type and expiry date as read-only.
- [ ] Sign in as a driver whose license fields are missing. Profile shows missing values as not recorded and does not claim the license is valid.
- [ ] Sign in as a helper. No driver-license section is shown.
- [ ] Attempt to update official license details directly through the mobile UI and a non-admin API request. The UI offers no direct edit action and the backend rejects the request.
- [ ] As Admin, edit a driver's license details through the existing crew-management flow. The change persists and is visible in the driver's refreshed mobile profile.
- [ ] As a driver and as a helper, update the emergency-contact name and phone. Each profile shows the server-confirmed values after save and refresh.
- [ ] Attempt to update a different crew member's emergency contact by substituting an id in the URL, query or body. The backend rejects the request and changes no record.
- [ ] Submit an empty emergency-contact phone number, a null value, a too-short number, and an invalid Philippine mobile number. The app explains the validation error and does not show the change as saved.
- [ ] Confirm Admin's existing crew-management permissions and behavior are unchanged.

## License-expiry reminders

- [ ] A driver with no expiry date receives no expiry reminder.
- [ ] A driver more than 30 calendar days from expiry receives no reminder.
- [ ] A driver entering the 30-day pre-expiry window receives an in-app reminder identifying the expiry date.
- [ ] While the license remains unexpired and within the warning window, reminders recur no more than once every 7 days.
- [ ] Starting the day after expiry, the driver receives a separate expired-license notice once for that expiry date.
- [ ] Repeated scheduler runs, app launches and syncs do not create duplicate notices within a 7-day period or duplicate the expired notice.
- [ ] Other drivers and helpers do not receive the reminder.
- [ ] Changing the official expiry date recalculates eligibility; a corrected future expiry does not leave the license marked expired.
- [ ] Confirm that only in-app notifications are delivered; no OS push, SMS or email is sent.

## License-renewal request and approval

- [ ] As a driver, tap **Renewed**, enter a valid future expiry date and submit. The app shows the request as pending.
- [ ] Confirm the submission does not alter the official license expiry date or other official license fields.
- [ ] Confirm the pending request appears in the Admin web workflow with the driver, current expiry, proposed expiry and submission time.
- [ ] As Admin, approve the request. The official expiry date updates and the driver's refreshed Profile shows the approved date.
- [ ] As Admin, attempt to reject a request without a reason. The server requires a reason and does not complete the rejection.
- [ ] Reject a request with a reason. The driver sees the reason, can edit the proposed expiry date and resubmit it as pending.
- [ ] While a renewal request is pending, the current official expiry date remains authoritative and reminder eligibility continues to use it.
- [ ] Confirm the driver's pending/rejected/approved status is clear after app refresh and sign-in.
- [ ] Confirm no proof image or other document is required to submit or approve a renewal.

## Job-order ownership

- [ ] Prepare two drivers and two helpers with distinct active assignments. Each authenticated `/bms/job-order/mine` response contains only that caller's assigned orders.
- [ ] Confirm a driver sees an order only when assigned as its driver and a helper only when assigned as a helper.
- [ ] Confirm cancelled and superseded orders are excluded and a user without a crew record receives an empty list.
- [ ] Attempt to influence the result with another user's id in request parameters. The route ignores/rejects the supplied id and returns only the caller's orders.
- [ ] Confirm the mobile app calls the `mine` route and never falls back to a general job-order list.
- [ ] Return a malformed response or simulate an explicit ownership mismatch. The app rejects it, keeps the current account's last good snapshot and displays a sync error.

## Notification ownership

- [ ] Create separate BMS notifications for two users. Each user's authenticated list contains only their own notices.
- [ ] Confirm account-activity notifications remain scoped to the signed-in account.
- [ ] As user B, attempt to mark user A's notice read. The server rejects the request or responds not found, and user A's read state is unchanged.
- [ ] Confirm read-all changes only notices visible to the caller.
- [ ] Confirm phone-built reminders/completion notices, existing BMS notices and account notices remain correctly merged and ordered for their owning account.

## Device account switching and regressions

- [ ] Sign in as user A and sync profile, job orders and notifications; sign out and sign in as user B on the same device. No A data is visible to B.
- [ ] Repeat the account switch while offline. The app does not show A's cached data to B, and explains that B's data is unavailable until sync succeeds.
- [ ] While offline as the same user, confirm only that user's last known good profile and operational data remain visible.
- [ ] Confirm failed or partial syncs do not replace a good same-account snapshot with an empty list.
- [ ] Confirm seeder mode still works and does not leak seeded records into a real signed-in account.
- [ ] Run the existing mobile and backend checks for specs 0020, 0022 and 0023, plus new profile authorization, reminder deduplication and cross-account isolation tests.
