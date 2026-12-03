# 0049. Rationale: Admin Sales Report uses submitted daily snapshots

Decision record for [index.md](index.md). The index is the build contract.

## Context

Spec 0047 made CS submit one end-of-day report snapshot for Admin to review. CS's live Daily Sales is intentionally populated as records are finalized, before the daily report is submitted. The Admin Sales Report describes itself as an aggregate of submitted reports, but it currently reads live sales range/year data. As a result, Admin can see a sale before CS submits it.

## Decision 1: Admin's source of truth

### Option 1: Keep reading live sales

**Pros:** Admin sees newly finalized transactions immediately.

**Cons:** This bypasses the CS submission boundary and makes the report appear submitted when it is not. Late changes can also make Admin's aggregates differ from the snapshot CS submitted.

**Rejected.**

### Option 2: Use submitted snapshots (chosen)

**Pros:** Admin sees exactly the data CS submitted. Live CS review remains available. The same immutable rows can drive summary cards, tables, period details and exports.

**Cons:** A new transaction or refund is not visible in Admin until CS submits a new report version for that date.

**Chosen.**

## Decision 2: one aggregate version per report date

### Option 1: Aggregate every submitted version

**Pros:** Every submission is represented in aggregate history.

**Cons:** Resubmissions would count the same date's sales more than once.

**Rejected.**

### Option 2: Use only the latest submitted version per date (chosen)

**Pros:** Period totals represent the current report for each date without duplicating previous versions. Earlier versions stay available through Submitted Daily Reports.

**Cons:** A resubmitted date replaces its earlier version in aggregate views, although the earlier version remains accessible in history.

## Decision 3: keep CS's live workflow separate

The submission boundary belongs between CS and Admin. CS must still see finalized sales and totals while preparing the report. The change is limited to Admin's aggregate data source; it does not delay CS visibility or alter payment recording.

## Decision 4: consistent period views

Daily, Weekly, Monthly, Yearly, monthly detail and exports must use the same submitted-only source. Filtering only the main table would leave totals or exports exposing unsubmitted transactions, so the backend range and yearly queries must enforce the rule too.

## Decision 5: retire the old collection-approval workflow

The current CS Daily Sales page submits an end-of-day report snapshot; it no longer submits individual collections for approval. Post-service finalization records the reported collection directly. The collection approval cards, counts and history entries are shown in both Admin and CS Approvals/Dashboard experiences. They belong to the previous workflow and leave old pending requests looking like unpaid work that still needs action.

Remove collection verification from Admin and CS Approvals and Dashboard interfaces, and disable the obsolete CS collection-submission and Admin verify/reject entry points. During deployment, change existing `PENDING` and `VERIFYING` collection records to `WITHDRAWN`, preserving their data and audit history. Do not delete them or count them as verified sales or payments. Keep booking and crew approvals, verified collection records, refund requests, and refund processing intact.

This is a workflow retirement, not a change to payment amounts or the report snapshot boundary. If a pending record is encountered during cleanup, it is withdrawn rather than silently promoted to verified because its payment cannot be established from the old approval state alone.

## Legacy compatibility

Historical dates with a legacy submission record but no stored report snapshot remain reportable. Reconstruct their submitted rows using the existing submission timestamp boundary; current live rows after that timestamp must not be added to the legacy snapshot.
