# Verification — 0069 VMMS Scalar API documentation

## Automated checks

- [x] Backend build succeeds with the Swagger compiler plugin enabled.
- [x] Focused route checks cover enabled, disabled, and default production
  behavior; verify the page, bundle, and OpenAPI document are same-origin.
- [x] OpenAPI output includes VMMS routes, separate user/service bearer
  requirements, stable route tags, and excludes the documentation routes. The
  Nest Swagger plugin infers DTO schemas from class-validator metadata and
  source comments.
- [x] Representative public and guarded test routes retain their behavior.
- [x] Focused ESLint and `git diff --check` pass in the backend repository.
- [x] Local CI-equivalent audit, Prisma generation, build, and all 82 test
  suites pass. The audit reports six moderate findings and no high findings.

## Runtime and deployment acceptance

- [ ] Set the VMMS staging runtime configuration to `API_DOCS_ENABLED=true`,
  matching VRMS, then open
  `https://staging-api.welinc.app/vmms/docs` through the gateway.
- [ ] Confirm the OpenAPI JSON loads and the UI makes no cross-origin requests
  for its bundle or fonts.
- [ ] Confirm staging's actual setting and record the live link for Appendix
  5.3. Deployment and publication are not part of local implementation.
