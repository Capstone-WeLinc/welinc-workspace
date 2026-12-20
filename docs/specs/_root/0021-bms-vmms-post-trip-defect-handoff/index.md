# 0021. BMS to VMMS post-trip defect handoff

**Status**: Decisions approved by the BMS and VMMS owners (reported 2026-12-20): the post-trip trigger, the vehicle-level next-trip hold, reinspection by a passing pre-trip inspection plus authorized clearance, and reuse of the pre-trip item codes. The BMS design is [BMS spec 0085](../../bms/0085-post-trip-inspection-vmms-defect-handoff/index.md); the VMMS receiver exists in VMMS source. Still pending: shared-auth owner confirmation of the shared `maintenance.inspection-defect.write` scope, the correction/supersession rule, retention and bounds, the BMS implementation, and joint acceptance. Delivery stays disabled until those are complete.

**Scope**: Add Flow F.2 to the shared BMS–VMMS operational-handoffs contract. BMS captures a post-trip vehicle inspection as part of its daily operating routine and sends failed-item evidence to VMMS for Operations review. This complements the existing Flow F.1 pre-trip inspection handoff.

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Contract

1. **Post-trip timing:** After BMS records a trip as completed, it prompts the assigned Driver to complete the versioned post-trip inspection for the same VMMS vehicle and BMS trip. Canceled or unstarted trips do not require a post-trip inspection. The inspection is separate from the pre-trip inspection and has its own `inspectionId` and checklist version.
2. **BMS ownership:** BMS retains the complete answers, actor, timestamps, and audit history. An all-pass inspection remains in BMS and sends no VMMS event. A failed inspection creates one immutable outbox event containing only the agreed identifiers, checklist version, inspection completion time, and failed item codes, severities, and bounded notes. Do not include driver, customer, booking, or route details, full checklist answers, or attachment content.
3. **Next-trip readiness:** A post-trip failure cannot reverse or hold the trip that has already completed. BMS holds the assigned vehicle from starting another trip until a passing reinspection and authorized BMS clearance with a reason. VMMS delivery or review does not clear or decide this hold.
4. **VMMS intake:** Add a distinct `POST /vmms/integrations/bms/post-trip-inspections` route using the candidate `maintenance.inspection-defect.write` scope and the existing BMS service identity for audience `VMMS`. VMMS validates and stores failed-item evidence as Pending Operations review. `202 Accepted` means durable receipt only; it does not confirm the defect, create a work order or schedule, change vehicle status, or affect BMS dispatch readiness.
5. **Idempotency and correction:** Identical retries use the same `eventId` and body. Reusing an event ID with different content returns `409`. VMMS accepts at most one review per `inspectionId`, even if a sender uses another event ID. Correcting accepted evidence requires an approved supersession rule; accepted evidence is never overwritten.
6. **Checklist and severity mapping:** BMS owns the post-trip checklist and stable item codes. Reuse an existing approved severity mapping only for identical item codes and meanings. Any post-trip-specific items require an agreed versioned mapping before delivery is enabled. Severity never relaxes BMS's next-trip hold policy.
7. **Daily routine boundary:** Flow F.2 is a post-trip inspection and defect handoff, not an automatic VMMS maintenance job. VMMS Operations may use the evidence with existing maintenance workflows when appropriate. This flow creates no normalized maintenance finding, schedule, work order, or automatic vehicle-status transition.
8. **Operational gates:** Delivery remains disabled until both system owners approve the payload, route, response, bounds, retention, retry and correction behavior, and shared-auth owner approves the service grant. No joint runtime acceptance is implied by local implementation or documentation.

## Acceptance criteria

1. BMS prompts for a distinct post-trip inspection only after a trip is recorded completed and binds it to the trip-start vehicle snapshot.
2. BMS stores all post-trip answers and audit context. Passing inspections create no VMMS event; a failed inspection creates one durable immutable event.
3. A failed post-trip inspection leaves the completed trip unchanged and blocks the same vehicle from starting a subsequent trip until the BMS reinspection and authorized clearance requirements are met.
4. VMMS durably accepts failed-item evidence into a separate pending Operations review. It does not resolve the defect or mutate maintenance, vehicle, odometer, or dispatch state automatically.
5. The receiver authenticates the BMS service, validates the payload and approved item/severity mapping, deduplicates by event and inspection identity, and preserves accepted evidence against mutation.
6. Flow F.1 pre-trip behavior and its route remain compatible and separate from Flow F.2.
7. BMS delivery stays disabled until owner approvals, deployed grants/routes, migrations, and authorized joint acceptance are complete.

## Related contracts

- [BMS–VMMS operational handoffs](../../../integration/bms-vmms-operational-handoffs.md)
- [VMMS operational handoff design](../../vmms/0031-bms-vmms-operational-handoffs/index.md)
