# 0050. Remove work-order AI recommendations

**Status**: Implemented; device verification pending  
**Scope**: [Analytics, mobile synchronization, and release readiness](../../../scope/vmms/index.md#8-analytics-mobile-synchronization-and-release-readiness)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Remove the AI Recommendation card from Mechanic and Chief Mechanic work-order details and remove the work-order recommendation API and generator. The user no longer needs this feature.

## Behavior

- Mobile work-order Details shows no AI recommendation, generated checklist, or recommendation fallback content for either mobile role.
- Remove the mobile client and its calls to recommendation endpoints.
- Remove the GET and POST work-order recommendation endpoints, service wrappers, generator method, input limits used only by that generator, and assigned-AI rate/access policy.
- Preserve assigned work-order detail access, fleet AI insights, analytics, and the separate Operations-only maintenance prediction flow.
- Remove the unused web API helper for this endpoint so no client points to the removed contract.

## Acceptance criteria

1. Mechanic and Chief Mechanic work-order Details contain no AI recommendations or recommendation-generated checklist content.
2. Mobile contains no request, offline fallback, or client service for work-order recommendations.
3. The recommendation GET/POST routes and their service generation path are absent from the analytics backend.
4. Existing assigned work-order detail authorization and response filtering remain unchanged.
5. Fleet AI insights, analytics views, and the separate Operations-only maintenance-schedule prediction endpoint continue to exist.
6. Web/mobile source contains no client helper or request for the removed recommendation endpoints.

## Affected repositories

- `welinc-mobile-vrms_vmms`: remove the Mechanic/Chief work-order recommendation UI and client.
- `welinc-backend-vmms-analytics-ai`: remove recommendation routes, generator and assigned-AI authorization/rate limiting while preserving other analytics and AI insights.
- `welinc-web-vmms`: remove the unused recommendation API helper.
- VMMS-owned docs: record the removed extension and its verification plan.

## Verification status

The mobile TypeScript check and web and analytics-backend builds pass. Automated tests and interactive mobile/API checks have not been run.

