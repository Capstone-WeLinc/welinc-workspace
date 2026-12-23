# Module 8. Analytics, mobile, and integrations

**Canonical module contract.** Source of truth: current VMMS repositories. Shared and partner-owned behavior is named separately; suite scope and earlier numbered slices provide context, not evidence that another system is active.

## Analytics and AI

The separate analytics API builds a derived DuckDB read model from VMMS operational data. It exposes fleet summaries, trends, vehicle metrics, alerts, report/AI context, and data age/health where available. Analytics sync does not write to VMMS operational records. Admin and Operations can read fleet analytics; manual sync is Admin-only.

Vehicle risk is a maintenance follow-up signal, not a physical inspection, statutory roadworthiness certification, or BMS dispatch restriction. Work-order AI recommendations are not part of the current work-order flow.

Semantic maintenance-schedule search is implemented in the analytics service
through `GET /maintenance-schedules/search` and its embedding index when
configured. The API falls back to keyword search when the semantic index or
provider is unavailable; coverage and fallback state are exposed through
data-health reporting.

Analytics data freshness uses `current`, `stale`, or `unavailable`. AI report
generation separately reports `waiting`, `queued`, `generating`, `completed`,
`failed`, `blocked`, or `current`; `blocked` means analytics data is not current,
and retry is available only when the service marks a failed job retryable. A
temporary status-request failure is shown separately and preserves the last
successfully received state; without a prior result, the UI reports status as
unavailable.

## Mobile and notifications

VMMS mobile synchronizes vehicles, maintenance schedules, and checklists to SQLite. Snapshot replacement is transactional; partial network failure retains the last successful cache and checklist state. VMMS screens cover assigned work, status, inspections, service odometer evidence, and role-specific review. Global search uses the signed-in user's role-visible cache and notifications; history is account-scoped.

VMMS notifications use event types, recipient rules, deduplication, and action targets. The in-app inbox is retained as the user-facing record. VMMS preferences are separate from VRMS; channel behavior follows each event's mandatory/optional policy. Request/review and fuel-anomaly histories preserve actor, time, and outcome.

## First visit help

VMMS web provides a first visit **Getting started** checklist and **About this page** tips. The checklist is limited to routes available to the signed-in VMMS web role, marks a step after its page loads, and can be dismissed or reopened from the account menu. Page tips cover Dashboard, Vehicles, Garages, Outsourced Providers, Scheduling, Requests & reviews, Work Orders, Checklists, Service Logs, Reports, Analytics, Maintenance Costing, Fuel Management, Settings, and Audit Logs. Progress is stored per shared-auth user in the Core VMMS `help_progress` table through `GET` and `PATCH /vmms/help`; the API authorizes VMMS Admin and Operations and scopes every change to the authenticated user. Help request failures do not block ordinary app use. This is web help; the shared mobile app has no first-run guide in this slice.

## Integrations

VMMS APIs serve BMS fleet/availability and maintenance-schedule data, plus trip-specific number-coding eligibility. Coding uses trip context and VMMS vehicle/calendar rules and does not change fleet status. BMS trip odometer, utilization, and defect submissions enter reviewable VMMS evidence; intake alone must not change the master odometer, schedule, or work order.

VRMS owns repair tickets and costs. VMMS exchanges only the agreed referral, status, and history data. Shared Auth grants, gateway routing, BMS/VRMS sender behavior, partner approval, and joint acceptance remain with their owners.

## Current source areas

Analytics: `welinc-backend-vmms-analytics-ai/src/analytics/`. Core API: `integrations`, notification delivery, workflow history, read-model endpoints, and `src/modules/vmms/help/`. Web: `AIAnalytics`, `BmsHandoffs`, `features/help`, shared navigation/inbox, and page headers. Mobile: VMMS screens, SQLite sync, search, and notifications within `welinc-mobile-vrms_vmms`.

## Acceptance boundary

Database-backed analytics validation, provider behavior, mobile device acceptance, Auth grants, partner deployment, and joint runtime acceptance are not inferred from source presence. See [VMMS scope](../../../scope/vmms/index.md) for requirement-level evidence and ownership notes.

This contract consolidates feature slices 0001, 0011, 0021, 0027, 0030, 0031, 0050, 0051, 0055, 0061–0064, 0066, 0067, and 0069 and 0070. [Rationale](rationale.md) preserves analytics and data-readiness decisions.
