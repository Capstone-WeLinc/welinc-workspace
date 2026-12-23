# Module 5. Fuel operations

**Canonical module contract.** Source of truth: current VMMS repositories. The VMMS scope and earlier numbered slices are context and traceability, not proof of current behavior.

## Fill-ups and stations

Operations creates fuel entries and manages stations. A fill-up records the vehicle, date, station, liters, unit price, odometer, and filled-by value; the API calculates total cost and validates odometer ordering. Station deactivation preserves the historical station name on prior fill-ups.

Fuel entries are retained. Voids require a reason and Admin review; an approved void leaves history and is excluded from active totals and efficiency. Admin/Operations have management and reporting access; Mechanics do not submit fuel transactions.

## Imports, receipts, and efficiency

Statement imports use an editable non-persistent preview and explicit save. Receipt scanning presents extracted values for review before a transaction is saved. OCR accuracy depends on representative receipt and provider acceptance.

Efficiency uses valid consecutive full-tank cycles. Partial and voided entries do not count; the UI reports insufficient data until enough valid history exists. Fuel reports and exports use their selected filters and PHP cost values.

## Anomalies

Anomaly detection uses the configured deviation threshold and available fuel history. Open anomalies support review notes, acknowledgment, resolution, attachments, and staged notification escalation. Operations resolves anomalies; the specified critical acknowledgment involves Chief Mechanic/Admin. Resolution or source voiding ends further escalation. Fuel-anomaly repair referrals use the VMMS-owned integration path and do not move VRMS ticket ownership.

## Current source areas

Core API: `fuel`, receipt scanner, fuel math, and notification services. Web: `FuelManagement`, import/anomaly panels, and `FuelReports`. Mobile: VMMS critical-anomaly approval surfaces.

## Acceptance boundary

Project scope marks the fuel module done. Receipt OCR pilot accuracy, some migration deployment, import cross-user acceptance, and external repair integration remain separate evidence; source presence is not deployment or pilot acceptance.

This contract consolidates feature slices 0005, 0006, 0007, 0017, 0020, 0028, 0036, and 0068. [Rationale](rationale.md) preserves receipt-scanning decisions.