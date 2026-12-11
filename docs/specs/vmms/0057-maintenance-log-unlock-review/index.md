# 0057. Maintenance-log unlock review

**Status**: Implemented in code; runtime acceptance pending
**Scope**: Request, review, use, and audit a temporary edit permission for a closed maintenance log

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Behavior

- Operations can request a one-time edit unlock for a completed or cancelled maintenance log and must provide a reason.
- Admin review shows who requested the unlock, when it was requested, and the request reason before approval or rejection.
- Admin must provide a reason when rejecting. The decision, reviewer, decision time, and rejection reason are retained with the request.
- Approval starts a 15-minute edit window at the approval timestamp. The Operations user can make one audited correction during that window; a request that waited longer than 15 minutes for review still receives the full window after approval.
- Saving the correction consumes the unlock and relocks the log. Expired, rejected, pending, or consumed requests cannot authorize an edit.
- Maintenance-log details show request and decision history, the edit-window expiry or use time, and the reasons supplied by the requester and reviewer.
- Request and decision notifications continue to go to the existing eligible Admin, requester, and assigned Chief Mechanic recipients.

## Acceptance criteria

1. Request creation and Admin review preserve the existing role, closed-log, and reason requirements.
2. The approval timestamp, not request creation time, determines the 15-minute edit window.
3. The review UI reflects the server decision immediately, including reviewer and decision metadata.
4. Admin can inspect the requester and request reason before deciding.
5. Request history identifies the request, decision, reviewer, reasons, active/expired edit window, and whether a correction consumed the unlock.
6. A successful correction is audited and consumes the authorization exactly once.

## Affected repositories

- `welinc-backend-vmms`: return unlock review metadata and enforce the approval-based edit window.
- `welinc-web-vmms`: show decision context and complete unlock history; update the visible state from the server response.
- No BMS, VRMS, mobile, shared-auth, or gateway contract changes.

## Implementation status

- Implemented: backend selects request and review audit fields for maintenance-log history.
- Implemented: the one-time edit authorization is consumed only when an approved unlock is still within 15 minutes of its approval timestamp.
- Implemented: the Admin confirmation includes requester, request time, and request reason; the log history includes reviewer, decision, rejection reason, expiry, and consumption details.
- Implemented: the web page applies the authoritative review response immediately.

## Verification status

- Pending: backend and web build/lint checks.
- Pending: verify request, approval after a delayed review, correction, rejection, and expired-window recovery against the integrated API and UI.
- Not run: automated tests or browser acceptance.
