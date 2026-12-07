# Truck repair dialog: One UI layout and reason validation

Status: built, not yet pushed. Follow-up to [spec 0057](../0057-vrms-repair-integration-backend/index.md).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-web-bms` only (`components/shared/Repairs.tsx`). No backend change.

## Problem

The "Truck repair" dialog (opened from "Affected by repair REP-…" on Scheduling, Job Order, Bookings and Customer Support bookings) used the modal header but a plain body: unstyled fields, a pill button, no footer. It did not look like the other modals, and a missing reason only disabled the button without saying why.

## Change

- The dialog body follows the Crew edit dialog: grey body, white section cards with the navy heading and gold bar ("Repair", "Expedite requests", "Ask VRMS to expedite for JO-…"), and a footer with Cancel and "Send expedite request".
- **Reason** is required: the label has the red asterisk, and the field shows "Enter a reason for the expedite request." when empty and "The reason must be at least 5 characters." when too short. The error shows after the field is left or after pressing Send. The button is no longer disabled by an empty reason, so the message can appear. A counter shows the 1000 character limit.
- **Needed by** (optional) can't be in the past, and the date picker starts at today.
- The Repair section on the vehicle details page (no expedite form) is unchanged.

## Acceptance

- **AC-1**: Pressing Send with an empty reason sends nothing and shows the error under the field.
- **AC-2**: A reason of 1 to 4 characters shows the length error and sends nothing.
- **AC-3**: A valid reason sends the request as before; the form clears and the list updates.
- **AC-4**: A "Needed by" date before today shows an error and sends nothing.
