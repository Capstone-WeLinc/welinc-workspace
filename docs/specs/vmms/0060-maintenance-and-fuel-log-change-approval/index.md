# 0060. Maintenance and fuel log change approval

**Status**: Implemented; pending verification
**Scope**: Protect persisted maintenance and fuel records with reasoned, reviewed edits and voids.

## Behavior

- Operations requests edits and voids for persisted logs with a required reason. The saved record remains unchanged while the request is pending.
- Admin reviews each Operations request and records an approval or rejection. Admin-initiated requests require approval by a different Admin.
- Approval of an edit request grants Operations one audited edit within a 15-minute window, matching the maintenance-log unlock flow. Expired, rejected, pending, or consumed requests do not authorize changes.
- Approval of a void request marks the record voided, retains it in history, and excludes it from operational totals and derived calculations. A void reason and request/review metadata remain available in the audit trail.
- Scheduled work that never occurred continues to use cancellation. Deleting a persisted log is not supported.
- Web inbox notifications cover workflow requests and review decisions. Email is an optional web preference for these events; they do not queue mobile push notifications.
- Fuel log notifications link to the affected fill-up. Maintenance log notifications link to the affected log.

## Acceptance criteria

1. Operations cannot directly edit or void a persisted fuel or completed maintenance log.
2. Admin can approve or reject Operations requests. An Admin cannot approve their own request.
3. Every request requires a reason; rejection requires a reviewer reason.
4. Editing retains the one-time, 15-minute approval window and records before/after values.
5. Voiding preserves history and removes the record from active totals only after approval.
6. Pending requests prevent conflicting edits, voids, or duplicate requests.

## Affected repositories

- `welinc-backend-vmms`: request/review persistence, authorization, audit enforcement, notifications, web email preference delivery, and no-push routing for workflow events.
- `welinc-web-vmms`: request/review/edit experiences, notification preferences, and direct links for maintenance and fuel logs.

## Implementation status

- Backend request, review, edit-unlock, audit, and void flows are implemented for maintenance and fuel logs.
- Web interfaces expose request and review actions, show pending status, and retain logs instead of deleting them.
- Database migrations add fuel change-request history, maintenance cancellation requester roles, and the web workflow email preference.
- Workflow request/review notifications are always in the web inbox. Users can opt into email from the web notification settings; these events do not queue mobile push.

## Verification status

- Automated tests and runtime acceptance have not been run.
