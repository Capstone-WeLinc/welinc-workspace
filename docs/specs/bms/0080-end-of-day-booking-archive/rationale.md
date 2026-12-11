# Rationale: spec 0080

## Context

Completed bookings were left in the active lists after Customer Service finished post-service verification. The booking and completion records belong to separate services, so archiving must not depend on direct database access across services or risk changing financial records.

## Decisions

- **System-owned archive, not a staff action:** Customer Service finalizes post-service work; the system archives only after the eligibility and business-date cutoff checks. Admin and Customer Service can review the archive but cannot archive or unarchive records manually.
- **Soft archive in the booking service:** Keep booking data in its owning database and stamp `archivedAt`, `archiveBusinessDate`, and `archivedBy`. Moving or deleting rows would break the source-of-truth boundary and could disrupt references, reports, or history.
- **Completion outbox for cross-service delivery:** The completion service owns finalization state; the booking service owns booking state. A durable outbox and authenticated internal endpoint preserve that ownership while allowing retries without a shared database.
- **Idempotent delivery:** A retry must not overwrite the original archive metadata. The booking service accepts only completed bookings, and already-archived IDs are acknowledged without a second write.
- **Manila business-day cutoff:** Use Asia/Manila time and advance the eligible service-date cutoff at 23:59. The periodic sweep can catch up after downtime without archiving the current day's work early.
- **Separate read-only archive view:** Admin and Customer Service can search and page through archived bookings. Active lists and dashboard counts exclude archived records; analytics and internal history retain access to source records.
- **Keep the scheduler available:** Keep the completion Container App warm so its in-process sweep can run in deployed environments.
- **No financial side effects:** Archive metadata is booking lifecycle information only; it does not change post-service, collections, refunds, or Daily Sales.
- **Use tabs within Bookings:** Present “Bookings” and “Archived Bookings” as tabs instead of separate sidebar destinations, while preserving old archive URLs as redirects to the archive tab.
