# Verification

## Acceptance checks

- [ ] Apply the migration to a database with `PENDING` and other maintenance statuses; confirm only the old lifecycle value is renamed and schedule IDs/history remain intact.
- [ ] Create a time-based and an odometer-based schedule before its trigger; confirm API status is `UPCOMING`, web/mobile show “Upcoming”, and analytics counts it under Upcoming.
- [ ] Reach each trigger and confirm the schedule transitions to `DUE`, then `OVERDUE` according to existing rules.
- [ ] Load a work order into the mobile cache before its trigger, then load it after the Manila due date or synced odometer passes the trigger; mobile must show the same Upcoming/Due/Overdue state as web without requiring a fresh server status field.
- [ ] Confirm Upcoming remains startable only under the existing start-date/odometer guard and does not change vehicle availability rules.
- [ ] Confirm review requests and unchecked checklist entries still display Pending.
- [ ] Run backend, web, and mobile type/build checks and targeted lifecycle verification.

## Current evidence

The source changes are complete locally in core and analytics backends, web, and mobile. No migration application, build, or runtime evidence has been recorded; the acceptance checks above remain pending.
