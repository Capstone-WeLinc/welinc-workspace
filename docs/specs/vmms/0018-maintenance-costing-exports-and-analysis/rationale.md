> Historical decision record. The current contract is [Module 6](../0018-maintenance-costing-exports-and-analysis/index.md), based on VMMS repository behavior.

# Rationale — 0018 Maintenance costing exports and analysis

## Context

VMMS scope marks Maintenance Costing in progress pending migration deployment
and runtime acceptance. The web page implements period selection, fleet KPIs,
period comparison, type/current-garage breakdowns, truck-level
completed-work drill-down, PDF and `.xlsx` exports, and an Admin-only
high-cost threshold form. The scope reconciliation records automated
implementation evidence while browser export parity and deployed audit
acceptance remain pending.

The existing costing domain is intended to aggregate eligible completed
maintenance records. The settings catalog retains the costing threshold's
existing domain source of truth. This proposal completes export/audit evidence
and adds analysis to the same costing dataset without expanding into
income/profit or cross-system repair data.

The approved export and analysis behavior is implemented in the web and
backend code. The maintenance-costing page has labeled period controls,
responsive wrapping control groups, scrollable tables, loading text, and
visible request/export errors. The 2026-11-29 implementation adds a retry
action, last-successful-refresh context, a stale-data label after failed
background refresh, and disables exports until the next successful refresh.
Migration deployment and interactive browser acceptance remain separate from
code implementation.

## Forces

- Report totals and exports must use the same completed/verified record set and
  period as the existing dashboard.
- Admin and Operations may view costing; only Admin may edit the threshold.
- Exported costs are sensitive management data; access and export actions need
  auditable metadata without duplicating report contents.
- Historical garage attribution may not be available on completed records.
- Trends and breakdowns must not imply unsupported historical or causal
  conclusions.
- UI feedback must distinguish an empty result from a failed load and clearly
  state the selected period, truck scope, and current-garage attribution.

## Options considered

1. **Complete exports and add bounded analysis on the current costing dataset
   (recommended).** Reuse the existing period and eligible records; add an
   Excel workbook and derived views. Minimal contract impact if data is
   available.
2. **Replace the costing service with a new analytics/reporting model.**
   Could support broader reporting but increases data freshness, authorization,
   and cross-service complexity unnecessarily for this slice.
3. **Add only Excel export.** Closes the clearest output gap but leaves
   breakdown needs and report-audit questions unresolved.

## Approved decision

On 2026-11-26, the user approved Option 1. Retain the current PDF, add a two-sheet Excel
export, compare the selected period with the immediately preceding equivalent
period, and add maintenance-type/garage breakdowns from eligible completed
records. Record completed exports in the existing append-only audit path; do
not audit background refreshes.

The user also decided not to audit page views and not to add CSV. Because the
existing costing audit model only stores threshold changes, the user approved
an additive VMMS export-audit table protected by the same append-only database
trigger. No historical garage-at-completion data is added; garage breakdowns
are explicitly labeled as current vehicle assignments.

The 2026-11-26 approval did not decide additional UI/UX work beyond the
approved report behaviors. On 2026-11-29, the user authorized implementation
of specs 0018, 0019, and 0020 in order, including these improvements. They do
not revise the accepted export, comparison, access, or audit rules.

## UI/UX improvements

- Keep period and comparison context, selected truck scope, and current-garage
  attribution visible where they affect the displayed analysis or export.
- Preserve access to period controls, export buttons, and wide detail tables at
  narrow widths; provide clear keyboard focus and accessible status/error
  announcements.
- Distinguish loading, valid empty, no-match, invalid-period, and request or
  export failure states, with a retry after initial load failure.
- For failed automatic refreshes, retain prior results only when visibly
  marked stale with the last successful refresh time, and prevent export until
  the source refresh succeeds.

## Tradeoffs

- **Benefits:** stronger operational cost visibility, portable detail, and
  clearer export accountability without changing cost ownership.
- **Costs/limits:** the Excel output and breakdowns require parity testing;
  the garage breakdown is a current-assignment view, not historical
  attribution.
- **Excluded:** CSV unless separately approved, per-refresh audit events,
  profit/income calculations, VRMS repair costs, and fuel costs.
- The UI/UX changes do not add data fields, alter the cost
  eligibility rules, or expand the approved audit behavior.

## Implementation decisions

- CSV remains excluded; no page-view or background-refresh audit is written.
- Export metadata stores actor, format, date range, and optional truck ID/plate;
  it never stores report costs or row contents.
- The database migration is additive and uses the existing append-only audit
  trigger. It has not yet been applied to a runtime database.
