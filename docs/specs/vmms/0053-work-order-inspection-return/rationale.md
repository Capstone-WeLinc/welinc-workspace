> Historical decision record. The current contract is [Module 4](../0053-work-order-inspection-return/index.md), based on VMMS repository behavior.

# Rationale

## Context

The current work-order API stores the latest execution and inspection
checklists in `workOrderProgress`. Chief review accepts Pass/Failed results and
supports approval, rejection, and repair. The current Returned tab groups
orders sent back for repair or rejection, while individual review history is
not retained. The user requested a separate Not Checked outcome for incomplete
maintenance and multiple return/reinspection cycles.

## Options considered

1. Add a new persisted schedule status and approval enum for Returned and
   Not-Checked.
2. Reuse the existing in-progress / return lifecycle and store explicit
   outcome history in the existing progress JSON, exposing Returned through
   the existing workflow label and queue.

## Decision

Choose option 2. It matches the existing Returned tab and avoids an enum
migration and compatibility changes to schedule consumers. The current
inspection result and remarks remain available to older clients; a new
append-only review-history array records each cycle's item outcomes, remarks,
actor, and time. Outcome-specific API validation and transition rules ensure
Failed and Not Checked retain different meanings and UI feedback.

## Decision record

- The user requested separate Failed and Not Checked behavior, preserved
  history, and repeated cycles across frontend, backend, API, and database as
  necessary.
- Returned items must stay isolated for both Mechanic and Chief Mechanic
  during the return cycle. The Chief Mechanic must enter part name, quantity,
  and unit price for each returned item before approval, including when the
  mechanic marks the item Checked.
- Existing VMMS architecture provides an assigned-mechanic return path and a
  Returned queue; the slice extends that path to incomplete work without
  changing role assignments or the schedule enum.

