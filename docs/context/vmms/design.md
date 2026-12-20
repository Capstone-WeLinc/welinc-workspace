# VMMS design rules

All VMMS web pages and VMMS screens in the shared mobile app follow the suite
design direction in the root [design.md](../../../design.md). This file adds
VMMS-specific rules; where they disagree for a VMMS screen, this file wins.
Token values live in each client's stylesheets.

## Who it is for

Admin and Operations work in the VMMS web app on fleet records, maintenance
planning, fuel, reports, analytics, and review queues. Mechanics and Chief
Mechanics use the shared VRMS/VMMS mobile app for their assigned VMMS work.
Design field workflows at 375px wide first and office workflows at 1280px
first. On phones, preserve the shared app's role-specific navigation and keep
VMMS changes inside VMMS screens and flows.

## Hot counts

The suite's red "needs you" mark (solid `destructive`, white text) goes only on
work the current viewer can act on now. Never show it on zero. Queue counts
must follow the role's guarded action:

| Count | Hot for |
|---|---|
| Work orders awaiting review (`DONE`) | Chief Mechanic, within the reviewer's assigned scope |
| Work returned for mechanic action | The assigned Mechanic |
| Schedule cancellation, maintenance-log void, or fuel-void requests | Admin |
| Due-date extensions, vehicle requests, and cross-system evidence awaiting review | Operations |

Due and overdue schedules are important status information, not hot counts by
themselves. Completed work orders are not pending actions. Keep the Dashboard
as the main summary of fleet attention; do not repeat the same queue total on
another page without a separate action context. Exact access and queue rules
remain those of each feature specification and backend guard.

## Maintenance status colors

Keep maintenance lifecycle, approval, and vehicle status distinct. A schedule
can be `IN_PROGRESS` while approval is `UNVERIFIED`; neither state replaces the
other. Display the readable status label, never color alone.

| Dimension | Values | Presentation rule |
|---|---|---|
| Maintenance lifecycle | `UPCOMING`, `DUE`, `IN_PROGRESS`, `DONE`, `COMPLETED`, `OVERDUE`, `CANCELLED` | `DONE` means awaiting review; `COMPLETED` means the workflow is complete. Keep both labels distinct. |
| Approval | `UNVERIFIED`, `VERIFIED`, `REJECTED`, `FOR_REPAIR` | Show separately when it affects review or the next action. |
| Vehicle | `AVAILABLE`, `UNDER_MAINTENANCE`, `UNDER_REPAIR` | Keep vehicle availability separate from schedule lifecycle. `UNDER_REPAIR` takes precedence in the overall vehicle status. |

Every status pill follows the suite Soft square shape: flat tint, no ring,
border, dot, or icon. Use VMMS semantic tokens, and keep a status's color the
same in pills and status charts. Use subdued neutral styling for cancelled
work, distinguish due and overdue states, and reserve the positive completion
style for completed work. Exact token values and contrast remain in the
clients' stylesheets.

## Priority badges

Priority reads as words so it does not look like a status: only Critical is a
solid `destructive` pill with `destructive-foreground`. High is emphasized
text; Medium and Low are muted text. A priority on its own says "High
priority"; in a table or beside a label it says "High". Pickers use the suite
`ChoiceChip` convention.

## Plates

Show plates as plain text, never a chip: sans at 13px, 600, 0.01em tracking,
`tabular-nums`, `foreground`, `translate="no"`, normalized to uppercase in
code, with no border, box, or background. Keep make and model beside the plate
in secondary text. Use this wherever a vehicle is named, including rows, phone
cards, work-order titles, dashboard lists, and vehicle pickers.

## Numbers

Mono is for money (always two decimals, `₱7,670.00`) and human-facing
work-order codes only; chart axes and the one headline number may round. Plates,
dates, times, counts, percentages, odometers, and other numbers use the UI sans
with `tabular-nums`. Dates use readable words and times use 24-hour Asia/Manila
time. ISO dates stay for exports, filenames, and machine-readable values. A
relative label such as "overdue" may sit beside a due date, but does not
replace it.

## Naming a work order

People identify fleet work by vehicle and task, not by a database ID.

- **Order:** plate, then make and model, then the maintenance status. Keep the
  work-order code or ID as smaller secondary metadata, with the garage when it
  helps identify the vehicle.
- **Work-order title:** the maintenance task and vehicle lead; keep the ID out
  of the main title.
- **IDs do not break mid-value.** Keep them on one line and let the surrounding
  text wrap first.
- When the view answers what a mechanic is doing, lead with the task, then the
  vehicle. Keep the vehicle first in fleet and schedule lists.

## List rows

- **Desktop table:** lead with the task or due item, then priority when used,
  vehicle, mechanic, view-specific fields, garage when useful, and the relevant
  lifecycle/review state and due information. Give the decision field the free
  width. Keep lifecycle and approval separate when both are shown. Keep IDs out
  of primary columns; search and row details can expose them. Sortable headers
  identify the active sort.
- **Phone row:** line 1 plate and the relevant status; line 2 task (up to two
  lines); line 3 due date or odometer, assigned mechanic, and any action-needed
  state in secondary text; ID last. Use a divider row in the list rather than
  nesting a card inside another card.
- **Phone filters:** keep search visible and fold secondary filters behind one
  Filters control with the active-filter count, so useful records appear early.
- Use the suite's rounded table shell, consistent spacing, and divider lines.
  Keep row controls available and accessible without a visible generic Action
  heading. Empty values use a clear unavailable mark or explanation; do not
  infer a status from missing data.

## Detail page order on phones

Below 768px, show the task and what needs doing first: maintenance task and
vehicle, trigger and due information, checklist and work results, then people,
cost, history, and activity. Keep the primary action easy to reach; if it is in
a fixed bottom bar, do not repeat the same button in a card above it. Make
saved, submitted, rejected, and awaiting-review states explicit.

## Inside work-order cards

- Repeated checklist steps, evidence, cost lines, and history entries use
  divider lines or a small heading, not a bordered box for each item.
- Destructive actions such as cancelling work or voiding a record use the
  destructive button style or the row menu. Do not put two filled buttons side
  by side when one action is destructive.
- Show the vehicle or work order affected by a consequential action and give a
  clear confirmation or recovery path.

## Dashboard and analytics

- Put the immediate decision and one useful headline measure first. Keep
  current fleet state separate from period-based activity and label the date
  basis where it is approximate.
- Link counts to their relevant records and preserve supported filters and
  periods. Do not imply a destination is pre-filtered unless that route supports
  it.
- Charts identify their period and population. Status charts use the same
  semantic colors as status pills; other charts use chart tokens.
- Keep analytics advisory. Explain risk and recommendation inputs, identify
  stale or unavailable data, and do not present a model result as a physical
  inspection or statutory roadworthiness decision.

## Mobile offline work

Mechanics need to understand what is local and what reached the server. Show
cached data, unsynced work, syncing, and successful sync as distinct states.
Keep recoverable pending work visible through network failures and indicate
when cached information may be stale. Do not imply that a local edit or queued
submission has been accepted by the server.

## Tooling

- Use the existing VMMS confirmation, form, loading, empty, error, and success
  patterns rather than introducing parallel components.
- UI visibility is not authorization. Backend guards remain authoritative for
  roles, assignment, and data validation.
- Keep semantic tokens and shared components; do not add hard-coded palette
  values when an existing token applies.
- For a broad redesign or new interaction pattern, follow the VMMS UI/design
  workflow and update the applicable feature spec before broadening behavior.
  Check web and mobile at their target widths and confirm the UI still matches
  the role and API contract.
