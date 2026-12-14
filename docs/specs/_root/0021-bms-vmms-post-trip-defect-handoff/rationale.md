# Rationale: BMS to VMMS post-trip defect handoff

## Context

Flow F currently transfers failed-item evidence from a BMS pre-trip inspection to VMMS. A pre-trip check catches defects before dispatch, but it does not record defects discovered after the vehicle has completed its work. A post-trip check completes the daily inspection cycle and gives BMS a chance to prevent a newly discovered defect from reaching the next trip.

## Decision

Define Flow F.2 as a separate post-trip inspection for a completed trip. It uses a distinct BMS inspection identity and post-trip checklist version, while following Flow F.1's bounded, immutable, service-to-service evidence pattern. A failed post-trip check affects the next trip only: BMS keeps the completed trip complete and holds the vehicle from starting another trip until it is reinspected and cleared by an authorized BMS reviewer.

VMMS stores the failed-item report as evidence for Operations review. Its receipt or review does not clear the BMS hold or create maintenance work automatically. Operations may use the existing VMMS maintenance workflow after reviewing the evidence.

Use a distinct VMMS route so the receiver can identify the inspection phase without reinterpreting Flow F.1 payloads. Reuse the candidate `maintenance.inspection-defect.write` permission and BMS service identity only after the owners approve that boundary. Flow F.1 remains unchanged.

## Alternatives considered

- Treat a failed post-trip item as a failure of the just-completed trip: rejected because the inspection occurs after completion; it must not reverse trip history.
- Send all post-trip answers to VMMS: rejected because BMS remains the inspection and audit source, and VMMS needs only bounded failed-item evidence for review.
- Have VMMS create a work order or set the vehicle unavailable on receipt: rejected because the integration is evidence-only and VMMS Operations must decide which existing maintenance action is appropriate.
- Reuse the pre-trip route without a phase discriminator: rejected because it makes inspection phase ambiguous and risks mixing pre-trip and post-trip requirements.
- Let VMMS review clear trip readiness: rejected because BMS owns dispatch and must require its own passing reinspection and authorized clearance.

## Security and privacy

The payload excludes driver identity, customer and booking details, route data, full answers, and attachment content. BMS keeps the actor audit. VMMS authenticates the BMS service and stores only the approved failed-item evidence and its Operations decision metadata. No shared database access is introduced.
