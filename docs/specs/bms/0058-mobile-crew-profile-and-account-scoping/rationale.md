# Rationale: Mobile crew profile and account-scoped data

Decision record for the accepted requirements in [spec 0058](index.md).

## Context

The mobile app already has a Profile and authenticated sync flows for job orders and notifications. Earlier specs define a caller-scoped job-order route (`GET /bms/job-order/mine`) and account-specific notification sources. BMS also stores driver license details and emergency-contact fields on crew records, and the web Admin crew-management flow already handles those fields.

The requested changes bring these responsibilities together in mobile: drivers need to see their license details without editing them, drivers and helpers need to manage their own emergency contact, drivers need a renewal reminder, and all personal operational data must stay tied to the signed-in account on both the server and device.

## Decisions

### License editing stays with Admin

**Let drivers edit their license details in the app: rejected.** The requirement assigns edit authority to Admin. The mobile app will display the driver's license number, type and expiry date as read-only, while authorization for license changes remains enforced by the backend and the existing Admin crew-management flow.

**Hide license data from the driver's profile: rejected.** The driver needs the details to check expiry and arrange renewal. The helper profile does not show driver-only license fields.

### Emergency contacts are self-service

**Reuse the existing crew record: chosen.** BMS already has emergency-contact name and phone fields on crew records. Updating those same fields avoids a second source of truth and keeps the web and mobile profiles consistent.

**Allow the app to choose a crew member id to update: rejected.** The backend derives the driver/helper record from the verified access token and role. A client-supplied id must not let one team member read or update another person's contact.

**Treat hiding edit controls as sufficient authorization: rejected.** The server checks authorization on every read and write. This protects the data if a caller bypasses the app UI or sends a crafted request.

**Use the existing Philippine mobile format and require a phone number: chosen.** The emergency-contact number uses the existing `+63` plus 10-digit mobile input, and is non-null/non-blank. Reusing the established format avoids inconsistent contact records.

### License-expiry reminders belong to the server

**Create reminders from a phone timer or local date comparison: rejected.** A device may be offline, have an incorrect clock, or be signed in under a different account. Server-side reminder creation uses the authoritative license record and can enforce per-driver deduplication.

**Use the existing BMS notification inbox: chosen.** It is already the mobile app's in-app notification path for BMS events and has server-side ownership and read-state behavior. This avoids adding a separate reminder list. OS push, SMS and email are not included.

**Weekly reminders in the 30-day window and a separate expired notice: chosen.** Starting within 30 calendar days before expiry, send at most one in-app reminder per 7-day period through the expiry date. Starting the following day, send one distinct notice for that expiry date. This gives the driver repeated prompts as renewal approaches while avoiding a notice on every scheduler run.

**Use the official expiry date while renewal is pending: chosen.** A pending request does not change the authoritative license record or suppress reminders. Approval updates the official date and recalculates reminder eligibility.

**Persist renewal requests and reminder delivery state: chosen.** These records are needed to queue Admin review, return rejection reasons, and enforce weekly/one-time reminders across scheduler restarts and multiple service instances. Existing driver license and emergency-contact fields remain the single source of truth; the new tables store workflow and delivery state only.

### Driver renewal requests need Admin approval

**Let the driver directly change the official expiry date: rejected.** The driver reports a new date after renewing, but the official value remains unchanged until Admin approval. This preserves the requested Admin control over license records.

**Add a driver-submitted renewal request: chosen.** The driver taps **Renewed**, enters the new expiry date and submits it. The Admin web workflow reviews the pending date and approves it; approval is the only action that updates the official expiry field.

**Require proof of renewal: rejected.** The Admin review uses the driver's proposed expiry date; no image or other supporting evidence is required.

**Return rejected requests with a reason and allow resubmission: chosen.** Admin must provide a reason when rejecting a request. The driver sees that reason, can edit the proposed expiry date and submit it again. The official expiry date remains unchanged unless Admin approves a request.

### Job orders and notifications remain caller-scoped

**Fetch broad lists and filter in the app: rejected.** Client-side filtering is not an authorization boundary and can expose other people's records in responses, logs, or local storage. The app uses the authenticated `mine` and account-scoped notification routes; each backend resolves ownership from the verified token.

**Rely on UI filtering alone: rejected.** Backend list, read and write routes enforce ownership. The UI displays only results from those scoped routes and does not fall back to an all-users endpoint.

**Share one device cache across accounts: rejected.** The mobile app clears the previous account's cached data before a different person uses the app. Offline data is usable only for the account that owns it.

**Erase the current user's useful cache after any sync failure: rejected.** A failed request is not an empty authoritative snapshot. Keep the last known good data for that same account, show a sync error, and never expose that cache to another account.

### Preserve established behavior

- Job-order assignment and active-order rules continue to follow spec 0022.
- Notification aggregation and read-state behavior continue to follow specs 0020 and 0023.
- Seeder mode remains available for development but does not bypass backend authorization for real accounts.
- Existing license and emergency-contact values are not duplicated; the migration adds only renewal workflow and reminder-delivery state.

## Tradeoffs

- Server-side expiry scheduling is more reliable and deduplicable, but requires backend scheduling and tests rather than a mobile-only change.
- Showing a driver their license details in the app increases convenience while making the mobile profile a read-only surface for those fields; the Admin web flow remains the editing surface.
- Supporting offline profile display is useful, but requires an explicit owner marker and cleanup on account changes. Emergency-contact edits are not queued offline in this draft because that would require conflict and retry behavior.
- The current verified `mine` route is the source of truth for assignment ownership. The app should not try to infer identity by comparing display names or by confusing team-record ids with login ids.
