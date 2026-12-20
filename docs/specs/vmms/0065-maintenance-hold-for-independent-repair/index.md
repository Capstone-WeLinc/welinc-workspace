# 0065. Hold active maintenance during an independent repair

## Purpose

Keep mechanics from continuing VMMS maintenance on a vehicle while an independent VRMS repair ticket is open for that same vehicle. This applies when the repair was created directly in VRMS and has no VMMS maintenance referral or linked schedule.

## Behavior

- An open VRMS repair continues to block starting a queued maintenance work order.
- When a repair opens for a vehicle with a VMMS maintenance work order in progress, VMMS puts that work order on a repair hold. Preserve its mechanic-entered progress and checklist state.
- While the repair remains open, the assigned mechanic cannot edit or submit the held maintenance work order. The web and mobile apps explain that the repair is blocking it and identify the repair ticket when available.
- When one of several repairs closes, keep the hold active while another repair for the vehicle remains open.
- When all repairs close, mark the held work order ready to resume. Do not resume it automatically.
- The assigned mechanic explicitly resumes the work order. Resume clears the hold without resetting the saved progress. The mechanic can then continue and submit through the existing workflow.
- A work order that was already submitted for Chief Mechanic review is not placed on mechanic hold. Its review follows the existing workflow, and repair precedence keeps the vehicle Under Repair until all open repairs close.
- The repair remains independent: do not create a referral, link the schedule to the repair, or change the maintenance work order's normal status solely to represent the hold.
- Keep the hold state in VMMS-owned work-order data and expose it to the assigned mechanic in existing schedule responses. Enforce the hold on the backend as well as in the web and mobile apps; stale or offline clients cannot bypass it.

## Acceptance criteria

1. A direct VRMS repair opening during VMMS maintenance preserves work-order progress and blocks mechanic edits and submission.
2. A queued maintenance work order remains blocked during an open repair and does not auto-start when the repair closes.
3. The web and mobile work-order screens show whether the work is blocked by a repair or ready to resume. The assigned mechanic can explicitly resume only after all repairs close.
4. Resume preserves progress and is limited to the assigned mechanic. It does not start a queued work order or change a submitted work order.
5. With multiple open repairs, closing one does not enable resume; closing the last makes the held work order ready to resume.
6. Duplicate repair events do not duplicate or erase hold state. Repair event handling and hold transitions commit atomically.
7. Vehicle availability remains Under Repair while any repair is open; after the last closes, an active maintenance work order keeps it Under Maintenance.
8. Linked referral repair behavior and Chief Mechanic final verification remain unchanged.
