# Verification: VMMS maintenance schedule feed for BMS

Status is tracked separately from implementation. No new-flow item below is marked complete until its source and observable behavior are verified.

## VMMS implementation

- [ ] VMMS schedule create, edit, completion, and cancellation do not call BMS and still save when BMS is unavailable.
- [ ] The create-schedule UI has no BMS preview, availability warning, or save-anyway branch.
- [ ] The authenticated BMS-only feed returns ID-ordered pages capped at 100, includes current active and inactive schedule snapshots, and omits costs and mechanic/checklist data.
- [ ] Per-schedule feed version increments on vehicle, maintenance-date, status, work-order number, and deletion changes.
- [ ] Repeated pagination and a schedule update between pages converge on the newest version without losing the schedule.
- [ ] Only service client `bms`, with audience `VMMS` and scope `maintenance.schedule.read`, can read the feed.
- [ ] Automated API, schedule workflow, authorization, migration, and pagination checks pass.

## BMS-owned consumer and joint acceptance

- [ ] BMS owners reconcile active holds created by the superseded B1-B6 contract during rollout before disabling legacy handling.
- [ ] BMS traverses the feed pages and records the highest applied version per VMMS schedule.
- [ ] BMS creates a local provisional block before dispatch can assign the vehicle after an active schedule is ingested.
- [ ] BMS review confirmation promotes the local block and handles affected Bookings, Job Orders, Operations and Customer Support notifications.
- [ ] BMS rejection, overlap, or feed outage leaves the VMMS schedule intact and does not release the provisional block; BMS shows the unresolved review or stale-feed state.
- [ ] A newer VMMS moved, cancelled, completed, or deleted version updates or releases the BMS block.
- [ ] Shared-auth grant and gateway route are deployed by their owners; joint runtime acceptance verifies the schedule-save/read/review/dispatch race.

## Legacy implementation status

The legacy synchronous B1-B6 preview/hold implementation was present when this checklist was first revised. VMMS source changes now remove that schedule dependency and add the read-only feed, but no checklist item is marked complete until the corresponding behavior is verified. BMS spec 0072 and BMS-owned checklists remain with the BMS group.
