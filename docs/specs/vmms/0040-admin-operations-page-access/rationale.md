# Rationale — 0040 Admin and Operations page access

## Context

The VMMS web application admits both Admin and Operations, but the sidebar
uses a separate Operations allow-list while individual routes declare their
own exceptions. This makes it possible for a newly added page to be visible
to Admin but omitted for Operations without an explicit access decision.

## Decision

Use one explicit shared page set for Admin and Operations, with explicit
role-specific exceptions. Keep Settings and Audit Logs Admin-only, consistent
with the settings catalog policy in spec 0009 and the business audit policy in
spec 0002. Keep the shared portal's Manage People link Admin-only. Limit
Requests & reviews to Operations because it is an operational review queue.
Preserve other feature-level permissions and all server-side role guards.
Checklist Templates CRUD is separately approved for Operations in spec 0041.

This changes page discoverability and direct-route access only. It does not
make the roles interchangeable for operations performed within shared pages.

## Alternatives considered

1. Continue maintaining separate role-specific page lists. This preserves the
   current drift risk.
2. Give Operations every Admin destination. This would expose intentionally
   Admin-only oversight and configuration surfaces.
3. Share the VMMS page set while explicitly retaining Admin-only destinations
   and an Operations-only review queue (chosen). This gives both roles
   consistent access to shared workflows while keeping role-specific queues
   limited to their intended operators.

