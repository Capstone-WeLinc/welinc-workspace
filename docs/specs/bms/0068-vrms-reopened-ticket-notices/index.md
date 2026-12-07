# Tell the office again when a repair ticket reopens

Status: built, not yet pushed. Follow-up to [spec 0057](../0057-vrms-repair-integration-backend/index.md) and [spec 0066](../0066-vrms-repair-finished-notice/index.md).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms` (dispatch service only, no migration, no new route).

## Problem

A VRMS Admin can reopen a closed or cancelled ticket ([VRMS spec 0033](../../vrms/0033-admin-status-override/index.md)). BMS already handled it as a normal repair update: the truck's repair details and the "Affected by repair" flags came back. But the bell notices to Operations and Customer Support reused the first notice's `dedupeKey`, and the booking service skips a repeated key, so a reopen produced no new notice.

## Change

- `reopened(previousStatus, status)`: a finished ticket (Closed or Cancelled) back in an open status.
- On a reopen, the "Affected by repair" notice key gets `:reopened-v<eventVersion>`. The first opening keeps its key, so ordinary updates still do not repeat.
- The "Repair finished" notice key gets `:v<eventVersion>`, so finishing a reopened ticket again is told again. A finish still fires only once per transition.

## Acceptance

- **AC-1**: Closing a ticket, reopening it and closing it again gives Operations and Customer Support three distinct sets of notice keys (affected, affected-after-reopen, finished per version).
- **AC-2**: An ordinary update between those (for example In progress to On hold) adds no notice.
