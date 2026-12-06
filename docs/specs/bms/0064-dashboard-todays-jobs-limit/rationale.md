# Why

## Context

- Both dashboards listed every job for today. Staging averages about 20 jobs a day, and the fleet is about 70 vehicles, so a busy day could list far more.
- Customer Service already limits its list (the latest 5), and Operations already limits "Job Orders to Distribute" to 5 with a "View all" button.

## Options

1. **Show 10, with View all** (chosen). The list is a working list: Admin and Operations use it to see what is coming and to assign trucks, so 10 shows most of a normal day on one screen.
2. **Show 5.** Matches Customer Service and the Job Orders card, and is the cleaner glance. On a normal day it hides three quarters of the list, so people would open Scheduling every time.
3. **No limit (as before).** Simple, but the card grows without bound.
4. **Page the list inside the card.** More controls on a card meant for a glance; Scheduling already has the full view.

## Rationale

- 10 was chosen with the team on 2026-12-06 as the middle ground between a glance and a work list.
- Trucks Out of Service is information, not a work list: Operations cannot repair a truck from the card. Typically 5 to 10 percent of a fleet is out at once, which is 4 to 7 trucks for about 70, so 5 shows a normal day and the rest is one click away. 5 was chosen on 2026-12-06. The ones due back soonest come first because that is what Operations plans around; no return date goes last.
- The window starts at the next job because the first 10 by time are mostly finished by the afternoon and are the least useful.
- The count stays true so the dashboard never understates the day.
- The number is one constant (`VISIBLE_TODAYS_JOBS`), so changing it later is a one-line change.
