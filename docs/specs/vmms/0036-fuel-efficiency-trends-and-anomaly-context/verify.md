# Verification — 0036 Fuel efficiency trends and anomaly context

## Build checks

- Build `welinc-web-vmms` and `welinc-backend-vmms` after implementation.
- Review generated Prisma client/schema compatibility and migration SQL.
- Do not claim the migration ran against staging unless that is separately
  observed.

## Acceptance checks

1. At narrow and wide card widths, long KPI labels wrap and never overlap the
   icon/value.
2. Apply a date period and Fuel Log station/search filters. Efficiency totals
   and buckets change with the period only, not with Fuel Log filters.
3. Confirm voided, partial-tank, invalid, and empty-cycle records do not create
   zero-valued efficiency buckets; counts reflect valid cycles only.
4. Change the anomaly threshold, create a qualifying finding, and confirm its
   response includes the threshold and prior-cycle sample count used then.
5. Change the threshold again and confirm the existing finding retains its
   original snapshot.
6. Confirm legacy findings with null snapshots show unavailable context.
7. Verify Open, Resolved, and All anomaly states are bounded by linked fill-up
   date; detection date remains separately visible.
8. Confirm Admin, Operations, and Chief Mechanic role-specific actions,
   attachments, notifications, and repair referral behavior remain intact.

## Evidence status

- Passed: production build in `welinc-web-vmms`.
- Passed: Prisma client generation and production build in
  `welinc-backend-vmms`.
- Passed: TypeScript compile of the modified relational demo seed.
- Passed: Impeccable detector on the changed web components (no findings).
- Not run: tests (not requested), database migration application, browser
  acceptance, and staging verification.
