> Historical decision record. The current contract is [Module 8](../0021-analytics-data-readiness-and-ai-evidence/index.md), based on VMMS repository behavior.

# Rationale — 0069 VMMS Scalar API documentation

The VMMS API has no browsable API reference. VRMS already publishes an OpenAPI
document and Scalar UI at `/vrms/docs`, with the UI bundle served by the app and
an environment flag controlling production exposure.

## Decision

Use the same Nest Swagger and Scalar packages and same-origin route pattern for
VMMS. Enable Nest's Swagger compiler plugin so the document can include route
parameters, DTO validation constraints, and source comments. Keep production
exposure explicit with `API_DOCS_ENABLED`; an unset value stays off in
production and on in local development, matching VRMS behavior.

Mount the docs on the Express adapter before the app starts listening. This
keeps documentation routes outside VMMS business guards and prevents them from
being included in their own OpenAPI document. The change does not relax guards
on any existing API route.

## Alternatives considered

- Link to raw OpenAPI JSON only: rejected because it is difficult to browse for
  the appendix audience and does not provide Scalar's interactive reference.
- Load Scalar from a public CDN: rejected because the docs page should work
  without third-party UI asset requests.
- Enable docs in every production deployment by default: rejected because the
  deployment owner should explicitly opt in to exposing the reference.
