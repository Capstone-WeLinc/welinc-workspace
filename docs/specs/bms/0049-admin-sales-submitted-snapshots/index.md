# 0049. Admin Sales Report uses submitted daily snapshots

**Date**: 2026-12-03  
**Status**: Draft for review; related implementation is local on `BMS/daily-sales-today-only` in `welinc-backend-bms` and `welinc-web-bms`.  
**Scope**: `welinc-backend-bms` completion service and `welinc-web-bms` Admin Sales Report plus the shared Admin and CS Approvals and Dashboard views. No mobile, booking, shared auth, portal or gateway changes are expected.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

## Summary

The Admin Sales Report is described as an aggregate view of submitted sales reports, but it currently reads live sales data. That allows a CS-finalized transaction to appear to Admin before CS submits the end-of-day report.

Use submitted daily report snapshots as the only source for Admin's Daily, Weekly, Monthly and Yearly views. For each report date, use the latest submitted version. A finalized sale remains visible in CS's live Daily Sales, but it does not appear in Admin's aggregates until the date's report is submitted. The Submitted Daily Reports history keeps every version available for review.

## User stories

- As Admin, I see only sales CS has submitted for review.
- As CS, I can continue to review today's live transactions before submitting the day's report.
- As Admin, I see the latest submitted version for each date in period summaries and exports, while earlier versions remain available in report history.

## Acceptance criteria

- **AC-1 — Submitted data only:** Admin's Daily, Weekly, Monthly and Yearly Sales Report views include only transactions contained in a submitted Daily Sales report snapshot. Live finalized transactions that are not in a submitted snapshot are excluded.
- **AC-2 — No submitted report:** If a date has no submitted report, that date contributes no rows and zero totals to Admin's selected period.
- **AC-3 — CS live report remains live:** CS Daily Sales continues to show eligible finalized transactions for the current reporting date before submission. This change does not delay CS totals or require submission for CS to review work.
- **AC-4 — Latest version per date:** When a date has multiple submitted versions, Admin aggregates use only the latest version for that date. The same transaction must not be counted from multiple versions.
- **AC-5 — History preserved:** The Submitted Daily Reports history lists each submitted version and opens its stored snapshot unchanged. Selecting the latest version for aggregates does not delete or alter older snapshots.
- **AC-6 — Late transactions:** A transaction finalized after a report version was submitted remains excluded from Admin's aggregates until CS submits a newer version for that date. After submission, the newer version becomes the aggregate source; the earlier version remains in history.
- **AC-7 — Period boundaries:** Daily, Weekly and Monthly filters select submitted reports by their Manila report date within the chosen inclusive date range. Yearly summaries use the latest submitted report for each date in the selected year.
- **AC-8 — Consistent rows and totals:** Summary cards, transaction tables, pagination, monthly detail, and exports use the same submitted snapshot rows for the selected date or period. No view may mix live data with submitted data.
- **AC-9 — Included transactions:** Refunds and post-service sales appear in Admin only when included in the submitted snapshot. They are counted once according to the snapshot's stored rows and amounts.
- **AC-10 — Source integrity:** Reading an Admin report does not create, approve, remove, or change sales, payments, source transactions, or submitted snapshots.
- **AC-11 — Legacy submitted reports:** A date with only a legacy submission record remains available in Admin, reconstructed only from transactions that belonged to that submission at its recorded submission time.
- **AC-12 — Retire collection verification UI:** Admin and CS Approvals and Dashboard pages do not offer collection counts, a “Collections to verify” card/filter/queue, or verify/reject actions. CS Daily Sales continues to submit the daily report snapshot; it does not submit collections for approval.
- **AC-13 — Withdraw legacy pending collections:** Existing collection records in `PENDING` or `VERIFYING` when this change is deployed are transitioned to `WITHDRAWN` without deleting their records. They are no longer actionable as payment approvals and do not count as collected or paid.
- **AC-14 — Preserve collection history and refunds:** Verified collection records and their related refund workflows remain available. Withdrawing legacy pending records does not change submitted sales snapshots, verified payment amounts, or refund records.
- **AC-15 — Retire legacy collection approval entry points:** The old CS collection-submission path and Admin collection verification/rejection endpoints cannot create or decide collection approvals after this change. The current Daily Sales report-submission endpoint remains available.

## Feature design

### Admin period views

For a requested range, the server finds submitted reports in that range, selects the latest version for each report date, and returns or aggregates their snapshot rows. Yearly totals follow the same latest-version rule month by month. The Admin page applies its existing date and period filters to this submitted-only data source.

### CS and Admin separation

CS's live Daily Sales table, summary, report submission action and snapshot creation remain unchanged. Submitting the report is the boundary that makes its rows available to Admin's aggregate views.

### Report history

The Submitted Daily Reports control remains a full version history. Opening a history item displays that exact saved version, including its summary and transaction rows, regardless of which version is currently used in aggregate views.

### Retire obsolete collection approvals

The former CS collection-submission workflow is no longer part of Daily Sales. CS submits a daily report snapshot; finalized collection records are already recorded by the post-service flow. Remove collection approvals from both Admin and CS Approvals and Dashboard pages, including their counts, queue controls, filters, links and decision actions. At deployment, withdraw existing pending or verifying collection records, keeping them for audit/history and excluding them from verified sales and payment totals. Keep booking and crew approvals, verified collection history, refund handling, and report submission intact. Disable the obsolete collection approval submission and decision endpoints so the retired workflow cannot be reintroduced through direct API calls.

## API and data impact

- The Admin range query must support a submitted-only mode or equivalent dedicated query. The Admin web page must request that mode for period views and detail exports.
- The Yearly endpoint must aggregate submitted report snapshots, selecting the latest version per date.
- Existing CS calls that request live completed sales retain their current behavior.
- No new schema or migration is expected. Existing report and legacy submission records are the source of submitted snapshots.
- The completion service must provide a repeat-safe operational cleanup for `PENDING`/`VERIFYING` collection records (set status to `WITHDRAWN`, preserve the records, and prevent them from being verified later). The deployment procedure must run this cleanup before or with the UI/API retirement.
- Remove collection approval counts, filters, history decision actions, and dashboard links from both Admin and CS experiences while retaining booking/crew approvals, refund approvals, verified collection history, and report snapshot submission.

## Edge cases

- **No submission yet:** A live CS transaction is absent from the Admin report and its totals.
- **Resubmission after a late sale:** Admin aggregates switch to the newest version for that date; the original version remains accessible in history.
- **Multiple dates in a period:** Each date contributes only its own latest submitted version. Dates without a submission contribute nothing.
- **Legacy submission:** The historical submission remains visible using the transaction set fixed by its submission timestamp.
- **Refund:** An Admin aggregate includes the refund only if the submitted snapshot contains it; a later live refund does not rewrite an earlier snapshot.
- **Export:** Exporting a period includes exactly the rows and totals currently represented by its submitted snapshots.
- **Old pending collection:** A pending or verifying collection from the former workflow is withdrawn and is not counted as a verified sale or payment.
- **Verified collection/refund:** Previously verified collections remain in sales history and eligible refund workflows remain available.

## Not in this change

- Changing when CS finalizes post-service or when a sale appears in CS's live Daily Sales.
- Changing report submission, snapshot versioning, late-sale handling, or Admin report history behavior.
- Adding Admin approve/reject actions for individual transactions.
- Changing payment status, Amount Paid, refund authorization or booking completion rules.
- Removing verified collection records, refund handling, or CS daily report snapshot submission.
- Adding database tables or mobile behavior.

## Affected repositories

| Repository | Area | Expected change |
|---|---|---|
| `welinc-backend-bms` | Completion collections/report queries | Return and aggregate the latest submitted snapshot rows for each report date; retain live CS queries and version history |
| `welinc-web-bms` | Admin Sales Report, Admin/CS Approvals and Dashboards | Request submitted-only data for all periods, detail views and exports; remove obsolete collection approval UI for both roles |

## Deploy notes

Deploy the backend query and approval-workflow retirement behavior with the web changes. Run the pending-collection withdrawal cleanup as part of deployment. Verify that a finalized but unsubmitted transaction remains visible to CS but absent from Admin, then submit the report and confirm it appears in Admin. No schema migration is required.
