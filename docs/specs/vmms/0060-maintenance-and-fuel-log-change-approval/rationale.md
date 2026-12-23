> Historical decision record. The current contract is [Module 4](../0053-work-order-inspection-return/index.md), based on VMMS repository behavior.

# Rationale

Persisted maintenance and fuel records affect operational history and reports.
Allowing direct edits or deletion makes it difficult to review why a record
changed and can silently alter derived totals. A reasoned request and separate
Admin decision preserve the original record until an authorized decision is
made and retain an audit trail afterward.

## Decision

Use one review model for maintenance-log edits/unlocks and maintenance or fuel
voids. Operations submits a reason; Admin approves or rejects. An Admin's own
request requires a different Admin. Approved edits use the existing one-time,
15-minute maintenance unlock, while approved voids retain the record in
history and exclude it from active calculations. Scheduled work that never
occurred continues to use cancellation.

Keep workflow events in the web inbox. Email is optional for these events;
they do not create mobile push deliveries. This keeps review evidence in the
VMMS-owned workflow and avoids treating a notification as authorization.
