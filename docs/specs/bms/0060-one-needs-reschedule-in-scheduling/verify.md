# Verify: one "Needs reschedule" in Scheduling · spec 0060

Tick an item only after it has been checked.

## Automated, 2026-12-05

- [x] Web lint (no errors), typecheck, tests and production build pass.

## On screen, as Operations

- [x] The filter has one "Needs reschedule", showing flagged and past bookings.
- [x] A flagged booking has the same badge as a past one, with its reason on screen.
- [x] A flagged booking offers no Assign, Edit or Reassign in the list, calendar or details.

Checked 2026-12-05 in a headless browser as BMS Operations, with CAK 9043 set Under Maintenance in the VMMMS database and then put back. The list showed the cause under the badge and in the menu note; Edit was disabled. The calendar offered only View. The details window offered only Close. The cause text inside the calendar note was not seen, and the hover text was not checked.

## Calendar and cards, 2026-12-05 (headless browser, as BMS Operations)

- [x] Flagged bookings are red in the month grid, and the calendar counts them as "needs reschedule".
- [x] The cards leave "Needs reschedule" bookings out (Assigned 14 to 10, Unassigned 12 to 9).
