# Verify: Work-order queue visibility

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

Steps derived from the acceptance criteria in [index.md](index.md).

- [ ] Verify cancelled work orders are excluded from the backend Mechanic/Chief
      list response and from mobile assigned/supervised lists, counts, and
      status filter options, including with cached rows; Admin/Operations still
      retain history access.
- [x] Unit-check active classification for `IN_PROGRESS`, `DONE`, overdue
      progress, and overdue queued work.
- [x] Verify a queued order shows the blocking order number/status and opens
      the blocker without activating the queued order.
- [ ] Verify vehicle details show active and queued orders, each queued
      status, and its due date or due odometer.
- [x] Verify Dashboard active count and distinct-truck count exclude queued
      `PENDING`, `DUE`, and non-progress `OVERDUE` work.
- [ ] Verify due/overdue totals remain visible and work-order status labels
      remain textual at narrow and wide widths.
- [x] Mobile queue helper tests cover same-truck `IN_PROGRESS`, `DONE`/review,
      and in-progress `OVERDUE` blockers; queued overdue and other-truck orders
      do not block. They also verify the queued status and scheduled date remain
      unchanged and the blocker cue includes its order number/status.
- [ ] Render the local mechanic work-order screen with a cached blocker;
      assert the visible cue and disabled Start button. Remove the blocker from
      the fixture, refresh, and explicitly start without changing due data.
- [ ] Verify the server start-guard message still names a blocker that is not
      present in the mobile cache.
- [ ] Verify an odometer-based order cannot start below its due threshold, or
      when current/due odometer data is missing, through web, mobile, and a
      direct API request; confirm the queued status and work-order data remain
      unchanged. Confirm start succeeds at or above the threshold when all
      other guards pass.
- [ ] Verify web and mobile explain the current and due odometer readings and
      disable the start action while the odometer threshold is not reached.
- [x] Web TypeScript and production build: `npm run build` passed; focused
      ESLint for Vehicles, Work Orders, and Dashboard passed.
- [x] Web tests: `WorkOrderQueueCue.test.tsx` (8 tests) and full web Vitest
      suite (10 files, 72 tests) passed.
- [x] Mobile repository checks: `npx tsc --noEmit` and `npm test` (65 suites,
      446 tests) pass. The focused queue suite has 5 passing tests. Native
      visual acceptance remains unverified.
- [ ] Run local component tests for vehicle details, Work Orders, and Dashboard
      with active, queued, awaiting-review, and overdue fixtures at narrow and
      wide viewports; assert due/overdue totals and textual status labels.
