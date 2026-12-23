> Historical decision record. The current contract is [Module 8](../0021-analytics-data-readiness-and-ai-evidence/index.md), based on VMMS repository behavior.

# Rationale

VMMS owns the vehicle plate and evaluates vehicle restrictions. BMS owns the selected trip context and decides whether to enforce the result during assignment and trip start. A trip-specific read avoids turning a temporary coding restriction into a persistent fleet status.

The service compares the complete driving interval with the candidate weekday windows in Asia/Manila. It returns the first overlapping window and a versioned reason. A stale or unavailable result is not an eligible result for BMS.

The proposal's exception calendar still needs an authoritative owner and process. The local evaluator implements the stated weekday and weekend windows; it does not fetch or invent public-holiday or suspension exceptions. Keep the endpoint behind the ungranted candidate scope until owners settle that policy and accept the contract.
