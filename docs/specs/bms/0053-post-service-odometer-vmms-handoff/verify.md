# Verify: Post-service odometer verification and VMMMS handoff · spec 0053

Checklist derived from [spec 0053 acceptance criteria](index.md). BMS-local behavior can be verified independently. The candidate sender is implemented but must remain disabled until the BMS-facing integration contract and authorized deployment are approved.

**Scope note**: This checklist verifies BMS behavior and its use of the agreed API contract. It does not verify or specify another system's internal implementation.

## Contract review

- [x] Confirm the BMS-facing API contract, service identity, audience, scope, payload, response, and CS verification gate before enabling outbound delivery.
- [ ] Confirm implementation uses the accepted BMS decisions: kilometres, CS verification before delivery, and no automatic historical backfill.
- [x] Enforce the VMMMS receiver's current integer bound of 1 through 2,147,483,647 km; boundary tests accept the maximum and block the next value.
- [ ] Obtain joint owner approval for that bound and preserve BMS's existing acceptance of zero and up to two decimals outside the Flow D handoff.
- [x] Confirm `completedAt` means mobile Driver `submittedAt`; BMS receipt time remains separately stored and neither is presented as server-observed trip completion.
- [x] Confirm the Flow D contract accepts the existing pre-trip inspection `tripId`, linked through `PreTripStart`, and the vehicle snapshot taken at trip start.
- [ ] Confirm the approved service client, audience, route, scope, gateway path, rate limits, payload limits, and response schema are available to BMS.
- [ ] Agree correction behavior after VMMMS accepts an event and decide whether VMMMS review outcomes must be reflected in BMS.

## BMS Driver and CS workflow

- [x] As a Driver, enter a valid closing odometer in the existing post-service form and submit it.
- [x] Reopen the post-service record and confirm the persisted value and unit are displayed.
- [x] Upgrade an existing mobile database and confirm the SQLite migration succeeds; verify an already-queued pre-upgrade record remains compatible and a newly captured vehicle snapshot survives app restart.
- [ ] With the device offline, submit while the booking is assigned to vehicle A, reassign it to vehicle B before reconnecting, then sync. Confirm BMS retains A as the submitted vehicle ID, records server receipt time on sync, and compares A against the trip-start snapshot rather than using the current assignment.
- [ ] For an older queued record or client that omits the vehicle ID, confirm the field remains absent and backend compatibility fallback uses the current assignment.
- [ ] Confirm BMS stores the server-received timestamp separately from the mobile `submittedAt`.
- [ ] Submit a malformed, negative, or out-of-range reading; confirm existing BMS validation still responds clearly and never reports an unsaved submission as successful.
- [ ] Submit a zero or decimal reading that passes existing BMS validation; confirm it remains stored unchanged and the Flow D handoff is blocked with `INVALID_ODOMETER_READING` without preventing CS finalization.
- [ ] Confirm the odometer is optional for a new post-service submission, including with a VMMMS-sourced vehicle; an omitted value is persisted as null and does not prevent submission.
- [x] Finalize a record with an omitted odometer; confirm BMS finalization succeeds and Flow D is blocked with `INVALID_ODOMETER_READING`. Observed in the local outbox (2026-12-11): a finalized record with a null reading is `BLOCKED` / `INVALID_ODOMETER_READING`, 0 attempts.
- [ ] Confirm a record without an assigned VMMMS vehicle retains the existing BMS flow and creates no Flow D event.
- [x] As CS, open the submission and confirm the Driver-entered odometer, mobile submission time, and BMS receipt time are visible.
- [x] Verify a valid record and confirm the verification decision is audited.
- [x] Return a record with a reason; confirm it remains unfinalized and the Driver sees the reason, can correct the odometer, and resubmit.
- [x] Confirm a returned record cannot be finalized until the Driver resubmits it.
- [ ] Confirm CS cannot silently replace the Driver's submitted value unless a separately approved audit-preserving correction behavior is defined.
- [x] Confirm the trip ID comes from the pre-trip inspection linked through the recorded trip start, and the trip-start vehicle snapshot is compared with the Driver-submission vehicle.
- [ ] Confirm existing post-service records remain readable, default to Flow D ineligible, and are not automatically backfilled or emitted.

## BMS-to-VMMMS delivery

- [ ] With `BMS_VMMS_FLOW_D_ENABLED=false`, confirm valid finalized submissions create one durable `BLOCKED` candidate with `FLOW_D_DELIVERY_DISABLED`, and no HTTP request is sent.
- [ ] Confirm a CS finalization creates no event for a returned/pending record and creates no event for a submission without a VMMMS vehicle assignment.
- [ ] Confirm an eligible finalization creates exactly one durable immutable outbox event in the same transaction, with a stable event ID, linked trip ID, trip-start vehicle ID, `odometerKm`, and Driver-reported `completedAt`. Partly observed: an eligible staging finalization was delivered (2026-12-20); exactly-once, immutability, and field values were not inspected.
- [x] Confirm unavailable trip context, missing submit time, missing/mismatched vehicle, and invalid payload each create an explicit `BLOCKED` reason without undoing BMS finalization. Partly observed: no linked pre-trip is `BLOCKED` with a clear reason and the record stays Completed (staging 2026-12-20); the other reasons were not exercised.
- [x] Confirm the event excludes customer, booking, route, address, driver identity, and attachment data.
- [ ] Confirm a fractional or zero reading is not rounded and does not change the stored BMS value.
- [ ] Simulate a transient failure and confirm retry/backoff and persisted delivery state.
- [x] Confirm Admin Post-Service details show operational delivery state without exposing internal event, trip, or vehicle identifiers; confirm CS does not receive or display handoff details. Partly observed: the Admin view shows status, reason, attempts, HTTP status, and delivery time with no identifiers (staging 2026-12-20); the CS view was not checked.
- [ ] Retry the same event ID and body; confirm BMS retries consistently. Reuse the ID with a changed body; confirm BMS does not treat it as an ordinary retry and surfaces the contract error.
- [ ] Confirm permanent 4xx responses do not retry indefinitely and can be inspected; Admin retry is available only for `FAILED` delivery and when Flow D is enabled.

## BMS response handling

- [x] On any contract-approved successful 2xx intake response, mark BMS delivery accepted but do not display or record that the master odometer was applied. Observed in staging (2026-12-20): `DELIVERED`, HTTP 202, while VMMMS still showed the evidence as pending.
- [ ] On timeout, network, rate-limit, or server error, retain the outbox event and retry according to the approved policy.
- [ ] On authentication, validation, stale-reading, or conflict errors, surface the explicit response and do not report success.
- [ ] Confirm BMS does not issue direct database writes/reads to determine downstream review or master-odometer state.

## Automated checks run for optional odometer submission

- Passed: BMS mobile `tsc --noEmit`.
- Passed: `team-submission.spec.ts` (40 tests), including offline reassignment and legacy-client fallback.
- Passed: mobile post-service upload tests (3 tests), including normal upload, offline reassignment payload retention, explicit `null`, and pre-upgrade queued record compatibility.
- Passed: `trip-odometer-vmms-outbox.spec.ts` (8 tests).
- Passed: BMS completion service and mobile TypeScript checks.
- Pending: device acceptance for offline submission/reassignment, blank odometer submission, and CS finalization; authorized integrated delivery acceptance.

## Regression and boundaries

- [ ] Existing Driver post-service submission, CS verification, and trip-completion flows still work for records without a VMMMS handoff and when a candidate handoff is blocked.
- [ ] No cross-system database access, user-token impersonation, attachment transfer, or unapproved shared-auth grant is introduced.
- [ ] No Flow E utilization or Flow F inspection-defect behavior is added as part of this spec.
- [ ] Confirm BMS delivery status is not confused with downstream review or master-update status; any API returning those decisions requires a separate approved contract.
