# 0082: Decisions

## Where to write it

**Context:** no spec covered the calendar layout.
**Options:** add a section to 0016 (one place for Scheduling, but mixes old work with a large redesign); a new spec (easier to review).
**Decision:** a new spec.

## Bookings shown per day in Week and Day

**Context:** a day can hold more than 20 bookings.
**Options:** two per day, as in the mockups (clean, but later hours look empty); two per hour (shows the whole day's spread, but busier).
**Decision:** two per day, following the mockups. The rest are one click away in View all.

## Colours

The calendar keeps its green, amber and red. The status pill in the booking popup keeps 0076's blue and grey.

## Booking actions

The card keeps its rules: **Assign** for an unassigned booking, **Edit** only for an assigned one and only for Operations, no Assign or Edit when it needs rescheduling (0060).

## Note on past assigned bookings

**Context:** 10 of 11 assigned bookings in local data were past, shown as Assigned, yet noted as needing a reschedule (two rules from 0060).
**Options:** reword the note; treat them as Needs reschedule everywhere (changes status logic and may mislabel finished trips); leave it.
**Decision:** reword the note.

## Block length

Bookings have no duration field, so a block is one hour.
- **Operations' calendar leaves truck maintenance out (2026-12-21).** The request: the calendar should reflect scheduling only, not Under Repair or Under Maintenance. Maintenance blocks were the only truck status on it, so they are dropped for Operations, who still see maintenance where they act on it (Maintenance to review, the truck lists). Admin keeps the blocks as a read-only overview. The bookings' own "Needs reschedule" reasons stay: they are about the booking.
