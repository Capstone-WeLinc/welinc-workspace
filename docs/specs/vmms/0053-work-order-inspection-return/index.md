# 0053. Work-order inspection outcomes and return workflow

**Status**: Approved for implementation  
**Scope**: [Work orders, checklists, and maintenance history](../../../scope/vmms/index.md#4-work-orders-checklists-and-maintenance-history)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Separate inspection failure from an incomplete inspection and support repeated
mechanic work, return, and chief-mechanic review cycles across VMMS web, API,
and mobile.

## Behavior

- Execution checklist options are Checked and Changed. Not Checked is removed;
  every execution item must be addressed before mechanic submission.
- Chief Mechanic inspection items have exactly Pass, Failed, and Not Checked.
- Pass preserves approval and completion behavior. Failed records a repair
  finding and chief remarks, returns the work to the assigned mechanic for
  corrective action, and requires another inspection after resubmission.
- Not Checked records an incomplete/unperformed item and chief remarks, returns
  the work to the assigned mechanic with the Returned label/tab, and allows
  completion of unfinished maintenance before resubmission.
- Both return paths preserve the work order's vehicle and assigned mechanic.
  The mechanic can resume execution from the Returned state and resubmit for
  chief inspection. Chief Mechanics can repeat any outcome on each review.
- A return exposes only the execution checklist items that caused the return
  (Failed items for repair, Not Checked items for unfinished work). Those items
  restart as Pending with their previous notes and part details cleared; other
  checklist items are hidden from both the mechanic and assigned Chief Mechanic
  for that return cycle.
- Before approval after resubmission, the Chief Mechanic records a part name,
  quantity, and non-negative unit price for every returned item, even when the
  mechanic marks that item Checked rather than Changed. Returned items remain
  included in the parts subtotal.
- Each review is appended to inspection history with its item results, remarks,
  actor, and timestamp. Existing inspection fields remain the current review
  for compatible clients.
- Return and failure are separate outcomes. Existing schedule status and
  approval fields remain compatible; Returned is the work-order workflow label
  derived from the existing in-progress / for-repair or rejected state. No new
  role or direct status-edit route is added.
- Preserve existing role checks, assignment checks, validation, and audit
  behavior.

## Acceptance criteria

1. Mechanic execution UI offers no Not Checked choice and blocks submission
   until every assigned item is Checked or Changed.
2. Chief inspection UI offers exactly Pass, Failed, and Not Checked for every
   item; API validation accepts only these values for a review.
3. Pass approves only when every item passes and retains existing completion
   requirements.
4. Failed requires remarks, records a distinct Failed result and repair
   finding, returns the order to its assigned mechanic, and requires new
   execution submission before review.
5. Not Checked requires remarks, records a distinct Not Checked result,
   returns the order to its assigned mechanic and Returned tab, and allows
   unfinished work to be completed and resubmitted.
6. Repeated Failed and Not Checked cycles retain every earlier result and
   remarks, and every resubmission returns to Chief Mechanic review.
7. Each return shows only the triggering items to the mechanic and assigned
   Chief Mechanic, resets them to Pending, and requires only those returned
   items to be completed and resubmitted.
8. Chief approval requires complete part name, quantity, and unit price details
   for every returned item, including items resubmitted as Checked; its line
   total is included in the work-order material subtotal.
9. Vehicle, assigned mechanic, role authorization, and existing unrelated
   work-order transitions remain intact.

## Affected repositories

- `welinc-backend-vmms`: validate and persist outcome-specific review history
  and return/resubmission transitions.
- `welinc-web-vmms`: remove execution Not Checked and add three chief
  inspection outcomes and return behavior.
- `welinc-mobile-vrms_vmms`: align the mobile maintenance workflow and
  Returned queue with the same contract.
- No shared service or gateway change.

## Delivery status

Implementation and runtime acceptance are pending.

