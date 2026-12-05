# One "Needs reschedule" in Scheduling

Status: merged

Scheduling had two statuses and two filter options with the same name: one for past, unassigned bookings and one for bookings flagged because their truck became unavailable. Web only.

## Behavior

- One filter option, **Needs reschedule**, shows both kinds.
- Both use the same badge. Hovering it gives the reason. A flagged booking whose truck problem is still current also shows it under the badge (for example under repair or under maintenance), and in the calendar's note.
- Operations cannot assign, edit or reassign either kind, in the list, the calendar or the details dialog. A short note gives the reason.
- Flagged bookings no longer appear under the Assigned or Unassigned filters.
- The calendar shows both kinds in red and counts them as "needs reschedule".
- The Assigned Bookings and Unassigned Bookings cards leave both kinds out.
- Saved booking statuses and other pages are unchanged.
