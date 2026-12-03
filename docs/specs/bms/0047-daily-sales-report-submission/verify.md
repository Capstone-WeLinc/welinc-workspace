# Verify: Daily Sales report submission and finalized post-service sales · spec 0047

Steps derived from [index.md](index.md). Ticked only where checked. Implementation is local; behavior checks remain unticked until exercised.

## Automated

- [ ] Backend BMS audit, lint, build and full test suite pass.
- [x] Backend completion-service TypeScript typecheck passes.
- [ ] Web BMS unit tests, lint and production build pass.
- [x] Web BMS TypeScript typecheck passes.
- [x] Completion Prisma schema validation passes.
- [ ] Tests cover idempotent sale creation, unique linkage, exact money arithmetic, timezone boundaries, method mapping, unpaid add-ons, issue-reported records, full-date submission, authorization and snapshots.
- [ ] Tests prove CS finalization records the reported payment once, requires no Admin payment approval, and updates Amount Paid/Payment status immediately.
- [ ] Report totals and method subtotals reconcile with rows; duplicate IDs and inconsistent totals are rejected or safely ignored.
- [ ] Tests cover repeated submission, snapshot stability and the approved late-sale policy.

## Local workflow

- [ ] Driver submission alone does not create a sale.
- [ ] CS finalization immediately makes exactly one transaction appear on the Manila date, including Issue Reported records.
- [ ] Booking ₱5,000 Cash plus ₱1,200 GCash add-ons produces one ₱6,200 sale, Cash ₱5,000, GCash ₱1,200 and Total Sales ₱6,200.
- [ ] Unpaid add-ons count in gross sale, display as unpaid and are excluded from paid-method subtotals.
- [ ] Booking-time add-ons are not added twice. Down payment is not subtracted from gross sale or counted twice.
- [ ] Live totals include off-page rows; historical date selection returns only that date.
- [ ] Existing In-House/Subcontracted rules remain.
- [ ] CSV/PDF exports include summary and every row for the date.
- [ ] CS submits a report; snapshot includes all rows, summary, submitter and server timestamp.
- [ ] Admin views submitted summary and every row without per-sale approvals.
- [ ] Submission/reopening preserves source transactions and payment history; CS finalization creates the reported payment once without Admin approval.
- [ ] Payment status and Amount Paid update after CS finalization from the recorded booking balance/add-ons paid and down payment; no Admin payment approval is required. UNPAID add-ons remain outstanding.

## Browser review

- [ ] Existing CS page/table remains; send action says **Submit Daily Sales Report**, and confirmation shows date, count and required totals.
- [ ] Admin views submitted summary and all detail rows, including off-page rows.
- [ ] Desktop and mobile remain usable; date controls and export remain available.

## Staging / migration

- [ ] Collection and refund history remain accessible.
- [ ] Historical sales reconcile to the new source; backfill/cutover for already-finalized records is documented.
- [ ] Backend migration/backfill completes before web uses new APIs.
- [ ] Late sales follow the approved policy and prior snapshots remain auditable.
