> Historical decision record. The current contract is [Module 8](../0021-analytics-data-readiness-and-ai-evidence/index.md), based on VMMS repository behavior.

# Rationale: VMMS notification events and preferences

Decision record for [index.md](index.md).

## Context

VMMS already persists in-app notifications for maintenance, fuel, and reports, and the inbox is consumed by web and the shared mobile app. Notification types are currently inferred from category/title in places, preferences are not a VMMS-owned user setting, and email/push are not delivered by the VMMS notification flow.

Cross-system flows carry operational events rather than generic integration health. VRMS referral outcomes and repair lifecycle events change VMMS work-order follow-up. BMS completed-trip odometer evidence and failed pre-trip inspection evidence arrive as pending Operations reviews. A durable acceptance does not mean an Operations decision has been made.

## Decision

Use stable event codes and explicit audience rules. Assignment and role must both identify the specific active VMMS Mechanic for routine work-order alerts; an unrelated role assigned to the same work order is not sufficient. Preserve the existing staged escalation recipients and keep system-wide fuel and BMS audiences Admin/Operations. Put every event in the in-app inbox and add email and registered-device push delivery with locked mandatory settings for actionable maintenance, fuel, and cross-system events, plus user-controlled settings for odometer reminders, reports, and announcements.

Apply the relevant VRMS notification safeguards: define the allowed business events and their audiences explicitly, suppress notifications to the person whose action caused the event, keep writes within the transaction that records the action, and deduplicate recipients per event. Do not copy VRMS permission keys or its role matrix; VMMS uses its own role and work-order assignments. Scheduled jobs and system-originated integrations have no human actor to suppress.

Fuel anomalies remain actionable for as long as they are open: send the established day 1, day 3, and day 7 notices, then continue daily from day 8 until the anomaly is resolved or its fill-up is voided. Use persisted delivery timing and idempotent notification keys so the minutely scheduler does not send duplicate daily notices. Mechanic extension requests and Operations decisions are actionable workflow events and therefore use stable event codes with required email and push delivery, in addition to the inbox.

Work-order submission and Chief Mechanic review outcomes stay in the in-app inbox only, matching the existing role-specific mobile settings. They still receive stable event codes so channel routing is explicit and auditable; the delivery worker must not silently treat an unregistered code as a supported in-app-only event.

Schedule cancellation, completed-log void, and maintenance-log unlock requests and decisions also stay in-app only. Give each transition a stable event code so it is distinguishable from supported email/push events, and commit decision notices with the corresponding business decision to prevent silent inbox gaps.

Do not mirror another system's user preferences. Do not notify on generic integration health, retries, malformed input, or every partner status update. Notify only on the listed event transitions with a recipient action.

This decision extends spec 0029's VMMS in-app inbox and replaces its in-app-only channel choice for this implementation. It does not change the inbox's system ownership, authenticated-user scoping, or typed action-target constraints.

## Alternatives considered

- **One `INTEGRATION` alert for every event:** rejected because it hides whether the user must review evidence, inspect a work order, or act on a rejection.
- **Generic integration outage alerts in the user inbox:** rejected because they describe transport health rather than VMMS business work and duplicate operational logs/monitoring.
- **Copy VRMS preferences:** rejected because VMMS has its own users, event recipients, and required-channel policy.
- **Allow users to disable all channels:** rejected for required operational events; in-app is always available and required email/push controls remain locked on.
- **Notify when BMS data is merely transmitted:** rejected because retries and receipt are distinct from durable VMMS acceptance and Operations decisions.

