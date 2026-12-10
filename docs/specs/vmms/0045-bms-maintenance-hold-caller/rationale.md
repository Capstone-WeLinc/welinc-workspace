# Rationale: VMMS BMS maintenance-hold caller

## Context

BMS already implements candidate routes B1–B6 for schedule reads, date checks, atomic maintenance holds, hold confirmation/release, and cancellation. The VMMS integration checklist still has no callers, so VMMS schedule changes do not currently protect BMS dispatch dates.

The user directed VMMS to implement incomplete Flows B, D, E, and F rather than leave them as proposals. Workspace ownership still limits this change to VMMS-owned repositories; BMS routes and shared auth remain owned elsewhere.

## Decision

Implement the documented B1–B6 caller contract in VMMS. Use synchronous B3 for the date reservation that gates a schedule write. Deliver B4/B5/B6 through a durable, per-schedule ordered outbox so transient failures can be retried without losing state. Treat BMS trip conflicts as explicit Operations decisions and keep VMMS records intact if a hold expires or must be reviewed again.

Use the schedule's derived `expectedReturnDate` as the last held date: its target due date for time-based schedules, or its history-based estimated due date for odometer schedules. If no estimate is available, use a one-day hold on the start date. This keeps the BMS range tied to the schedule's visible estimate and avoids inventing a service duration.

## Alternatives considered

- **No BMS integration:** leaves a gap where BMS dispatch can assign a truck already scheduled for VMMS maintenance.
- **Synchronous B4/B5/B6 only:** a network failure after the VMMS database commit could permanently lose confirmation or release. The outbox provides durable recovery.
- **Automatically reschedule or cancel VMMS work after an expired hold:** risks silent operational changes. Instead retain the schedule and request an Operations date review.

## Security and scope

Calls use a VMMS service token and the suite gateway. The BMS database is never read directly. BMS-provided trip data is display-only evidence; BMS alone changes its booking state. Missing shared-auth grants prevent live delivery and must be completed by the owning shared-service group.
