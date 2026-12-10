# 0049 rationale: On hold

## Context

`ON_HOLD` has been a status since spec 0010, and spec 0014 wrote its two moves (M7 in, M8 out) but left them off for this feature. No hold record, permission key or reason exists, so today a ticket cannot go on hold, and if it could it would say nothing about why and would still turn Overdue while waiting for parts.

Since the first sketch (spec 0010's `TicketHold` with a verify first status), four things changed:
- Transfer requests (spec 0034) gave VRMS a tested pattern for "the mechanic asks, the Chief decides": a reason from an Admin list, a note, the dialogs, the banner, the phone form and the To check row.
- Due dates (spec 0030) and outside shop jobs (spec 0038) set the rule that only `setDueAt` writes the due date, and that a waiting date can replace the work date (`OUTSOURCE` source).
- The time log (spec 0039) already ends every running clock when a ticket leaves In progress and starts the caller's clock on Resume.
- Feature 66 asked that a hold carry a reason shown on the dashboard, not only "parts".

Constraints: the final defense is close, the fleet is small (three garages, tens of trucks), mechanics work mostly on the phone, and BMS plans trips from the expected back date VRMS sends on route 10.

## Options considered

### 1. Who places the hold

- **A. The mechanic asks; the ticket stays In progress until the Chief approves** (spec 0010's sketch). Rejected: the parts are missing either way, so the status, the mechanic's clock and BMS's date stay wrong for as long as the approval takes, often hours.
- **B. The mechanic places it at once; the Chief confirms or rejects afterwards** (chosen). The ticket tells the truth right away, and the Chief still has the final word: a rejection undoes the time extension (the due date goes back to where it was), so a hold cannot be used to buy time. The Chief can still reject a hold that has already ended before anyone decided (the mechanic resumed or the job went to a shop). That rejection makes no status move, and it takes back the time the hold added when the date is still the one the hold wrote. Confirm keeps the date. Without this, a quick resume would let a hold skip review.
- **C. Only the Chief places holds.** Rejected: the person who finds the part missing is the mechanic at the truck, often on the phone; routing it through the Chief adds a step with no gain.

### 2. Reasons

- **A. Parts only.** Rejected: approval waits and missing tools also stop work, and feature 66 asked for the reason on the dashboard.
- **B. An Admin list with fixed `parts` and `other` keys** (chosen). Same lookup pattern as transfer and outsource reasons; parts keeps its own fields (lines and supplier). "Mechanic away" is deliberately not a reason: that is a transfer or a reassign, which already exist.

Industry check (searched 2026-12-10): Tekmetric's job board marks a repair order "Waiting on Parts" and lets shops add custom labels such as "waiting on parts". Fleetio has no hold status; fleets use work order labels like "waiting on parts" for downtime reports. Neither documents a confirm step.

### 3. The due date during a hold

- **A. Keep the date; the ticket goes Overdue.** Rejected: Overdue would mostly mean a late parts supplier, and BMS would keep a date nobody believes.
- **B. Leave the date but show "late because on hold".** Rejected: BMS still gets the wrong expected back date, and every late list would need an exception.
- **C. Pause the clock** (chosen): save the work left at the start, show expected date plus work left while held, and restart from the end time plus work left. A held ticket is late only when its expected date passes, the same way an outside shop job is late past its return date. Every change goes through `setDueAt`, so the audit and BMS stay in step.

Industry check (searched 2026-12-10): Jira Service Management stops its SLA clocks while a ticket is in a waiting status ("Pause counting time when", for example Waiting for customer). I found no documented rule for due dates during a hold in a fleet or garage system.

While a ticket is held, the hold is the only thing that writes its due date. A hand change, a reset or an expedite accept with a date is refused, with "change the hold's expected date". Otherwise a resume would overwrite that change with the saved work left. The other two choices were weaker. Letting those writers run and then working the date out again on resume would make one date have two owners. Letting them end the hold would surprise the mechanic. Ends that finish the ticket or hand it to a shop (cancel, close by override, outsourcing) don't write the date back, because the ticket then has no date to keep or gets the shop's.

A ticket already late when held keeps no extra time (work left is never below zero). This keeps a hold from wiping out lateness that already happened.

### 4. Ending a hold

Resume is always by hand: only a person knows the parts actually came. The expected date passing flags "Parts late" and notifies, but never resumes. Outsource, cancel and an Admin override end the hold with their own cause, so an open hold exists exactly when the ticket is On hold.

### 5. Limits

Two Admin settings (`tickets.hold_confirm_hours`, `tickets.hold_max_days`) rather than constants, per the rule that thresholds live in settings. "Parts late" needs no setting because each hold has its own expected date. Feature 43's stuck check skips held tickets, so there is one rule set for waiting on purpose and one for being stuck.

## Decision

Options 1B, 2B, 3C, the manual resume, and the two settings. These were decided on 2026-12-10, together with all the places a hold shows: the sub page and count, the ticket banner, the dashboard Need you kinds, the phone, and the reports.

## Integration

No contract change and no message to the other groups. VMMS (route 2) and BMS (route 10) already accept `ON_HOLD`. Route 10 already carries `expectedReturnAt` and a free text `changeReason`. VMMS's "BMS maintenance holds" work (2026-12-10) reserves a truck in BMS for planned maintenance and is unrelated to repair holds.
