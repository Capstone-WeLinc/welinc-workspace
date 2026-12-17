# Verify: Analytics roadworthiness risk matrix

## Risk score

- [ ] Verify overdue points grow by 15 per schedule and cap at 30.
- [ ] Verify active non-overdue points grow by 5 per schedule and cap at 10.
- [ ] Verify completion-gap points cap at 10 and schedule health caps at 50.
- [ ] Verify each distinct active failed checklist item contributes 5 points,
  capped at 25; duplicate history rows do not double count.
- [ ] Verify a later passing inspection clears the active finding and
  `notChecked` never counts as failure.
- [ ] Verify unresolved repair follow-up contributes at most 10 and is cleared
  only after passing reinspection and closed handoff.
- [ ] Verify recurrence points use distinct resolved-then-referred inspection
  episodes by vehicle over 12 months: 0-1 = 0, 2 = 5, 3 = 10, 4+ = 15.
- [ ] Verify same-item recurrence adds 5 within the 15-point recurrence cap.
- [ ] Verify transport attempts, manual retries, duplicate submissions,
  `FUEL_ANOMALY` referrals, and repeated syncs do not increase inspection
  recurrence.
- [ ] Verify four factors sum to a capped score of 100; existing risk bands
  remain below 40, 40-70, and above 70 pending calibration.
- [ ] Verify an unresolved failure/referral never displays Low Risk and no
  maintenance history displays Not Assessed.
- [ ] Verify the outlook and disclaimer never represent an inspection pass,
  legal roadworthiness certification, or dispatch restriction.

## Priority alerts and UI

- [ ] Verify alert generation for overdue, due-soon, failed checklist,
  unresolved repair referral, and repeat repair conditions.
- [ ] Verify overdue severity stays High when vehicle aggregate score is
  Medium or Low; other alerts use the more urgent trigger or vehicle severity.
- [ ] Verify one alert per current cause across refreshes; referral retries and
  status updates do not create duplicate referral episodes.
- [ ] Verify checklist alerts show item ID/label and finding note; referral
  alerts show ticket/status; recurrence alerts show count and time window.
- [ ] Verify alerts link to the relevant work order/repair handoff when the
  route is available, and group by vehicle without hiding individual findings.
- [ ] Confirm type/severity filters, matrix search/risk filters, factor
  explanations, responsive layout, and live schedule counts.
- [ ] Confirm existing Admin/Operations access, read-only behavior, data
  health, predictions, and reports remain intact.

## Commands and runtime

- [x] Analytics production build and risk-score unit tests pass.
- [x] Analytics authorization and environment test suites pass.
- [x] Web production build, lint, and targeted repeat-repair UI tests pass.
- [ ] Run the full CI workflows for each affected repository.
- [ ] Verify `/analytics/vehicles` and `/analytics/alerts` against a current
  local snapshot containing current, resolved, repeated, retried, and
  fuel-anomaly referral examples.
- [ ] Verify existing DuckDB files upgrade additively without dropping
  analytics tables or snapshots.
- [x] Confirm no core migration, checklist-template change, or mobile change
  was introduced in this implementation.

## Test evidence

- `welinc-backend-vmms-analytics-ai`: `npm run build`; `npm run test:auth`;
  `npm run test:env`; `node --test -r ts-node/register/transpile-only
  test/vehicle-risk-score.test.ts`.
- `welinc-web-vmms`: `npm run build`; `npm run lint`; `npx vitest run
  src/pages/AIAnalytics/AIAnalytics.repeatRepairs.test.tsx`.
- The Analytics repository has no lint script. The passing production build
  runs TypeScript compilation. Full CI and live PostgreSQL/DuckDB integration
  checks remain outstanding.
