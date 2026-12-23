> Historical decision record. The current contract is [Module 8](../0021-analytics-data-readiness-and-ai-evidence/index.md), based on VMMS repository behavior.

# Rationale: managed number-coding exception calendar

## Context

The trip-eligibility implementation calculates recurring rules and carries dated exceptions in source. Official Eid dates and emergency number-coding suspensions arrive at different times, so requiring a code change and deployment for each notice delays an accurate trip decision.

## Decision

Store dated exceptions in VMMS with an Admin draft/review/publish workflow, an immutable audit trail, and a policy revision that flows through the existing eligibility response's `policyVersion` string. Keep recurring weekday and annual holiday calculations in code. Store only official dated exceptions that cannot be derived reliably from recurring rules.

Two-Admin publication prevents the creator from self-approving a source entry. Published records are immutable so a correction cannot rewrite the policy evidence used for past decisions. Revocation and replacement remain visible in the audit history.

The BMS-facing response shape, endpoint authorization, service identity, and scope do not change. No BMS or Auth source change is needed.

## Alternatives considered

- **Keep hard-coded dates:** simple but every official notice requires a VMMS deployment and creates avoidable lag.
- **Predict lunar dates or scrape unofficial calendars:** not reliable enough for dispatch eligibility and cannot represent last-minute official suspensions.
- **Allow Admin to edit published rows:** simpler UI but overwrites the exact policy evidence behind prior decisions.
- **Add a new BMS integration contract:** unnecessary; the existing read endpoint already returns a policy version and eligibility result.
