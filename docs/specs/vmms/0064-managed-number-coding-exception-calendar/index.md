# 0064. Managed number-coding exception calendar

**Status**: Implemented locally; migration and staging acceptance pending.
**Scope**: VMMS-managed, source-backed number-coding exceptions that can be published without a VMMS deployment.

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md). Base eligibility contract: [spec 0062](../0062-trip-specific-number-coding-eligibility/index.md) and [root spec 0025](../../_root/0025-bms-trip-number-coding-eligibility/index.md).

## Workflow

- VMMS Admin creates an exception as `DRAFT`, with service date, scope (`ALL_ROUTES` or `MAKATI_ONLY`), optional local suspension interval, official authority/reference, and an HTTPS source URL.
- A different VMMS Admin reviews the source and publishes the draft with a review note. A creator cannot publish their own draft.
- Published entries are immutable. Corrections require revoking the published entry with a reason, creating a replacement draft, and publishing that draft with a second Admin review.
- The API stores append-only audit snapshots for create, edit, publish, and revoke, including actor, timestamp, source, and review/revocation reason.
- The trip-eligibility endpoint applies active published exceptions over recurring holiday and weekday rules. It does not change vehicle, maintenance, work-order, or BMS state.
- The policy version returned by eligibility includes the current calendar revision. Draft and revoked entries do not affect decisions.
- Lunar holidays and one-off suspensions are entered only after an official notice exists. This workflow does not predict dates or scrape unofficial sources.

## API

- `GET /settings/number-coding-calendar`: Admin list with status/date filters.
- `POST /settings/number-coding-calendar`: create a draft.
- `PATCH /settings/number-coding-calendar/:id`: edit a draft only.
- `POST /settings/number-coding-calendar/:id/publish`: second-Admin review and publication.
- `POST /settings/number-coding-calendar/:id/revoke`: revoke a published exception with a reason.

An omitted interval suspends coding for the whole Manila service date. One boundary suspends from midnight to that boundary or from that boundary to midnight. Two boundaries suspend the half-open interval `[from, until)`. Route scope only changes whether the exception applies to ordinary routes or to trips marked as including Makati.

## Activation boundary

The Admin calendar and database migration are VMMS-owned. The existing BMS-facing route and Auth scope remain unchanged. Database migration application, official staging verification, and joint trip-eligibility acceptance remain pending.
