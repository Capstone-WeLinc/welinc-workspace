# 0055. VMMS notification events and preferences

**Status**: Approved for implementation  
**Scope**: VMMS event notifications, channel delivery, and user preferences across VMMS backend, web, and VMMS mobile flows

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

This spec extends VMMS inbox behavior in [spec 0029](../0029-notification-enhancement-and-completion/index.md). It supersedes that spec's in-app-only channel decision for VMMS while preserving its inbox ownership, recipient authorization, and action-target rules.

## Summary

Use event-specific VMMS notifications with explicit role and assignment recipient rules and mandatory/optional email and push preferences. Keep every notification in the in-app inbox. Notification preferences are VMMS-specific and are never copied from VRMS.

## Events and recipients

| Event code | Trigger | Recipients |
|---|---|---|
| `MAINTENANCE_ASSIGNMENT` | Schedule assigned or reassigned | The active VMMS Mechanic specifically assigned to the work order and its active assigned VMMS Chief Mechanic |
| `MAINTENANCE_DUE` | Time or odometer schedule reaches due state | The active VMMS Mechanic specifically assigned to the work order and its active assigned VMMS Chief Mechanic |
| `MAINTENANCE_OVERDUE` | Schedule passes its due date or odometer threshold | The active VMMS Mechanic specifically assigned to the work order and its active assigned VMMS Chief Mechanic |
| `MAINTENANCE_ESCALATION` | Overdue work reaches the configured escalation stage | The work order's assigned Mechanic and assigned Chief Mechanic IDs (or a unique active Chief Mechanic match for a legacy name-only assignment), plus the existing eligible stage-policy recipients |
| `MAINTENANCE_ODOMETER_REMINDER` | Vehicle enters the configured odometer buffer before a service threshold | The active VMMS Mechanic specifically assigned to the work order and its active assigned VMMS Chief Mechanic; at most one reminder per schedule |
| `FUEL_ANOMALY` / `FUEL_ESCALATION` | Fuel anomaly detected; follow-ups at day 1, day 3, day 7, then daily from day 8 while still open | Admin and Operations only |
| `MAINTENANCE_EXTENSION_REQUESTED` | Assigned Mechanic requests more time on an eligible work order | Admin and Operations, plus its assigned Chief Mechanic; exclude the requesting Mechanic |
| `MAINTENANCE_EXTENSION_APPROVED` / `MAINTENANCE_EXTENSION_REJECTED` | Operations approves or rejects an extension request | Requesting Mechanic and assigned Chief Mechanic; exclude the Operations actor |
| `WORK_ORDER_SUBMITTED` | Mechanic submits completed work for inspection | The work order's assigned Chief Mechanic |
| `WORK_ORDER_REVIEW_DECISION` | Chief Mechanic approves, returns, or transfers submitted work for repair | The assigned Mechanic; exclude the Chief Mechanic actor |
| `MAINTENANCE_CANCELLATION_REQUESTED` | Operations requests cancellation of an eligible, unstarted schedule | Admin and assigned Chief Mechanic; exclude the Operations actor |
| `MAINTENANCE_CANCELLATION_APPROVED` / `MAINTENANCE_CANCELLATION_REJECTED` | Admin approves or rejects a schedule cancellation request | Requesting Operations user and assigned Chief Mechanic; exclude the Admin actor |
| `MAINTENANCE_WORK_ORDER_CANCELLED` | Admin approval cancels an assigned work order | The assigned Mechanic; exclude the Admin actor |
| `MAINTENANCE_LOG_VOID_REQUESTED` | Operations requests voiding a completed maintenance log | Admin and assigned Chief Mechanic; exclude the Operations actor |
| `MAINTENANCE_LOG_VOID_APPROVED` / `MAINTENANCE_LOG_VOID_REJECTED` | Admin approves or rejects a completed-log void request | Requesting Operations user and assigned Chief Mechanic; exclude the Admin actor |
| `MAINTENANCE_LOG_UNLOCK_REQUESTED` | Operations requests temporary access to edit a closed maintenance log | Admin and assigned Chief Mechanic; exclude the Operations actor |
| `MAINTENANCE_LOG_UNLOCK_APPROVED` / `MAINTENANCE_LOG_UNLOCK_REJECTED` | Admin approves or rejects a maintenance-log unlock request | Requesting Operations user and assigned Chief Mechanic; exclude the Admin actor |
| `SCHEDULED_REPORT` | Daily or monthly report generated | Admin and Operations |
| `SYSTEM_ANNOUNCEMENT` | VMMS operational announcement published | Audience selected by the authorized publisher |
| `VRMS_REFERRAL_ACCEPTED` | VRMS links an accepted referral to a repair ticket | The active VMMS Chief Mechanic assigned to the work order who submitted the referral |
| `VRMS_FUEL_REFERRAL_ACCEPTED` | VRMS accepts a fuel anomaly referral and links it to a repair ticket | Admin and Operations only |
| `VRMS_REFERRAL_REJECTED` | VRMS rejects a referral and supplies a reason | The active VMMS Mechanic specifically assigned to the work order |
| `VRMS_REPAIR_COMPLETED_REVIEW` | VRMS completes a linked repair and VMMS requires final inspection | The active VMMS Chief Mechanic assigned to the work order |
| `VRMS_REPAIR_CANCELLED_FOLLOWUP` | VRMS cancels a linked repair while VMMS work remains open | The active VMMS Chief Mechanic assigned to the work order |
| `BMS_ODOMETER_REVIEW` | BMS completed-trip odometer evidence is durably accepted by VMMS | Admin and Operations |
| `BMS_DEFECT_REVIEW` | BMS failed pre-trip inspection evidence is durably accepted by VMMS | Admin and Operations |

System announcements use optional channel preferences when an authorized announcement producer exists; this spec does not add an announcement publishing workflow. Utilization suggestions are not emitted until VMMS implements the suggestion policy and lifecycle. Generic integration-down/recovered alerts are excluded. Rejected or malformed inbound requests do not create an event notification. A person who caused a VMMS workflow change does not receive a notification about that same change; scheduled jobs and system-originated integration events have no human actor to exclude.

Future event, once the policy and lifecycle exist: `BMS_UTILIZATION_SUGGESTION` goes to Operations with an action to review the suggestion. It is not produced by the current implementation.

## Channel preferences

- In-app delivery is always on and cannot be disabled.
- Email and Push are required and locked on for maintenance assignment/due/overdue/escalation/extension, fuel anomaly/escalation, and the listed VRMS/BMS event notifications.
- Work-order submission and review-decision events remain in-app only; cancellation and maintenance-log request/decision notices also remain in-app only.
- Email and Push are optional for odometer reminders, scheduled reports, and system announcements.
- The General fallback remains in-app only and is not used as a catch-all event type.
- Push is delivered to registered VMMS mobile devices. Device operating-system permission may still block delivery.
- Optional channel preferences are stored per VMMS user. Mandatory preferences are enforced by the API and cannot be turned off by changing client state or calling the API directly.
- Direct work-order alerts require both the assigned Mechanic identity and an active, permanent VMMS Mechanic role; when a Chief Mechanic is assigned, they receive the same work-order event as an additional recipient. Overdue escalation uses the schedule's assigned mechanic and Chief Mechanic IDs as its recipient source so an outdated person-role snapshot cannot omit either assignee. For legacy schedules with only a Chief Mechanic name, VMMS resolves the recipient only when exactly one active, permanent Chief Mechanic matches the stored name or email. Other role-based recipients still require an active, permanent role. Existing staged escalation recipients and system-wide Admin/Operations audiences remain in force.

## Acceptance criteria

1. Every event above has a stable event code, exact trigger, role- and assignment-correct audience, and deduplication key. Only listed business transitions produce events; no-op actions, rejected or malformed inbound requests, and generic integration-health changes do not.
2. The active VMMS Mechanic specifically assigned to a work order and its assigned VMMS Chief Mechanic receive its assignment, due, overdue, and odometer alerts. Both can read/mark their own notifications in the inbox; assignment alone does not grant another role access.
3. Accepted/rejected VRMS referral outcomes and VRMS completion/cancellation transitions notify only the named VMMS recipients. Fuel referral acceptance remains an Admin/Operations fuel event.
4. BMS D/F notifications are created only after durable VMMS acceptance and say the item is pending Operations review; receiving evidence does not claim that a reading was applied or a defect resolved.
5. Fuel notifications always target Admin/Operations, irrespective of channel settings.
6. The in-app inbox, email, and push delivery use the same event code and recipient rules. Email/push failures do not roll back the business event or in-app notification.
7. In-app is always on. Required email/push choices are visible as locked on. Optional email/push preferences can be changed and persist per VMMS account.
8. The web and VMMS mobile Profile surfaces show the same VMMS-specific preference rules. Existing VRMS settings and behavior remain unchanged.
9. Odometer reminders are deduplicated per schedule. Other repeated cron, retry, or duplicate event delivery does not create duplicate notifications.
10. Notifications preserve current data visibility: no repair costs, customer/booking data, service tokens, or BMS attachments are added to messages.
11. For a user-triggered workflow change, the actor is excluded from its notification recipients; actorless jobs and system-originated integration events retain their listed audiences.
12. An unresolved fuel anomaly produces one follow-up at days 1, 3, and 7, then one daily follow-up from day 8. Resolving or voiding the anomaly stops future follow-ups; retries do not duplicate a day's notifications.
13. Extension request and decision notices carry stable event codes and enter required email/push delivery as well as the in-app inbox.
14. Work-order submission and review-decision notices carry stable event codes, remain in the inbox, and do not create email/push deliveries.
15. Cancellation, log-void, and log-unlock request and decision notices carry stable event codes, remain in the inbox only, and use their specified audiences.
16. Extension, cancellation, log-void, and log-unlock decision notices persist in the same transaction as the decision so a notification-write failure cannot leave a committed decision without its inbox notice.

## Boundaries

- VMMS owns this event and preference contract. No VRMS, BMS, shared auth, gateway, or portal implementation changes are included.
- BMS Flow E utilization suggestions remain future work because no producer/policy exists.
- Delivery transport failure monitoring is an operational concern; it is not a user-facing generic integration status notification.

