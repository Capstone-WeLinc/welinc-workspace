# Tell the office when a repaired truck is back

Status: pushed, not yet in a pull request. Branches: `BMS/needs-reschedule-notice` in `welinc-backend-bms` and `welinc-web-bms` (into `development`); `docs/bms-needs-reschedule-notice` in the workspace repo (into `main`). Follow-up to [spec 0057](../0057-vrms-repair-integration-backend/index.md).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms` (dispatch service only, no migration, no new route). `welinc-web-bms` and `welinc-mobile-bms` are not changed.

## Problem

When VRMS closes or cancels a repair ticket, BMS clears the truck's repair details and the "Affected by repair REP-..." flags disappear. Nobody is told. Operations and Customer Support only find out if they happen to look at the trip again, so a trip that was at risk can stay rescheduled or cancelled for no reason.

## What it does

When route 10 (`POST repair-updates`) brings a ticket from open to finished, BMS sends one notice per trip that the repair had been flagging, to Operations and to Customer Support.

| VRMS status | Title | Message |
|---|---|---|
| `CLOSED` | Repair finished: REP-... | `<service date>: truck <plate> is back. The repair finished.` |
| `CANCELLED` | Repair cancelled: REP-... | `<service date>: truck <plate> is no longer in repair. The repair was cancelled.` |

- **Which trips.** The trips the ticket was flagging just before this update: the truck's `PENDING` and `CONFIRMED` trips from today (Manila) up to the Manila date of the ticket's **previous** `expectedReturnAt`, or the next 7 days when it had none. Same rule as spec 0057, applied to the state before the update.
- **Who.** `OPERATIONS` to `/operations/scheduling`, `CUSTOMER_SUPPORT` to `/cs/bookings`, as for the "affected" notice. Notice kind `vrms.repair_finished`.
- **Once.** Dedupe key `vrms.repair_finished:<ticketId>:<bookingUuid>:<role>`. A repeated or re-delivered update adds nothing.
- **Only on the change.** A notice is sent only when the stored ticket was open and the update moves it to `CLOSED` or `CANCELLED`. These send nothing: a first-ever message that is already finished (nobody was told it was affected), a finished ticket sent again, and a late older update that the version guard ignores.
- **Other open tickets.** If the truck still has another open ticket, the truck is still in repair, so the notice is not sent for trips that the other ticket still flags.

## Not in this change

- No screen change. The notice appears in the existing bell.
- No notice for repairs that were never flagging a trip.

## Testing

- Unit tests in `vrms.spec.ts` (19 in the file, 6 new): open to `CLOSED`, open to `CANCELLED`, a repeat, a late older update, a first message already finished, a second open ticket on the same truck, no expected date, no affected trips.
- Live checks: [verify.md](verify.md).

## Deploy notes

None. No migration and no new setting.
