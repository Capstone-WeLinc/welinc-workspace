# 0045. VMMS BMS maintenance-hold caller

**Status**: VMMS B1-B6 caller, review, and outbox code implemented locally on 2026-12-10; changes are unverified. Delivery remains gated on shared-auth grants, owner approval, and joint acceptance.
**Scope**: Connect VMMS schedule create, move, and approved cancellation to BMS maintenance routes B1–B6.

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md). Route contract: [BMS–VMMS integration](../../../integration/bms-vmms-integration.md#flow-b-maintenance-dates-vmms--bms).

## Build contract

- VMMS calls BMS only through the suite gateway using service tokens with audience `BMS`, caller `vmms`, and the documented `schedule.read` / `maintenance.write` scopes. No database sharing or user-token substitution.
- Before scheduling or moving date-based maintenance, VMMS obtains BMS B1 and B2 read results for Operations, then requests the atomic B3 hold before writing the schedule.
- The hold window is inclusive from `startDate` through the derived `expectedReturnDate`: the time-based due date or the odometer-based estimated due date. If the odometer estimate is unavailable, hold only `startDate`; do not infer a longer outage from a service-duration guess.
- Schedule creation or movement must never be reported as BMS-blocked until B4 is accepted. B4, B5, and B6 use a durable ordered outbox. On a failed schedule write, queue B5 release for the acquired hold.
- If B4 expires, request a fresh hold for the same dates and confirm it. If BMS reports a conflict, keep the VMMS schedule record and expose a visible `Needs date check` integration state for Operations; do not silently move or cancel the schedule.
- When Operations approves a schedule cancellation, queue B6 with a monotonically increasing per-work-order event version. Rejected or pending cancellation requests do not remove BMS blocks.
- A move uses B3 for the same schedule ID and B4 to replace the previous block atomically. Existing block removal must not precede confirmation of the new dates.
- BMS conflicts returned from B2/B3 are shown to the Operations user before final confirmation. BMS moves affected bookings only after B4.
- Persist request/hold/event IDs, attempt state, response/error category, and timestamps for recovery and Administration. Do not store booking customer details in VMMS.

## Acceptance criteria

1. B1 and B2 results are available to Operations for the selected vehicle and date window; B2 remains a preview only.
2. B3 reserves the proposed range atomically before the schedule is committed. A hold conflict prevents schedule creation or movement and shows the conflicting work.
3. A successful schedule write is followed by retryable B4 confirmation; a failed write queues B5 release.
4. A move preserves the previous BMS block until BMS confirms the replacement.
5. A cancellation removes a BMS block only after an Operations cancellation is approved and B6 succeeds.
6. Expired B4 holds are reacquired. A second conflict raises an Operations-visible `Needs date check` state and retains the VMMS schedule.
7. Delivery failures are observable and retryable; events for one schedule are delivered in order.
8. No BMS call can change the VMMS schedule, vehicle status, or odometer.

## External gates

- Shared auth must grant the documented scopes to `vmms` for audience `BMS`; this change does not edit `welinc-auth`.
- BMS remains the route owner. Joint route/payload acceptance, deployed gateway access, and runtime acceptance remain required.
- Do not enable live delivery merely because the VMMS caller code exists.
