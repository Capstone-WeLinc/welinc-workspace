# 0080. End-of-day archive for completed bookings

**Date**: 2026-12-11
**Status**: Approved for implementation
**Scope**: `welinc-backend-bms` (booking and completion services), `welinc-web-bms`, and BMS deployment settings in `infra/env.bicep`.

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## Summary

At the end of each Manila business day, the BMS automatically archives bookings that are completed and whose post-service record Customer Service (CS) has finalized. Archiving is a soft archive: booking and transaction records remain in their owning databases, but archived bookings no longer appear in active booking lists. Admin and CS can search and view archived bookings; only the system job archives them, and there is no unarchive action.

## Requirements

- **AC-1 — Eligibility:** A booking is eligible only when its booking status is `Completed`, its completion record status is `COMPLETED`, its post-service record is finalized by CS, and its service date is on or before the archive cutoff business date.
- **AC-2 — Schedule:** The archive cutoff advances to the current date at 23:59 Asia/Manila. Before then, it is the previous Manila date. This lets a late or recovered job catch up eligible earlier dates without archiving today's work before end of day.
- **AC-3 — Resilience:** The completion service durably queues eligible booking IDs and retries delivery to the booking service. Delivery is idempotent; a retry must not change the original archive timestamp or actor.
- **AC-4 — Ownership:** The booking service owns archive metadata and remains the source of truth for booking status. The completion service does not connect to the booking database.
- **AC-5 — Retention:** Archive does not delete or copy booking or financial records. It records `archivedAt`, `archiveBusinessDate`, and `archivedBy = SYSTEM` on the booking.
- **AC-6 — Active views:** Standard booking lists, pages, and dashboard counts exclude archived bookings. Internal service reads and analytics remain able to access the full booking history.
- **AC-7 — Archive view:** Admin and CS can search and page through archived bookings, filtered by service-date range and booking number or client. Archive metadata is included in each result.
- **AC-8 — Authorization:** Only the booking service's authenticated internal endpoint can set archive metadata. Admin and CS have read-only access to the archive view. Other roles cannot view or archive these bookings through the archive API.
- **AC-9 — Auditability:** Archive metadata shows that the system archived the booking and when. The scheduled job logs counts and delivery failures without logging sensitive booking details.
- **AC-10 — No financial side effects:** Archiving does not alter post-service records, collections, refunds, or Daily Sales reports.

## Design

The completion service schedules an end-of-day sweep and writes eligible bookings to a durable archive outbox. The completion Container App stays warm so the timer can run in staging and production. The outbox delivers batches to an authenticated internal booking-service endpoint. The booking service conditionally stamps only completed, not-yet-archived bookings. Its active booking API excludes archived rows; its archive page API searches them without removing any source data.
