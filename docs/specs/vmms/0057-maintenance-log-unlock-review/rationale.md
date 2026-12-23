> Historical decision record. The current contract is [Module 4](../0053-work-order-inspection-return/index.md), based on VMMS repository behavior.

# Rationale: Maintenance-log unlock review

## Context

Closed maintenance logs can be corrected only after an Operations request and Admin approval. The API already stored the request and reviewer audit data, but the schedule response omitted most of it and the detail screen showed only a compact status, requester, and reason. The page also applied only the decision status locally, so an approval did not immediately expose the active edit action. Finally, edit consumption compared the unlock's creation time with the 15-minute limit even though the limit is intended to begin when Admin approves.

## Decision

Keep the existing role and approval workflow. Return the stored review data needed for the UI, show the request context before Admin decides, and present the full history on the log detail page. Use `activatedAt` as the authoritative start of the 15-minute window for both finding and consuming the unlock. Apply the server's review response to the page state so all visible review fields match the persisted record.

## Alternatives considered

- Keep the current sparse history and require reload after approval: rejected because the state is misleading immediately after a successful action and does not help Admin make an informed decision.
- Start the edit window at request creation: rejected because an Admin review delay would reduce or eliminate the Operations user's authorized correction time.
- Extend or re-open an expired authorization: rejected because a fresh Admin review preserves explicit approval for each correction window.

## Consequences

- The existing unlock table is reused; no migration or new role is required.
- Review and history responses include the request/reviewer names, timestamps, reasons, and authorization consumption state needed by VMMS users.
- Expired unlocks remain visible as history and do not permit edits; Operations must request a new unlock.
