# 0047. Rationale: Daily Sales report submission and finalized post-service sales

Decision record for [index.md](index.md). The index is the build contract.

## Context

Daily Sales currently mixes a sales report with collections submitted for Admin verification. Verified collections feed sales rows, so a finalized post-service record can wait for a separate payment approval before appearing as a sale.

Spec 0039 made CS finalization the point at which post-service closes and made trip add-ons part of the amount due. The driver reports booking and add-ons payment methods. This revision makes CS finalization record the reported payment directly, without Admin approval, and makes finalized work the source for live sales. CS submits a consolidated daily report for Admin review.

The request calls the CS action “verify.” This spec uses the existing app term “finalize.” Admin review of the report is not individual transaction approval.

## Decision 1: finalized post-service triggers a sale

### Option 1: keep verified collections as the source

**Pros:** Values continue to match recorded collection amounts when they are present.

**Cons:** Finalized work waits for another approval and does not directly represent booking plus trip add-ons as one sale.

### Option 2: one idempotent sale per CS-finalized record (chosen)

**Pros:** Sale appears immediately, is traceable to post-service and includes add-ons once.

**Cons:** The system relies on the driver's payment report as entered and CS's finalization review. It must retain an audit trail and avoid duplicate payment records on retries.

## Decision 2: gross sale and method buckets

Sale is booking amount plus post-service add-on total. Booking amount already contains booking-time extras; only trip add-ons are added. Down payment is part of booking sale and is not subtracted.

The driver-reported booking method applies to the booking balance after the down payment; the reported add-ons method applies to add-ons. An `UNPAID` add-on remains in gross sale, is identified as unpaid, and does not enter a paid-method subtotal.

On CS finalization, record the driver's reported booking balance after down payment plus add-ons whose payment is not UNPAID. Reported methods determine payment buckets. This updates Amount Paid and Payment status immediately, without Admin approval. UNPAID add-ons remain outstanding and may leave the booking Partial; gross sales still includes all add-ons.

## Decision 3: live report and snapshot

Use Manila date of CS finalization. Live totals include all eligible sales regardless of pagination. On submission, persist summary and exact rows together so Admin can reconcile totals and later changes do not rewrite what CS submitted.

## Decision 4: reuse current report pages

Revise CS Daily Sales and Admin Sales Report, retaining date selection, summaries, table and export. Change the source and send action; a standalone page would split this workflow.

## Decision 5: prevent duplication through the source link

A finalized post-service record has a unique relationship to one sales transaction. This makes retries and reconciliation idempotent. The report snapshot also records transaction identities so a sale cannot contribute twice.

## Decision 6: version late additions to a submitted report

A snapshot can become stale if CS finalizes another record for that date after submission. Preserve the original and make the late transaction visible as unsubmitted. CS submits a new version for the date; Admin history retains prior versions and identifies the newest as current. This preserves the report already reviewed and gives the late transaction a clear audit trail.

## Decision 7: finalize records payment; report submission is separate

The user removes Admin approval from this payment workflow. CS finalization persists the driver's reported payment and updates payment status/Amount Paid immediately. The end-of-day report submission is a separate consolidated reporting action; it does not approve or create those payments.
