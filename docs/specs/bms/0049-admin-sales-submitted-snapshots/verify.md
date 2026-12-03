# Verify: Admin Sales Report uses submitted daily snapshots · spec 0049

Steps derived from [spec 0049 acceptance criteria](index.md). Tick only what was actually checked.

## Automated

- [ ] Backend BMS typecheck, lint, build and full test suite pass.
- [ ] Web BMS typecheck, lint, tests and production build pass.
- [ ] Range tests confirm live rows are excluded in submitted-only mode and latest snapshots are selected once per report date.
- [ ] Yearly tests confirm only latest submitted report versions contribute to monthly totals.
- [ ] Legacy submission tests confirm reconstructed rows stop at the recorded submission time.
- [ ] Snapshot history tests confirm older versions remain unchanged and accessible.
- [ ] Backend tests confirm the retired CS collection-submission and Admin verify/reject endpoints are disabled while daily report submission, verified collection history, and refund operations remain available.
- [ ] Cleanup check confirms every pre-existing `PENDING` or `VERIFYING` collection is changed to `WITHDRAWN`, records/audit data are retained, and a repeated cleanup is safe.
- [ ] Admin and CS Approvals and Dashboard no longer show collection verification counts, cards, filters, links, or actions; booking/crew and refund approvals continue to work.

## Local workflow

- [ ] Finalize a post-service transaction for today's date without submitting the daily report. Confirm it appears in CS Daily Sales and does not appear in Admin Daily, Weekly, Monthly or Yearly views.
- [ ] Submit today's report. Confirm the Admin Daily view shows the submitted rows and totals.
- [ ] Confirm Weekly and Monthly totals include only dates with submitted reports in the selected range.
- [ ] Submit a second version for a date. Confirm aggregates use the second version once, and history still opens both versions independently.
- [ ] Finalize another transaction after submitting the date. Confirm it stays out of Admin until the next version is submitted.
- [ ] Confirm refunds and post-service rows appear in Admin only when included in the submitted snapshot.
- [ ] Export a period and confirm its rows and totals match the submitted snapshots shown on screen.
- [ ] Confirm dates without submissions contribute zero rows and zero totals.
- [ ] Confirm CS Daily Sales has only the daily report submission workflow and no individual collection submission action.
- [ ] Confirm withdrawn legacy collection records cannot be verified or counted as paid, while verified collection records and refund requests remain accessible.

## Regression

- [ ] CS can still review live finalized transactions and submit the full report.
- [ ] Admin report history still lists all submitted versions and opens the selected stored snapshot.
- [ ] Report reads do not mutate transactions, payments, refunds or snapshots.
- [ ] Legacy submitted reports remain visible using their original submission timestamp cutoff.
