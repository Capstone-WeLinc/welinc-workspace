# Rationale: spec 0076

## Context
Six UI requests from the team in one batch (see [index.md](index.md)).

## Options considered
- **Badge colours:** (a) edit each badge by hand, (b) one status-to-colour table. Chosen (b) in `StatusBadge`; the other three badge components use the same palette. Pro: one meaning per colour. Con: a few statuses changed colour (for example Active went green to blue, as the reference says active is blue).
- **Weekly volume data:** (a) count in the browser from the schedule list, (b) count on the server in the dashboard call. Chosen (b): the dashboards were already moved off loading every booking (spec 0033).
- **Removing the old table's backend:** drop the rows, keep the count. The Admin dashboard and the Operations action row still need the number.
- **Photo:** the stored path and gateway route work; the only blocker found is the hosted CSP. Added an initials fallback so a failed image never shows broken.

## Rationale
Smallest change per request, shared where the same rule applies.

## Reports on the Dashboard (section 8)

- **Options:** (a) show the existing reports component inside the Dashboard, (b) split each report into its own component.
- **Chosen:** (a). The request was layout and navigation only, so calculations, exports and API calls stay untouched. `pages/admin/Reports.tsx` keeps its name although it is no longer a page. The Overview became its own component so its 15 second reload stops while a report is open.
