> Historical decision record. The current contract is [Module 8](../0021-analytics-data-readiness-and-ai-evidence/index.md), based on VMMS repository behavior.

# Rationale

Post-trip evidence is separate from pre-trip readiness. BMS retains the complete inspection and controls whether the vehicle may start another trip. VMMS receives only failed-item evidence for Operations review and does not decide or clear BMS's hold.

The VMMS receiver follows the pre-trip intake pattern: exact service authentication, checklist-version validation, durable pending evidence, idempotency, Operations reason, notifications, and a non-mutating review surface. It stores a distinct `POST_TRIP_DEFECT` type so staff can distinguish the evidence while retaining the shared review workflow.

The initial VMMS mapping accepts only item codes whose meaning and severity match the existing approved pre-trip mapping. New or changed post-trip items require a new agreed version mapping before delivery. Accepted evidence is immutable; corrections need an owner-approved supersession rule.
