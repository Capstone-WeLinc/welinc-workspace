> Historical decision record. The current contract is [Module 8](../0021-analytics-data-readiness-and-ai-evidence/index.md), based on VMMS repository behavior.

# Rationale

Decision record for [index.md](index.md).

## Context

The mobile work-order Details screen exposes an AI Recommendation card with generated procedural sections and a synthetic checklist fallback. The user decided the feature is no longer needed for Mechanic and Chief Mechanic. The backend endpoint exists only for recommendation requests; web has an exported helper but no call sites.

## Decision

Remove the recommendation flow end to end: mobile UI and client, analytics API routes and generator, and the unused web client helper. Keep fleet AI insights and analytics separate because they serve other management workflows. Keep assigned work-order detail access and Operations-only maintenance predictions unchanged.

## Alternatives

- Hide the card while retaining the endpoint: rejected because the user asked to remove the backend too.
- Remove all AI and analytics services: rejected because fleet insights and maintenance predictions are separate features still in use.

