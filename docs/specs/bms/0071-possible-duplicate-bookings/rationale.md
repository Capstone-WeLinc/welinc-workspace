# Rationale

- **Flag, don't reject.** A client can need two trucks on one day; rejecting would lose a real booking.
- **Warn only when assigning**, so an urgent job isn't stuck while Customer Support is busy (owner, 2026-12-08).
- **No automatic refund** (owner, 2026-12-08).
- **Worked out when read, not stored.** Edits, reschedules and cancellations change the result with nothing to keep in step. Only "not a duplicate" is stored.
- **Limits:** a different number *and* email is not caught, nor is an address spelled very differently. Editing a booking into a match shows the tag but sends no notice.
- Operations and Admin scheduling are one screen (`pages/admin/Scheduling.tsx`). `OperationsScheduling.tsx` has the same change but no route uses it.
- Truck, driver and helper double booking is a separate matter that assignment already refuses.
