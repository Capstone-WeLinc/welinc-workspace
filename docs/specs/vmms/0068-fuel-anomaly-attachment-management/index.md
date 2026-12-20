# 0068. Fuel anomaly attachment management

**Status:** Implemented; automated local checks passed; runtime acceptance pending
**Scope:** [Fuel expenses and anomaly handling](../../../scope/vmms/index.md#5-fuel-expenses-and-anomaly-handling)

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## Summary

Set a clear attachment capacity for each fuel anomaly and allow Operations to
remove an incorrect or obsolete report. Keep stored files private and preserve
the attachment's addition and removal in the anomaly timeline and audit log.

## Contract

- An anomaly may have up to five attached files. Each file remains limited to
  10 MB and the existing PDF, JPG, and PNG formats.
- Enforce the count at the backend, including concurrent uploads. Reject a
  sixth upload with a conflict response and a clear message.
- Operations may delete an anomaly attachment from the anomaly card after
  confirming the action. Admin and Chief Mechanic retain download access but
  cannot add or delete attachments.
- Delete both the private stored object and its attachment metadata. Record an
  `ATTACHMENT_REMOVED` anomaly history event with actor, timestamp, name, and
  attachment ID; record the same action in the fuel audit log.
- Show the attachment count and limit. Truncate long names in the row while
  keeping the complete name available to assistive technology and on hover.
- Preserve the current Day 3 upload eligibility and open-anomaly restriction.

## API

- `DELETE /fuel/anomalies/:id/attachments/:attachmentId`
- Operations-only; returns `{ "deleted": true }` after storage and metadata
  removal succeeds.
- Existing authenticated download route remains available to Admin,
  Operations, and Chief Mechanic.

## Acceptance criteria

1. The UI displays attachment capacity and disables upload at five files.
2. The backend rejects a sixth file, including a concurrent sixth upload, and
   leaves no extra stored object or attachment metadata.
3. Operations can confirm deletion; successful deletion removes the file and
   metadata, refreshes the card, and records an audit and timeline event.
4. Other existing role rules, file size/type checks, and Day 3 eligibility
   remain enforced.
5. Long filenames fit the attachment row, and the full filename remains
   accessible and available as a tooltip.

## Affected repositories

- `welinc-backend-vmms`: upload count enforcement, delete route, storage and
  audit/history handling.
- `welinc-web-vmms`: capacity display, upload disablement, delete confirmation,
  and compact attachment names.
