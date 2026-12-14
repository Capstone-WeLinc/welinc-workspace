# Verification: BMS to VMMS post-trip defect handoff

Implementation status is separate from contract approval and acceptance. Do not enable delivery or claim joint operation based on local tests.

## BMS

- [ ] Complete a trip and verify BMS prompts for the post-trip checklist tied to the completed trip and trip-start vehicle.
- [ ] Verify canceled and unstarted trips do not require a post-trip checklist.
- [ ] Complete an all-pass inspection and verify full answers and audit data stay in BMS with no VMMS event.
- [ ] Complete an inspection with failures and verify BMS retains all answers, creates exactly one immutable outbox event, and holds the vehicle from the next trip without changing the completed trip.
- [ ] Verify the hold clears only after a passing reinspection and authorized reviewer clearance with a reason, independently of VMMS delivery and review.
- [ ] Verify identical retries reuse the same event ID/body; changed content conflicts and cannot overwrite an accepted event.

## VMMS

- [ ] Verify the post-trip route requires the BMS service identity, VMMS audience, and approved inspection-defect scope; reject user tokens and unauthorized callers.
- [ ] Verify valid failed-item evidence is stored as Pending Operations review and `202 Accepted` is returned only after durable receipt.
- [ ] Verify one review per `inspectionId`, even when a retry uses another event ID.
- [ ] Confirm and dismiss a report with an Operations reason; verify neither action automatically creates a finding, work order, schedule, status change, odometer update, or BMS readiness change.
- [ ] Verify invalid vehicle IDs, checklist versions, item codes, severities, timestamps, lengths, item counts, duplicates, and unexpected payload fields are rejected.

## Joint acceptance

- [ ] Approve payload, endpoint, scope, retention, retries, bounds, correction/supersession policy, and status semantics with BMS, VMMS, and shared-auth owners.
- [ ] Apply migrations and client grants in an authorized test environment, deploy both systems, and only then enable the post-trip sender.
- [ ] Run the BMS and VMMS scenarios together and record runtime evidence. Keep the flag off until this acceptance is complete.
