# 0079: Rationale

## Problem

The BMS mobile app needed a visual style consistent with VRMS/VMMMS OneUI, as well as consistent status meanings so users can distinguish work in progress, items needing attention, and completed work.

## Decisions

- Align BMS mobile auth, profile, navigation, page backgrounds, cards, text and headers with the VRMS/VMMMS OneUI visual direction while leaving web and desktop unchanged.
- Use grey for a job order that has not started, blue for active or awaiting review,
  amber for revision or issue attention, green for successful completion, and red for
  unsuccessful delivery feedback.
- Keep post-service workflow status distinct from record synchronization state. For
example, a record can be Pending Verification while separately showing that it is waiting to send.
- Show Issue Reported as an additional amber badge when the record flag is set; it does not replace the record's workflow status.
- Do not add Cancelled to the mobile job-order model. The current mobile type and local database constraint do not represent that state, so supporting it requires a separate API and persistence change.
- Preserve the existing grey treatment for withdrawn and offline/sync-pending leave states.
