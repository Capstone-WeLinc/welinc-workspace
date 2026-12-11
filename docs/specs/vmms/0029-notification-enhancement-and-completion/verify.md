# Verification

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

Checks below derive from the acceptance criteria in [index.md](index.md). They distinguish code-level evidence from migration, browser, device, and live integration evidence.

The Operations-only schedule-extension review recipient update is not verified
yet. Checked results below predate this change.

## Backend

- [x] Implementation review: cancellation approval/rejection notifies the Operations requester; approved schedule cancellation also notifies the assigned Mechanic that the work order was cancelled.
- [x] Implementation review: assigned Chief Mechanics are included in schedule/work-order lifecycle notifications, overdue events use the schedule's assignee ID (or a unique active Chief match for legacy name-only assignments) so stale person-role snapshots cannot omit them, and they can access their own maintenance inbox notifications.
- [x] Implementation review: user-triggered schedule/work-order notifications filter out the acting user; job and system-originated events remain actorless.
- [x] Unit tests cover stable ordering across timestamp ties, per-source keyset continuation, and a page dominated by one source → AC-2–3.
- [x] DTO/service tests reject malformed cursors, limits, categories, read filters, sources, and UUIDs → AC-3–4.
- [x] Unit tests verify user-scoped list/count/read operations and require current maintenance assignment and a non-deleted schedule → AC-1, AC-4.
- [ ] Verify mark-one-read and read-all are idempotent and legacy routes retain their response shapes → AC-4.
- [ ] Verify producer categories, action metadata, recipient selection, and stable dedupe for maintenance, fuel, and reports; preserve day 1/3/7 stages → AC-5–6.
- [x] Validate Prisma schema and generate the client; inspect the migration without applying it → AC-10.

## Web

- [x] Unit tests cover server unread counts, mark-all, per-item retry, and cursor continuation → AC-2, AC-4, AC-7.
- [x] Unit tests verify Unread/All view changes reset pagination and do not reuse the previous cursor; API category filtering remains covered at the service/API layer → AC-2–3, AC-7.
- [ ] Verify loading, empty, error/retry, retained-data-on-error, and successful refresh behavior → AC-7.
- [x] Unit tests verify known fuel/report actions route locally and unknown action types do not navigate → AC-6–7.
- [x] Unit tests verify a previous account's items and pending responses are hidden after an account switch → AC-1, AC-7.

## Mobile

- [x] Focused service/screen tests cover the unified inbox contract, counts, refresh controls, continuation, and read/read-all actions → AC-2, AC-4, AC-8.
- [x] Hook tests verify stale responses do not leak across account changes and mark-read failures can be retried successfully → AC-8.
- [ ] Verify work-order actions still open only role-authorized VMMS work and critical fuel acknowledgment remains separate → AC-8–9.
- [ ] Verify VRMS screens and behavior remain unchanged → AC-10.

## Runtime and release

- [x] Run focused backend, web, and mobile tests and production/type builds as documented by each repository; see automated evidence below.
- [ ] Test the web inbox and mobile refresh/navigation with local role,
      notification, and stale-sync fixtures; no hosted account is required.
- [ ] Apply the migration to fresh and populated disposable local databases;
      verify existing notifications and read states are preserved.
- [ ] Confirm no SMS or push notification was delivered or configured → AC-10.

## Automated verification completed

## Additional review-workflow notification coverage

- [x] Backend tests cover extension request and decision notifications, eligible Operations recipients, stable per-request dedupe keys, cancellation and completed-log void requests/reviews, maintenance-log unlock requests/reviews, and work-order submission/Chief Mechanic decisions.
- [x] Web notification tests verify request alerts open the scheduling page's pending-extension queue and decision alerts open the matching work order; the reviewer queue opens automatically when pending requests exist.
- [x] Mobile screen tests verify general maintenance notifications show their producer title rather than a generic overdue-escalation label.
- Backend: 13 focused notification/workflow suites passed (120 tests); Nest build passed. Changed-file ESLint had no errors after excluding pre-existing type-constituent and assertion rules; the service still reports one pre-existing unsafe-argument warning.
- Web: 15 focused Navbar notification tests passed; production build and scoped ESLint passed with the existing `react-hooks/set-state-in-effect` rule disabled for the pre-existing account-menu effect.
- Mobile: 3 focused notification suites passed (23 tests); TypeScript and changed-file ESLint passed.
- Push-provider delivery remains rollout integration evidence; local tests stub
  the provider and cover failure, retry, and fallback behavior.

- Backend: `npx prisma validate`, `npm run build`, and focused inbox/fuel/maintenance Jest suites passed (5 suites, 21 tests). Inbox tests cover timestamp ties, uneven-source continuation, filters/validation, user and assignment scoping, and read retries. The migration was inspected but not applied.
- Web: the focused Navbar inbox Vitest suite passed (7 tests), `npm run build` passed, and ESLint passed for the changed Navbar files.
- Mobile: focused notification/search Jest suites passed (4 suites, 40 tests), `npx tsc --noEmit` passed, and ESLint passed for the account-isolation hook and its tests.
- Backend changed-file ESLint passed for the inbox, DTO, controller, maintenance, fuel-escalation, and reports files. `fuel.service.ts` still reports 42 Prettier findings outside the notification changes; that file was not reformatted to avoid unrelated churn.
- `git diff --check` passed in the backend, web, and mobile repositories.

These are code-level checks, not full acceptance evidence. The unmarked checks above still require additional automated cases or authorized browser/device/runtime verification.

## Acceptance-criteria coverage

AC-1–AC-10 are mapped to the checks above. A passing build is not proof of runtime inbox behavior. Migration application and live/device acceptance remain pending until performed in an authorized environment.
