# 0069. VMMS Scalar API documentation

**Status:** Implemented locally; automated checks passed; staging runtime acceptance pending
**Scope:** [Login, roles, and session controls](../../../scope/vmms/index.md#1-login-roles-and-session-controls)

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## Summary

Publish a generated, interactive OpenAPI reference for the VMMS API, following
the existing VRMS Scalar pattern. Keep the UI, OpenAPI JSON, and Scalar bundle
under the VMMS gateway prefix and serve the bundle from the backend itself.

## Contract

- `GET /vmms/docs` serves the Scalar reference.
- `GET /vmms/docs/openapi.json` serves an OpenAPI document generated from the
  active Nest routes and DTO metadata.
- `GET /vmms/docs/scalar.js` serves the installed Scalar bundle from the same
  origin; the docs page must not fetch its UI bundle or fonts from a CDN.
- `API_DOCS_ENABLED=true` explicitly enables the routes. When unset, docs are
  enabled outside production and disabled in production. `false` disables them
  in every environment.
- Mount docs outside Nest controllers so the docs routes do not appear in the
  document or pass through VMMS business-route guards. This does not change
  authentication or role checks on business routes.
- Document VMMS user and service bearer authentication and the web session
  cookie flow. Generate stable OpenAPI key ordering and include route tags.

## Acceptance criteria

1. The generated document includes VMMS routes and their DTO request/response
   schemas, and omits the three documentation routes.
2. The Scalar page, OpenAPI JSON, and local bundle are served under `/vmms/docs`
   when enabled, with no external UI asset requests.
3. The three docs paths return normal 404 responses when explicitly disabled
   or when unset in production.
4. Existing VMMS routes retain their auth, role, and response behavior.
5. The backend README identifies the local and staging documentation routes and
   explains the production flag.

## Affected repository

- `welinc-backend-vmms`: OpenAPI generation, Scalar routes, environment flag,
  backend documentation, and focused route coverage.
