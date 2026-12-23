# Module 1. Identity, access, and administration

**Canonical module contract.** Source of truth: current VMMS repositories. The VMMS scope and earlier numbered slices are context and traceability, not proof of current behavior.

## Roles and access

VMMS uses the shared identity and role claims for `ADMIN`, `OPERATIONS`, `CHIEF_MECHANIC`, and `MECHANIC`. VMMS web pages admit Admin and Operations subject to page and action permissions. The shared mobile app serves Chief Mechanic and Mechanic workflows; Admin and Operations are routed to web. API authorization and work-order assignment checks are authoritative.

Admin and Operations share most management pages. Settings and Audit Logs are Admin-only. Requests & Reviews is available to both, with action and queue visibility determined by request type and role. Feature-level permissions still apply within a shared page.

## Session and account boundary

Web uses shared SSO; mobile uses the shared mobile authentication and refresh flow. VMMS calls its session routes for session status, refresh, activity, and logout. Account creation, credential policy, lockout, role assignment, deactivation, and login-event ownership stay in shared Auth and Portal. VMMS does not maintain a parallel account store.

## Administration surfaces

- Settings exposes VMMS-owned operational configuration, grouped into panels. Domain services remain responsible for their own values.
- Audit Logs presents VMMS business audit records and is protected by Admin authorization in navigation and the API.
- The system switcher routes according to the user's shared system roles; it does not grant another system's access.

## Current source areas

Core API: `src/auth`, `src/session`, `src/config`, and the VMMS `directory`, `config`, `settings`, and `audit` modules in `welinc-backend-vmms`. Web: `Profile`, `Settings`, `AuditLogs`, and shared session/navigation code in `welinc-web-vmms`. Mobile: VMMS login/session and role routing in `welinc-mobile-vrms_vmms`.

## Acceptance boundary

VMMS source behavior does not establish shared Auth/Portal or end-to-end acceptance. The supplied RTM still marks its execution rows Not Executed; see [VMMS scope](../../../scope/vmms/index.md) for its reconciliation notes.

This contract consolidates feature slices 0002, 0009, 0040, and 0043. [Rationale](rationale.md) preserves the original page-access decision.
