# 0042. Job Order and Scheduling lists: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

The list pages are the "add pagination" part of the lead's 2026-12-01 request. On 2026-12-02 the user asked for Job Order and Scheduling in one spec, Job Order first, since the two lists are tied together: the Job Order page's "Distribute job order" dialog is built from the schedule list.

## Decision 1: the Job Order page joins its rows' post-service records itself

Each row's amount and payment status come from its post-service record in completion. Dispatch has no client for completion (completion calls dispatch, not the other way), so dispatch returns the page with each row's booking, and the page asks completion for those rows' records with a new `POST /post-service/for-bookings`. The merge is the same code the page used on the whole list.

## Decision 2: short summaries for the search, full rows for the page

The page searches the booking number, which only booking has. Dispatch reads a short summary of every listed job order's booking (number and status, about 100 bytes each, as in spec 0038), filters, counts and pages, then reads full bookings only for the rows shown.

## Decision 3: the dialog's list without every job order

The "Distribute job order" dialog hid bookings that already had a job order, using the whole job-order list. Only open bookings are on that dialog, so dispatch names the open bookings (For Plotting, Rescheduled, Assigned) that already have one. That list is small and gives the same dialog.

## Decision 4: scheduling stays a whole list, read efficiently

The schedule list holds open bookings only (28 locally), which come and go rather than pile up, so paging it on the server adds nothing. The waste was on the server: every booking and every confirmed assignment were read to keep 28. Booking's internal search now answers open statuses without a date range. It is limited to open statuses, so it can't be used to read the whole history.

## Decision 5: keep every answer identical

Each changed answer was compared with the old one: the schedule list and assigned bookings byte for byte, the Job Order rows against the old page's own code on the whole lists, and both pages' screens and PDFs against recordings made before the change.
