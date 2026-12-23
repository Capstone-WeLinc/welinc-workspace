> Historical decision record. The current contract is [Module 5](../0005-fuel-receipt-scanning/index.md), based on VMMS repository behavior.

# Rationale — 0068 Fuel anomaly attachment management

Fuel anomaly reports already have a 10 MB per-file limit and private storage,
but the card offers no way to remove an incorrect upload and does not explain
how many files may be attached. Long names can also overwhelm the card layout.

## Decision

Allow five files per anomaly, retaining the 10 MB per-file ceiling. A small
fixed capacity bounds storage and keeps the report list manageable. Enforce it
in the backend under an anomaly row lock so simultaneous uploads cannot bypass
the limit; the web shows the count and disables upload when full.

Let Operations delete attachments after confirmation. Delete the object and
metadata together as far as possible, compensate by restoring the object if
the database transaction fails, and retain append-only audit and timeline
events with the file name and actor. Admin and Chief Mechanic continue to have
read access only.

For long names, use a truncated single-line label with the full name in the
accessible button label and tooltip. This preserves the download identity
without letting filenames stretch the anomaly card.

## Alternatives considered

- Keep unlimited attachments: rejected because there is no visible or enforced
  capacity and storage growth is unbounded per anomaly.
- Delete metadata only: rejected because it leaves the private object behind.
- Hide deleted files from history: rejected because removal is a meaningful
  workflow action that needs an audit trail.
