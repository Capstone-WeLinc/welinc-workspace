# Verify: the Services filter finds "Office Pull out" · spec 0044

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `welinc-backend-bms-analytics-ai`, as its CI runs them: `npm audit --omit=dev --audit-level=high`, `prisma generate`, `typecheck`, `lint:ci`, `build`, `test:auth` (73) and `npm test` (32, including the new test) pass

## Locally

- [x] The Daily report (today) and the Monthly report (four periods), and the Operational Report, were compared before and after the change for 9 Services filters: All, the four services, the stored spelling "Office Pull Out", two other spellings, and a name that matches nothing.
  - **Unchanged:** 39 answers, byte for byte.
  - **Fixed:** 15 answers. Each spelling of "Office Pull out" now gives exactly the old answer for "Office Pull Out". For 2026 that is 138 trips and ₱893,580 revenue, where it was 0 and ₱0.
- [x] On the Reports page, the Monthly Report with "Office Pull out" shows 138 trips and ₱893,580 for 2026. The Daily Report shows none, correctly: today's two bookings are other services

## Staging

- [ ] The Daily and Monthly reports with "Office Pull out" show its bookings
