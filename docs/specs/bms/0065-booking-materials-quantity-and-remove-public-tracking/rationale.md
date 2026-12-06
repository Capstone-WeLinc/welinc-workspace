# Why

## Context

- A booking already stores protective materials as names, and repeats a name for each unit: the cost lines count repeats ("Bubble Wrap ×2"), and the Wix webhook expands a quantity into repeats. So quantity was already part of the data; only the form could not enter it.
- The catalog has name and price only.

## Options: how the booking carries a quantity

1. **Accept `{ id, name, unitPrice, quantity }` lines and store them as repeated names** (chosen). It sends the shape that was asked for and leaves every reader of a booking (cost lines, completion, job orders, webhook) working with no migration.
2. **Store the lines as objects.** Cleaner data, but every reader would change, existing bookings would need converting, and the stored shape would differ between old and new bookings.
3. **Send repeated names from the form and change nothing else.** Smallest, but it is not the payload that was asked for.

## Options: the material id

1. **The material's name** (chosen). The catalog has no id, and the payload also carries the name and unit price, so a later rename cannot change what an old booking says.
2. **Add an id to the catalog.** A database and admin-page change for a value nothing else needs yet.

## Rationale

- Navy for the delivery bar matches the page's primary colour and the zone buttons under it. Red is used for validation errors on this form, so it read as a warning. Yellow was the other option and would have competed with the selected-zone state.
- The unit price from the form is not used: the server prices from the catalog, so a stale or edited price cannot change a booking.
- The stepper's message appears at 50 or when a typed number was pushed back, not at the default of 1, so it does not show on every ticked material.
- The tracking page needed a secret, a public gateway route, a public controller and an internal dispatch route, and no longer has a use. All of it is removed so no unauthenticated route is left behind. The emails never linked to it, so no email needed changing.

## The Needs Reschedule card

- Spec 0060 merged two "needs reschedule" cases into one status, one badge and one filter, but the page's counts did not follow: Assigned and Unassigned leave these bookings out, so they were counted nowhere.
- **A fourth card using the filter's rule** (chosen). The number always matches what the filter shows, and there is no second definition of "needs reschedule" to keep in step.
- **Count only flagged bookings (truck unavailable).** Would leave out past unassigned bookings, which the filter lists, so the card and the list would disagree.
- **Make the card a button that applies the filter.** Useful, but the other cards are not buttons, and it would add behaviour that was not asked for.
- Red for the icon because the calendar and the badge already show these bookings in red. Four cards fit one row on wide screens, so the row does not grow taller.

## The Job Order cards for Operations

- Spec 0042 gave the Job Order page its counts and showed the three cards to Admin only. Operations loaded the same counts and did not show them.
- **Show all three cards to both roles** (chosen). Operations asked for the same view as Admin, the counts are already on the page, and with nothing to switch the page has one fewer option.
- **Keep a switch so only Admin gets Total.** Was the first version of this change (Operations got Pending and Distributed). Dropped once Operations also asked for Total.
- **Copy the cards into a second page for Operations.** The two pages are one component, so a second copy would drift.
