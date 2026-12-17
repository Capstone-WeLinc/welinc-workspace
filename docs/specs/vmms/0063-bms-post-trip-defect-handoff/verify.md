# Verification

## Local source checks

- [ ] Accept a valid failed post-trip inspection as pending evidence and emit an Operations notification.
- [ ] Reject malformed identifiers, non-UTC or invalid timestamps, unknown checklist versions, unknown codes, severity mismatch, duplicate codes, and oversized notes.
- [ ] Return a duplicate response for identical event retries and for a repeated inspection under another event ID; reject changed event content.
- [ ] Confirm/dismiss requires an Operations actor and reason and records the decision audit.
- [ ] Confirm neither intake nor review changes BMS readiness, vehicle status, odometer, maintenance schedule, or work order.
- [ ] Confirm the VMMS review queue displays post-trip evidence and offers the existing maintenance workflow action.

## External acceptance

- [ ] Approve the post-trip versioned checklist and severity mapping, payload limits, retention, response, and correction/supersession behavior.
- [ ] Grant the candidate service scope and deploy BMS and VMMS routes in an authorized environment.
- [ ] Verify BMS holds only the next trip after failure; VMMS intake, decision, and delivery failure do not clear that hold or mutate VMMS maintenance state.
