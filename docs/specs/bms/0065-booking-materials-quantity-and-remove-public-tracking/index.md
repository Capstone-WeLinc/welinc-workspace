# New booking: a quantity for each protective material, a navy delivery bar, a Needs Reschedule card in Scheduling, the Job Order cards for Operations, and no public tracking page

Status: merged. Web branch `BMS/materials-quantity-and-remove-tracking` (welinc-web-bms), backend branch `BMS/materials-quantity-and-remove-tracking` (welinc-backend-bms), analytics branch `BMS/materials-quantity-and-remove-tracking` (welinc-backend-bms-analytics-ai), spec branch `docs/bms-materials-quantity-and-remove-tracking`.

Touches `welinc-web-bms` (the New Booking wizard, the Scheduling page and the Job Order page), `welinc-backend-bms` (booking, dispatch and gateway services, plus the env check in all four services) and `welinc-backend-bms-analytics-ai` (env check only). No migration.

## Problem

1. In the New Booking wizard, a protective material could only be ticked or not, so a customer needing three rolls of bubble wrap had no way to say so.
2. The "Select your delivery location" bar was red, the colour the form uses for errors.
3. The Scheduling page counted For Plotting, Assigned and Unassigned bookings but not the ones that need rescheduling (spec 0060 gave them one status and one filter), so nobody could see how many were waiting without choosing the filter.
4. The Operations Job Order page showed no counts, while Admin's showed three cards (Total, Pending, Distributed), so Operations could not see how many Job Orders there were, or how many were waiting to be distributed, without counting rows.
5. The customer tracking page (`/track/:bookingId`) and its backend are no longer wanted.

## What it does

### Quantity stepper (Step 3, Protective materials)

- A reusable `<QuantityStepper value onChange min={1} max={50} />` (`src/components/ui/QuantityStepper.tsx`): `−  qty  +`, in the style of the supplied image.
- It shows only on a ticked material, between the name and the price. Unticking hides it and the material starts at 1 the next time it is ticked. Pressing it never toggles the checkbox.
- Minimum 1, maximum 50, default 1. The `−` is dimmed at 1 and the `+` at 50. The number can be typed and is clamped to 1..50. A short message ("Maximum is 50." or "Minimum is 1.") shows when the quantity is at 50 or a typed number was pushed back. The buttons are `type="button"`.
- The price shows the line total (unit price × quantity). Above 1, a small caption such as "₱130 × 3" sits under it.
- The card shows no total, subtotal or item count. The cost summary on the Review step lists "Bubble Wrap ×3" with its line total, and the grand total includes it.
- State is `Record<string, number>`, `{ [materialId]: quantity }`. The id is the material's name, because the catalog has no separate id.
- The booking is sent with `protectiveMaterials` as `{ id, name, unitPrice, quantity }` lines.

### Backend

- The booking service accepts those lines and also plain names. It stores a material as its name repeated once per unit, which is what the rest of BMS already reads as a quantity (cost lines, completion, the Wix webhook). Nothing that reads a booking changes and no migration is needed.
- A line with a quantity outside 1..50, a fraction, or no name is rejected with a 400.
- `unitPrice` is accepted but not used: prices still come from the catalog.

### Delivery location bar

- The bar is navy `#1a1f6e` with white text, in place of red `#e32328`.

### Scheduling: Needs Reschedule card

- Admin and Operations open the same Scheduling page (`src/pages/admin/Scheduling.tsx`), so both get a fourth card, **Needs Reschedule**, after For Plotting, Assigned Bookings and Unassigned Bookings. The row is four across on wide screens, two on medium and one on narrow.
- It counts what the **Needs reschedule** filter lists: bookings flagged because their truck became unavailable, plus unassigned bookings whose date or pickup time has passed. It uses the page's existing rule, so the card and the filter always agree.
- Same look as the other cards, with a calendar-clock icon in red. It is a number only and does not filter the list when clicked, as the other cards do not.

### Job Order: the same three cards for Operations

- Admin and Operations share one page (`src/pages/operations/OperationsJobOrder.tsx`). Operations now shows **Total Job Orders**, **Pending** and **Distributed** above the list, the same three cards Admin already had, reading the same counts the page already loads.
- The cards are compact: 260px wide each, left-aligned in a row with a 16px gap, wrapping onto the next line on small screens. They no longer stretch across the row. The card's design, icons, labels and numbers are the same.
- The page's `showKpis` prop is gone: the three cards now show for everyone, so there is nothing to switch.

### Public tracking removed

- Web: the `/track/:bookingId` page and route, its special case in `AppContext`, and the `/public/tracking` session rule in the API client.
- Booking service: the public tracking controller, the tracking token and its test, and `getCustomerTracking`.
- Dispatch service: the internal `tracking` route and method that only that page used.
- Gateway: the public `/public/tracking` route.
- `CUSTOMER_TRACKING_SECRET` is no longer required by any service, and is gone from `.env.example`, `prepare-local.mjs`, the demo-seed test and the hosting handoff.

## Not changed

- The customer emails. They never carried a tracking link, so the booking confirmation and the status emails (team assigned, delivered) read as before. Their methods keep the old names `sendTrackingLink` and `sendTrackingStatusUpdate`; renaming them is left for another change.
- The Job Order list, its filter and its counts.
- The other three Scheduling counts, the filter, the calendar, the badge, and who can assign or edit.
- How materials are priced, the catalog, the Services Offered page, and every other part of the wizard.
- Older specs that mention the tracking page or secret (`_root/0014`, `vrms/0008`) are history and are left as they are.

## Testing

See [verify.md](verify.md).

## Deploy notes

- No migration. Roll the backend and web out together: an old web build sends plain names, which the new backend still takes, but a new web build sent to an old backend is rejected.
- `CUSTOMER_TRACKING_SECRET` can be removed from each environment after the deploy. Leaving it set does nothing.
- Customers who were emailed a tracking link in the past (none are sent today) will get the web app's not-found page.
