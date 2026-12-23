> Historical decision record. The current contract is [Module 8](../0021-analytics-data-readiness-and-ai-evidence/index.md), based on VMMS repository behavior.

# 0027. Complete VMMS development seed: rationale

Decision record for [index.md](index.md).

## Context

The current VMMS seed focuses on maintenance schedules and a small set of
related records. The Prisma schema also contains fuel, costing, report,
identity-snapshot, workflow-history, audit, and integration-event models.
Representative local testing needs realistic relationships across these
domains, not rows with arbitrary IDs or broken blob references.

The seed may be run against a populated local database. Replacing entire
tables would erase operational work, append-only history, and manually
uploaded attachment metadata. Stable deterministic IDs let the seed refresh
its own mutable fixtures without treating unrelated records as seed-owned.

The earlier fuel fixture had only four fill-ups for TGD 908 and one anomaly.
That was enough to exercise a single anomaly relationship, but it left
fleet-wide, per-vehicle, date-filtered, and trend reports almost empty. Fuel
reports need history distributed across the same 36 demo trucks and twelve
month window as maintenance, while the anomaly queue should show both active
triage and resolved examples. The expanded fixture therefore records 24
full-tank cycles per truck and six threshold-valid anomalies with deterministic
station, audit, and resolution relationships.

## Options considered

### Populate only maintenance schedules

**Rejected for this request**: it leaves the user-requested fuel, costing,
report, and integration model coverage absent.

### Reset all VMMS tables before inserting fixtures

**Rejected**: it would delete user data, immutable audit evidence, settings,
integration state, and may make background delivery repeat external events.

### Refresh seed fixtures and reset demo thresholds (chosen)

Create or update mutable fixture rows only when their deterministic IDs match
the seed's identities. Reset the two global thresholds to representative demo
values on each development seed run, auditing only real value changes. Leave
other singleton configuration and append-only audit history intact, and avoid
deleting parent rows that may have manual-upload metadata. Leave the eleven
VRMS/BMS integration models to the existing manual tests, and create
attachment records through the application upload flows.

**Advantages**:

- Re-running the seed refreshes stale mutable synthetic fixtures without
  wiping unrelated operational data.
- Settings consistently demonstrate both their configured values and
  downstream behavior.
- Append-only audit history and manually uploaded attachments remain intact.
- Existing service flows retain ownership of uploads and append-only audit
  enforcement.

**Tradeoffs**:

- Other settings, directory-sync state, and maintenance defaults remain
  untouched to avoid replacing unrelated configured values.
- The two global demo thresholds intentionally reset Admin changes made in
  the development database; threshold changes are recorded in existing audit
  tables.
- A different row that conflicts with a fixture's natural unique key causes
  an error rather than being adopted or overwritten.
- Integration and attachment model coverage depends on the existing manual
  test and upload workflows.
- Attachment table coverage requires a manual upload after seeding.
- Synthetic audit and integration records are local fixtures, not proof of
  real user actions or partner-system delivery.

## Smaller decisions

- Use deterministic `seedId` values to identify mutable synthetic fixtures.
- Keep work-order notes and provider names plausible for a fleet workshop, and
  avoid user-facing labels such as `Synthetic service`. Keep the records
  identifiable as demo fixtures through their deterministic IDs and seed
  documentation rather than misrepresenting them as live maintenance history.
- Reset demo thresholds to a 20% fuel anomaly deviation and PHP 4,000
  maintenance cost limit. Use the persisted fuel setting and the application's
  efficiency helper when deciding whether a generated fill-up is anomalous.
- Spread one year of full-tank fuel records across all 36 demo trucks, assign
  station snapshots by garage, vary diesel pricing over time, and include both
  open and resolved anomaly workflows. Keep generated volume and mileage
  plausible for each truck class, with current readings no higher than the
  vehicle master odometer.
- Add three recent synthetic odometer readings at roughly monthly intervals
  for baseline demo vehicles only when no odometer audit history already
  exists in the last 90 days. Use each truck's configured working-day mileage
  and leave higher live odometers and their audit history untouched. This
  gives schedule-date estimates enough representative history on a clean demo
  database without creating duplicate or fictional readings on an active
  database.
- Add a staggered engine tune-up history across vehicles without an existing
  completed tune-up fixture. Use odometer intervals, varied dates, parts, and
  labor costs so the seed demonstrates completed-cost records and realistic
  upcoming recurrence thresholds without duplicating each vehicle's existing
  tune-up history.
- Expand the clean demo operations queue to 108 active work orders. Spread
  deterministic records across the 36-truck roster and service types, balance
  in-progress, due, and overdue states, avoid duplicate open vehicle/title
  combinations, and give started jobs realistic partial checklist progress.
  Preserve completed fixtures for history and costing.
- Use the two global thresholds from spec 0009; fuel anomaly comparisons
  already use each vehicle's rolling efficiency baseline. Do not add
  per-vehicle threshold overrides in this seed.
- Keep other singleton/configuration records and directory-sync state
  unchanged.
- Keep audit fixtures idempotent and immutable. Never delete or update audit
  history, even when it was originally added by the seed. Add a threshold
  audit event only when the seed actually changes a setting.
- Resolve VMMS people from the current repository fixture source. Do not
  create accounts in shared auth or use identities from another system's
  database.
- Derive the schedule mechanic pool from every active VMMS `MECHANIC` entry in
  `people.json`, rather than a hard-coded subset, so fixture assignments stay
  aligned when the shared roster changes.
- Do not create VRMS/BMS integration state, receipts, referrals, odometer
  reviews, registration/retirement requests, repeat-repair alerts, or outbox
  fixtures from this seed. The existing manual integration tests own them.
- Do not call VRMS, BMS, Azure Blob Storage, OCR, or any other external
  service from the seed.
- The earlier proposal called for a synthetic PNG with explicit demo markings
  for manual receipt and anomaly-attachment upload. That image is not present
  in the current checkout; the seed therefore must not depend on a local sample
  file or external storage service.
- Preserve the current schema and reuse existing business helpers where
  practical. Attachment behavior remains owned by the authorized upload flows;
  do not add migrations just to simplify fixture generation.
- Refresh deterministic maintenance schedule and recurrence fixtures in
  `vmms.seed.ts` and relational demo fixtures in `relational-demo.seed.ts`.
  Preserve generated work-order and log numbers as stable identifiers. Keep
  work-order IDs sequence-only (`WO-000001`); dates belong in log numbers.
- Base fleet, directory, and configuration data retain their existing seeder
  behavior.
- Mark seeded completed maintenance records as verified so their costs are
  eligible for the costing dashboard.
