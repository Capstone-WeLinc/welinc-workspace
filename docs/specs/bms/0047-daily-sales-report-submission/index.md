# 0047. Daily Sales report submission and finalized post-service sales

**Date**: 2026-12-03  
**Status**: Built locally; branches `BMS/daily-sales-report-workflow` in `welinc-backend-bms` and `welinc-web-bms`; not yet in pull requests  
**Scope**: `welinc-backend-bms` completion service and `welinc-web-bms` CS Daily Sales/Admin Sales Report. No mobile, shared auth, portal or gateway changes expected.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

## Summary

Replace individual collection approval as the gate for Daily Sales with a consolidated daily report. A post-service record finalized by CS immediately creates one sales transaction for its reporting date. CS sees the transaction and updated totals during the day, then submits the complete report to Admin at day end. Admin reviews the report and its details; Admin does not approve each transaction before it appears.

Sale total is booking amount plus post-service trip add-ons. CS finalization records the payment reported by the driver directly; no Admin payment approval is required. Record the booking balance after down payment plus add-ons reported as paid. Add-ons reported UNPAID remain outstanding. Gross sale remains booking amount plus all trip add-ons.

Keep the existing Daily Sales page, summaries, table, date controls, pagination and export. The send action becomes **Submit Daily Sales Report**. The submitted report stores a snapshot of its summary and every transaction row, including rows beyond the visible page.

“CS verifies” in the supplied request means CS finalizes the post-service record under spec 0039, not that Admin verifies a collection.

## User stories

- As CS, I see finalized post-service transactions on the existing Daily Sales report without individual collection approval.
- As CS, I submit the day's summary and all transaction details to Admin at end of day.
- As Admin, I can review a submitted report and reconcile its totals to its transaction rows without approving each sale.

## Acceptance criteria

- **AC-1 — Eligibility:** Only a post-service record finalized by CS under spec 0039 creates a sale. Open records are excluded. Finalized `Issue Reported` records are included.
- **AC-2 — Immediate entry:** Finalization makes the sale available in Daily Sales and refreshes totals without a collection-approval action.
- **AC-3 — Exactly once:** A finalized post-service record has at most one linked sales transaction, including across retries or reprocessing.
- **AC-4 — Amounts:** `Transaction total = booking amount + post-service add-on total`. Store components and total separately. Booking-time add-ons already included in booking amount are not counted again.
- **AC-5 — Payment recording and method breakdown:** When CS finalizes, record the driver's reported booking payment and add-ons reported paid as a payment immediately, without Admin approval. Booking payment method applies to the booking balance after down payment; add-ons method applies to add-ons reported paid. Map current values: Cash/COD → Cash; bank transfer/BDO → BDO; GCash → GCash; Xendit → Xendit. `UNPAID` add-ons are included in sale total but not payment amount and remain outstanding. Payment status and Amount Paid update from the payment recorded at finalization plus the existing down payment.
- **AC-6 — Other summaries:** Preserve In-House/Subcontracted counts using existing classification rules and preserve date selection/history.
- **AC-7 — Reporting date:** A sale belongs to the Manila date of CS finalization. Collection date does not move or duplicate it.
- **AC-8 — Table:** Keep Date, Client, Amount, Cash, BDO, GCash, Xendit, Date of Payment, Invoice No. and Action. Amount is the full sale; Date of Payment is shown when known and must not imply unpaid amounts were collected.
- **AC-9 — Live totals and paging:** Totals and report data cover all eligible sales for the selected date, not just visible rows. Pagination is display-only. CSV/PDF exports include summary and all rows for that date.
- **AC-10 — Submit:** Existing CS send action becomes **Submit Daily Sales Report**. Confirmation shows date, transaction count, In-House, Subcontracted, Cash, BDO, GCash, Xendit and Total Sales.
- **AC-11 — Full snapshot:** Submission stores the summary and every eligible row, including off-page rows. Server derives or validates totals against those rows; inconsistent totals are refused.
- **AC-12 — History:** Store report date, submitting CS user, server timestamp, summary and detailed-row snapshot. Admin can list/open reports. Later live changes do not silently rewrite submitted snapshots.
- **AC-13 — No per-sale approval:** No sale waits for Admin approval to appear/count in live Daily Sales. Admin review is at report level.
- **AC-14 — Preserve sources:** Daily report submission does not delete/change sales transactions, bookings, post-service records or payment history. CS finalization records the reported payment once and idempotently.
- **AC-15 — Integrity:** A transaction appears at most once per report. Stored transaction IDs and all totals reconcile to included rows.

## Feature design

### Workflow

1. Driver submits mobile post-service details, including reported booking method, trip add-ons and reported add-ons method, as today.
2. CS reviews and finalizes the record.
3. Finalization creates or exposes one sale, immediately reflected in the live report for that date.
4. CS reviews the full date-level report and submits it using the existing send action.
5. The system stores the report snapshot; Admin views its summary and all rows.

### Transaction and report data

Each transaction uniquely links to its finalized post-service and booking records and retains booking number, client/classification, report date/finalization time, payment date when known, booking amount, trip add-on amount, total, reported methods, method subtotals, issue flag, and fields needed for current display/export. Exact schema is an implementation choice; it must be idempotent and traceable. Do not create a collection merely to make a sale appear.

Live report uses every eligible transaction for a date regardless of pagination. Submission stores all rows and summary in an immutable, queryable snapshot with authenticated CS user and timestamp. Empty dates cannot be submitted. Repeated submissions must not duplicate rows or discard prior history.

## Existing behavior to replace

- Replace **Submit [X] Records for Collection Approval** with **Submit [X] Daily Sales Report** and confirmation.
- Remove per-collection approval as a gate for finalized sales appearing/counting in Daily Sales.
- Preserve historical collection/payment records. For this workflow, CS finalization records the driver-reported paid amounts directly; no Admin payment approval is added.
- Keep existing Admin date/range/year views and exports, adapting their source as needed.

## Reporting and edge cases

CS finalization records the driver's reported booking payment and add-ons marked paid directly; there is no Admin approval gate. Payment status and Amount Paid reflect that recorded payment and the existing down payment. Gross sale is booking amount plus all trip add-ons. Do not add down payment again to gross sales. `UNPAID` add-ons remain in gross sale, are shown as outstanding, and are excluded from Amount Paid and paid-method totals.

A sale finalized after its date's report has been submitted must not silently rewrite that snapshot. Surface the late sale in the live report as unsubmitted. CS can submit a new report version for the date; Admin history retains earlier versions and identifies the latest version as current.

## API and data impact

Expected completion-service changes: unique/idempotent finalized-sale record or projection; report submission and row snapshot; routes for live report, submit, history and report detail; CS/Admin authorization; replacement/adaptation of collection-based sales queries and web clients. No mobile API change expected; existing driver fields and server-priced addOnTotal are the sources.

## Not in this change

- Changing the mobile post-service questions. CS finalization records the payment information already submitted by the driver.
- Changing booking amount, down-payment rules, or Paid/Partial thresholds beyond counting the payment recorded at CS finalization.
- Removing historical collection/refund data. The new CS-finalized payment path does not wait for Admin approval; any legacy collection/refund handling outside this path is unchanged.
- Creating a new sales page, redesigning the existing report, automatic submission or Admin report approve/reject actions.

## Affected repositories

| Repository | Area | Expected change |
|---|---|---|
| `welinc-backend-bms` | completion work/collections | idempotent sales creation, reporting queries, submission/history APIs and authorization |
| `welinc-backend-bms` | completion Prisma schema/migrations | transaction and report snapshot storage, unique links |
| `welinc-web-bms` | CS Daily Sales | live report and end-of-day submission; remove per-sale approval UI |
| `welinc-web-bms` | Admin Sales Report/history | new report source and submitted-report review with all rows |
| `welinc-web-bms` | API/types/export | date-level summary/details; export all rows |

Exact paths are confirmed during implementation after approval.

## Deploy notes

Deploy backend schema/API before web. Migration/backfill must preserve collection history and report access. Detailed sequencing belongs in implementation review/deploy checklist.
