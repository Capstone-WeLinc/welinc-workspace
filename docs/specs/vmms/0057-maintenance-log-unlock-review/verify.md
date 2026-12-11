# Verification: Maintenance-log unlock review

## Acceptance checks

- [ ] Operations can request an unlock for a closed log with a non-empty reason; unauthorized roles and open logs are rejected.
- [ ] Admin sees the original requester, request time, and request reason before approval or rejection.
- [ ] Admin approval sets the authoritative activation time and shows a 15-minute window immediately in the UI.
- [ ] An unlock approved more than 15 minutes after request creation remains usable for 15 minutes after approval.
- [ ] An edit after the activation window expires is rejected; a new request is required.
- [ ] A successful correction consumes the unlock once, records the audit entries, and displays the consumption time.
- [ ] Admin rejection requires a reason and the history shows reviewer, decision time, and rejection reason.
- [ ] Existing request/decision notifications still reach eligible Admins, the requester, and the assigned Chief Mechanic.
- [ ] Request, approval, rejection, expiration, and consumption history is readable on narrow and wide layouts and remains keyboard accessible.

## Evidence

- Implementation reviewed in `welinc-backend-vmms` and `welinc-web-vmms`.
- Backend/web lint and build verification: pending.
- Automated tests and interactive browser acceptance: not run.
