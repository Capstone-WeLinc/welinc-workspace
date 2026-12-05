# 0058. Mobile crew profile and account-scoped data

**Date**: 2026-12-05
**Status**: Implemented; manual verification pending
**Scope**: `welinc-mobile-bms`, `welinc-backend-bms` and, for admin-managed license details, `welinc-web-bms`. No change to shared auth, portal or suite gateway unless implementation proves an existing route cannot enforce this contract.

Decision history: [rationale.md](rationale.md). Verification checklist: [verify.md](verify.md).

Related work: [0020. Mobile profile and notifications](../0020-mobile-profile-notifications-and-availability/index.md), [0022. Mobile job order and post-service sync](../0022-mobile-job-order-and-post-service-sync/index.md), [0023. Mobile job order notifications](../0023-mobile-job-order-notifications/index.md), and [0018. Crew details and vehicle documents](../0018-crew-details-redesign-and-vehicle-documents/index.md).

## Summary

Drivers can view their own driving-license details in the mobile Profile, but cannot change the official details directly. When a driver has renewed, they can submit the new expiry date for Admin approval. Only an Admin can approve the renewal and update the official license record. The app sends weekly in-app reminders during the 30 days before expiry and a separate notice after expiry.

Drivers and helpers can view and update their own emergency-contact name and phone number in Profile. Saving updates the caller's own crew record only.

Job orders and notifications shown to a signed-in driver or helper must belong to that signed-in account. The backend derives the account from the verified token; a client-supplied user or crew id must never select another person's records. Account-specific cached data is cleared when a different person signs in.

## User stories

- As a driver, I want to see my license number, type and expiry date, and know when renewal is approaching, so that I can renew in time.
- As a driver, I want only an Admin to change my license details, so that the official record remains controlled.
- As a driver who has renewed, I want to submit my new license expiry date for Admin approval and see when it has been approved.
- As a driver or helper, I want to view and update my own emergency contact details in Profile.
- As a driver or helper, I want Job Orders and Notifications to show only information for my account.

## Requirements and acceptance criteria

### Profile and permissions

- **AC-1**: A signed-in driver sees their own license number, license type and expiry date in Profile. Missing values are shown as not recorded; the app does not infer a valid license from missing data.
- **AC-2**: The official license fields are read-only in the mobile app. A driver cannot directly change the official license details through a mobile self-service route.
- **AC-3**: Only an Admin can create or change a driver's official license number, type or expiry date. The Admin's existing crew-management flow remains available, and non-admin API requests to change official fields are rejected.
- **AC-4**: A helper does not see driver-license fields in their Profile.
- **AC-5**: Drivers and helpers see their own emergency-contact name and phone number. Each can edit and save these fields from Profile.
- **AC-6**: The emergency-contact update route derives the target driver/helper record from the verified caller identity and role. A caller cannot update another person's record by changing an id in a URL, query, or request body. Invalid input and failed saves are reported to the user; the app does not show an unsaved change as saved.
- **AC-7**: After a successful emergency-contact save, Profile displays the server-confirmed values. On refresh or a new sign-in, the saved values remain available from the server.
- **AC-8**: Admin's existing ability to manage crew details is not unintentionally removed or broadened by mobile self-service.

### License-expiry reminder

- **AC-9**: Starting when the recorded expiry date is within the next 30 calendar days and has not passed, the driver receives an in-app reminder once every 7 days. Each reminder identifies the expiry date and asks the driver to renew; it does not offer a direct edit action.
- **AC-10**: Starting the day after the expiry date, the driver receives a separate in-app expired-license notice. The expired notice is sent once for that expiry date, not once per scheduler run.
- **AC-11**: Reminders and the expired notice are associated only with the driver whose license is expiring. They are not delivered to helpers or other drivers, and duplicate scheduler runs do not duplicate notices.
- **AC-12**: Missing expiry dates do not produce reminders or expired notices. Changing the official expiry date recalculates eligibility; a corrected future date does not leave a stale expired state active.

### Driver-submitted license renewal

- **AC-13**: Once renewed, a driver can tap **Renewed** in the Profile, enter the new license expiry date and submit it for Admin approval. The phone validates that the date is present, valid and in the future before submission.
- **AC-14**: A submitted renewal is stored as pending and appears in the Admin web workflow for review. The pending date does not replace the official expiry date or license details.
- **AC-15**: Only an Admin can approve a pending renewal. Approval updates the official expiry date in the crew record; the driver sees the approved date after the profile refreshes. Until approval, the old official expiry date remains in effect and its reminders continue.
- **AC-16**: If Admin rejects a renewal request, a reason is required and the request is returned to the driver. The driver can see the reason, edit the proposed expiry date and resubmit it for approval. The official expiry remains unchanged until a request is approved.
- **AC-17**: The renewal workflow does not require the driver to upload an image or other proof of renewal.

### Job orders and notifications are account-scoped

- **AC-18**: For a real signed-in account, the mobile app loads job orders only from the authenticated user's assigned-job-order route (`GET /bms/job-order/mine`, as specified in 0022). The backend resolves the driver/helper through the verified token and returns only active job orders assigned to that person. It does not trust a user id supplied by the app.
- **AC-19**: A driver sees an order only when assigned as its driver; a helper sees it only when assigned as one of its helpers. Cancelled or superseded orders are excluded as in 0022. A user with no matching crew account receives an empty list.
- **AC-20**: For a real signed-in account, each server-backed notification source returns only notices belonging to that account. The mobile app uses the authenticated list routes and does not request or display an all-users/admin notification list. The server verifies ownership for both listing and marking individual notices read; marking one user's notice as read as another user is rejected or returns not found.
- **AC-21**: Account notifications, BMS notifications, and phone-built notices retain their existing source and read-state behavior from 0020/0023, but are never shared between signed-in accounts.
- **AC-22**: Before loading data for a different account on the same device, the app removes the previous account's cached job orders, notifications and profile data. Offline data for the current account may remain available offline; it must never be shown to a different account.
- **AC-23**: The app accepts job orders only from the authenticated `mine` route and notifications only from their account-scoped routes; it never falls back to a general list. A malformed response (or an explicit ownership mismatch, if ownership metadata is returned) is rejected without replacing the existing same-account cache, and a clear sync error is shown.
- **AC-24**: Seeder/test mode remains isolated from real-account data and does not weaken the authenticated server-side ownership checks.

## Behavior and data contract

### Profile

- Driver license display fields follow the existing BMS crew record: `licenseNo`, `licenseType` and `licenseExpiry`.
- Emergency-contact fields are the crew record's `emergencyName` and `emergencyContact`.
- The signed-in role controls which profile sections are shown. The server remains the authority for access; hiding a field in the UI is not a permission check.
- The mobile app does not directly edit official license fields when saving emergency-contact changes. Driver renewal submissions are separate pending requests; only Admin approval updates the official expiry date.
- Emergency-contact self-service uses a dedicated self route or an existing route with equivalent server-enforced ownership. The implementation should reuse the current crew record and validation conventions rather than create a second copy of these fields.
- The emergency-contact phone number is required and uses the existing Philippine mobile-number format: a `+63` prefix and 10 digits beginning with `9`. It cannot be null or blank.

### License reminders

- Reminders use the BMS notification system and the driver's own in-app notification inbox, consistent with 0023. No OS push, SMS or email is included.
- Starting within 30 calendar days before expiry, the server creates at most one reminder per driver in each 7-day period through the expiry date. Starting the following day, it creates one separate expired-license notice.
- Reminder creation is server-side and idempotent per driver and expiry event. The mobile app only displays and acknowledges the notice; it does not create expiry notices locally.
- The reminder uses the server's date and expiry value. A phone's local clock or a locally cached license value cannot cause a server notification to another user.
- When a renewal request is pending, reminders continue to use the official expiry date. Approval changes the official expiry date and resets eligibility for the new date.

### License renewal approval

- The driver submits the new expiry date only after renewing. The request is associated with the driver's own crew record and authenticated identity.
- The Admin web workflow shows the driver, current official expiry, proposed expiry and submission time for review.
- The request remains pending until an Admin approves it. Approval updates the official expiry date; submitting a request alone never does.
- A pending, rejected or approved renewal and its status are visible to the driver in Profile. A rejected request includes the Admin's reason and can be edited and resubmitted. Approval refreshes the official expiry value from the server.
- The driver does not upload proof of renewal in this workflow.

### Account ownership and offline cache

- Job order ownership is determined from the confirmed dispatch assignment and the caller's verified identity, following 0022. The mobile app must not replace the authenticated `mine` route with a general list and filter it using display names or client-provided ids.
- Notification ownership is enforced by the notification service for list, read-one and read-all operations, following 0023. A client-side filter alone is insufficient.
- The existing per-device owner marker and account-change database clearing behavior are retained and extended to any newly cached profile fields.
- A failed sync does not replace a good snapshot with an empty or partial response. The app reports sync failure while retaining only the current account's last known data.

## Security and failure behavior

- All self-service routes take the person from the verified access token. No body, query parameter or path parameter may override the target account.
- Authorization is checked on every request, not just when loading Profile. Drivers/helpers cannot edit license data, and one team member cannot edit another's emergency contact.
- Admin license edit authorization is checked server-side using the authenticated Admin role.
- A failed profile read or save is shown as an error. The app must not silently fall back to another user's cached profile or show an unconfirmed save.
- Any detected cross-account result is treated as a data-integrity/security failure: do not save or render the response, retain only the current account's last known good data, and surface a sync error for investigation.
- Offline mode may display cached data only when its recorded owner matches the signed-in user. Emergency-contact changes made offline are not queued unless the implementation defines a conflict-safe, user-visible retry contract.

## Affected areas

| Area | Expected change |
|---|---|
| Mobile `ProfileScreen` and profile data flow | Display driver license as read-only; add self-service emergency-contact editing for drivers/helpers; show expiry reminders |
| Mobile profile and sync stores/repositories | Load and persist only the signed-in person's profile; preserve owner-scoped cache cleanup; submit renewal requests and show their status |
| Mobile job-order sync | Continue to use the authenticated `mine` route; reject invalid responses and never display broad lists |
| Mobile notifications store/service | Continue using account-scoped notification sources; ensure read actions remain scoped to the current account |
| BMS dispatch/crew APIs and schema | Provide or harden authenticated self-service profile reads/updates and renewal requests; enforce role/ownership; keep official license mutation Admin-only |
| BMS notification service | Create and list weekly pre-expiry and one-time expired-license notices for the affected driver only |
| BMS web Admin crew management | Retain Admin editing of driver license details; add review and approval of driver-submitted renewal requests |

No schema change should be made solely to duplicate license or emergency-contact values already stored on the crew records. Add a migration only if the existing records cannot support the accepted behavior.

## Decisions recorded

- License reminders are in-app only. Starting within 30 days before expiry, send one reminder every 7 days; send a separate notice after expiry.
- Emergency-contact phone numbers are required and use the existing Philippine mobile-number format. The driver's license details are not shown to helpers.
- A driver can submit a new expiry date after renewal. The official date changes only after Admin approval.
- If Admin rejects a renewal request, the driver sees the reason and can edit and resubmit. No image or other proof is required.

## Verification plan

- Driver and helper profile tests: correct profile data is loaded for the token identity; official license fields cannot be directly changed by the driver; helper sees no license section; both roles can update only their own emergency contact with a required, valid Philippine mobile number.
- Authorization tests: non-admin official license update is denied; Admin update and renewal approval succeed; a driver/helper cannot read or modify another crew member by substituting ids.
- Expiry tests: no notice for a missing expiry; weekly in-app reminders begin within the 30-day window and do not occur more than once per 7 days; a separate expired notice is sent once; an approved new expiry recalculates reminder eligibility; another driver receives no copy.
- Renewal tests: driver submission creates a pending request without changing official license data; Admin can approve or reject with a reason; the driver sees rejection details, edits and resubmits; approval updates the official expiry. No proof upload is required.
- Job-order isolation: sign in as two drivers and two helpers with distinct assignments; each `/mine` response and device cache contains only the caller's active assignments.
- Notification isolation: create notices for two users; each sees only their own; read-one/read-all cannot change another user's state.
- Device account switching: sign in as user A, sync data, then sign in as user B (including while offline); A's cached profile, job orders and notices never appear in B's session.
- Regression: the existing 0022 job-order sync, 0023 notification behavior, Admin crew editor and seeder mode continue to work.
