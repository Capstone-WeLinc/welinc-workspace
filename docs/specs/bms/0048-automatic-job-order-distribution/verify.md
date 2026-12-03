# Verify: Automatic job order distribution · spec 0048

Steps derived from [spec 0048 acceptance criteria](index.md). Tick only after checked.

## Automated

- [ ] `welinc-backend-bms`: Dispatch typecheck, lint, build and tests pass.
- [ ] `welinc-backend-bms`: Tests prove a complete confirmed assignment immediately marks the web job order Distributed, for both future and current service dates.
- [ ] `welinc-backend-bms`: Tests prove incomplete, unconfirmed, cancelled, released and superseded assignments are not Distributed.
- [ ] `welinc-backend-bms`: Tests prove missed assignment/status updates are caught up idempotently at startup and before relevant reads, without duplicate notices.
- [ ] `welinc-backend-bms`: Tests prove reschedule/reassignment keeps or resets web Distributed status according to whether the team assignment remains confirmed.
- [ ] `welinc-backend-bms`: Completion rejects post-service before the Manila service date even when the job is Distributed to the team.
- [ ] `welinc-backend-bms` and `welinc-mobile-bms`: Tests prove mobile shows future jobs as Pending, unfinished jobs on/after their service date as Ongoing, and completed jobs as Done, independent of web status.
- [ ] `welinc-backend-bms`: Operations counts, team visibility and completion readiness agree with the separate web delivery and service-date rules.
- [ ] `welinc-web-bms`: typecheck, lint, tests and build pass; no Distribution button, dialog or request remains in Operations Job Orders.

## Local workflow

- [ ] Confirm a complete assignment for a future job: web shows Distributed immediately, the assigned driver/helpers see the job and receive existing assignment notices once, and mobile shows Pending.
- [ ] On the Manila service date, confirm web remains Distributed and mobile changes to Ongoing without a new assignment/distribution notice.
- [ ] As the assigned driver, refresh Post Service and confirm the form is available for the now-Ongoing job.
- [ ] Leave a job incomplete past its service date; confirm it stays Ongoing and the driver can still submit post-service until completion.
- [ ] Confirm an incomplete or unconfirmed assignment is not Distributed; complete/confirm it and verify the web status becomes Distributed without a manual action while mobile status still follows the service date.
- [ ] Confirm a cancelled, released or superseded job is never distributed.
- [ ] Stop Dispatch during assignment processing, restart it, and confirm eligible assigned jobs are caught up once without duplicate notices.
- [ ] Reschedule an assigned job to a future date; confirm web remains Distributed if the same team remains confirmed, mobile becomes/remains Pending, and the existing schedule-change notice is sent once. If the assignment is released, confirm it becomes Distributed again only when the replacement team is confirmed.

## Regression

- [ ] Operations still filters and counts Pending and Distributed job orders correctly.
- [ ] Assignment, reschedule, cancellation, job-order detail and existing notice behavior remain intact.
- [ ] Completed mobile jobs remain Done; finalized post-service remains locked. Future Distributed jobs remain Pending in mobile and cannot be submitted to Completion early.
