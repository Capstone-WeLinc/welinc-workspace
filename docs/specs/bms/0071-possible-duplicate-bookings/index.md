# Possible duplicate bookings

Status: built, not yet pushed.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms` (booking service, one migration) and `welinc-web-bms`.

## The problem

A repeated message from the website was already ignored. A client who submits the form twice sends two separate bookings, and nothing warned anyone, so two trucks could be sent.

Example: Maria books December 15, sees no confirmation, and books again five minutes later.

## What happens now

1. Two bookings **match** when they share the service date and pickup address, plus the contact number or the email. Capitals, punctuation, `+63` and short forms such as "St." and "Street" don't matter. Time is not compared.
2. Only bookings from today on that are not Cancelled or Completed are compared.
3. A new matching booking (website or Customer Support) notifies Customer Support.
4. Both show **Possible duplicate** on the Customer Support and Admin booking lists and the Admin and Operations scheduling lists. The tag opens the other booking: its summary and, for Customer Support only, an **Email** button that starts a new email (BMS sends nothing itself), **Not a duplicate** and **Request cancellation**. The phone number is not shown there.
5. Customer Support contacts the client, then either requests cancellation of the extra one (the usual request, with "Duplicate booking" filled in; Admin approves) or chooses **Not a duplicate**, which is remembered for that pair.
6. Assigning a flagged booking asks for confirmation ("Assign anyway"). It is never blocked.
7. If both were paid, the existing refund request is used. Nothing is refunded or cancelled automatically.

## Routes

| Route | Who |
|---|---|
| `GET /bms/booking/duplicates` | Admin, Operations, Customer Support |
| `POST /bms/booking/:id/not-duplicate` `{ otherId }` | Customer Support |

New table: `booking_duplicate_dismissals` (the pair, who, when).

## Acceptance

- **AC-1**: Two matching bookings are both flagged and Customer Support is notified once.
- **AC-2**: A different date, pickup address or client is not flagged.
- **AC-3**: After Not a duplicate, neither is flagged for that pair.
- **AC-4**: A flagged booking can still be assigned after confirming.
