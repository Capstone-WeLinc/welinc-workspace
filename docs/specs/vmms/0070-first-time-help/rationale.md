# Rationale

## Context

The VRMS web app already has a compact first visit checklist and page tips in its 0054 feature. VMMS web has no corresponding first visit help. Reusing the interaction pattern gives users familiar, low interruption help while keeping system-specific content separate.

## Decision

Implement a VMMS-owned version with the same two entry points: the **Getting started** checklist and **About this page** tips. Keep the checklists permission filtered through existing VMMS navigation access, and store progress in the VMMS core API against the authenticated shared-auth user id. Use VMMS routes, page names, roles and capabilities as the source of truth.

## Alternatives considered

- Link to VRMS's help: rejected because it describes a different application and uses VRMS routes, permissions and repair terminology.
- Keep progress only in browser storage: rejected because dismissed help and visited steps should follow a person across browsers and devices, as in VRMS.
- Build a searchable help center or a guided tour: deferred. The requested first visit guide can be delivered with the existing VMMS dialog/popover UI and short content.

## Trade-offs

- Adding one small backend table and two routes keeps progress durable but requires a core backend migration.
- The tips can become stale as VMMS pages change. Update the content when a page's workflow or labels change.
- The initial guide covers the existing web routes only. Mobile first run help is outside this scope.
