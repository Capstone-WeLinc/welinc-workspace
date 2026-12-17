# 0063. BMS post-trip defect handoff

**Status**: VMMS-side source implementation complete; partner contract activation and joint runtime acceptance remain pending.
**Scope**: Distinct VMMS intake and Operations review for failed BMS post-trip inspection items.

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md). Cross-system proposal: [root spec 0021](../../_root/0021-bms-vmms-post-trip-defect-handoff/index.md). Existing pre-trip flow: [VMMS spec 0031](../0031-bms-vmms-operational-handoffs/index.md).

## Contract

- `POST /vmms/integrations/bms/post-trip-inspections` accepts failed-item evidence from the exact BMS service identity under the candidate `maintenance.inspection-defect.write` scope.
- Require UUID event and vehicle IDs, bounded non-empty inspection and trip IDs, a supported checklist version, a UTC completion instant, and one or more unique failed item codes with the expected severity and bounded notes.
- Store a durable `POST_TRIP_DEFECT` handoff as `PENDING`; exact event retries return the original result. A second event ID for the same inspection cannot create another review.
- Operations can confirm or dismiss with a reason. Decisions only record the review audit; they do not alter vehicle, odometer, schedule, work-order, or BMS dispatch state.
- The web review queue presents the trip, inspection, checklist version, completion time, failed items and severity, and the existing VMMS maintenance next step.
- The route never receives driver identity, customer or route details, full checklist answers, or attachments.

## Activation boundary

The BMS/VMMS owners must approve the post-trip checklist mapping, payload bounds and correction behavior; shared-auth must approve the grant. BMS sender implementation, deployment, delivery enablement, and joint runtime acceptance are outside this VMMS change.
