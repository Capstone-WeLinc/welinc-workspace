# Approval History cards, and no "For Verification" card

Status: merged.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-backend-bms` (booking service) and `welinc-web-bms`.

## Approvals, History tab

The cards counted requests still waiting, also on the History tab. On History they now count decided
requests (approved, rejected, withdrawn): **All decided**, **Reschedules & cancellations**,
**Refund requests**, **Leave Request**. Clicking a card filters History by that type.
The Needs action tab is unchanged.

Route: `GET /bms/approvals/counts?status=history` (Admin).

## Bookings, Admin and Customer Support

The **For Verification** card is removed, leaving six. The status and its filter option stay.

## Acceptance

- **AC-1**: On History, each card's number matches the rows listed for that type with no other filter.
- **AC-2**: A History card keeps you on History.
- **AC-3**: Neither Bookings page shows a For Verification card.
