# Truck note on the booking pages

Status: merged.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-web-bms` only.

## Problem

A booking flagged Needs Reschedule because of its truck showed the reason (for example "Truck NDG 5821 is
under maintenance in VMMMS.") on Scheduling, but not on the booking pages. Customer Support's table showed
only "Clashes with maintenance" notes (spec 0072); Admin's showed none.

## What it does

Both Customer Support and Admin booking tables show the reason under the status of a Needs Reschedule
booking. Customer Support still also sees maintenance clash notes as before.

## Acceptance

- **AC-1**: A Needs Reschedule booking with a recorded truck reason shows it on both booking pages.
- **AC-2**: A booking without a recorded reason shows no note.
