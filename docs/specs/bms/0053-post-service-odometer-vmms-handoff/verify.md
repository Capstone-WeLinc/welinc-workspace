# Verify: Post-service odometer verification and VMMS handoff · spec 0053

Checklist derived from [spec 0053 acceptance criteria](index.md). BMS-local scenarios can be verified independently. Do not implement or verify outbound delivery until the BMS-facing integration contract and an authorized test environment are available.

**Scope note**: This checklist verifies BMS behavior and its use of the agreed API contract. It does not verify or specify another system's internal implementation.

## Contract review

- [ ] Confirm the BMS-facing API contract, service identity, audience, scope, payload, response, and CS verification gate before enabling outbound delivery.
- [ ] Confirm implementation uses the accepted BMS decisions: kilometres, CS verification before delivery, and no automatic historical backfill.
- [ ] Confirm accepted reading bounds, retention, and timestamp semantics.
- [ ] Confirm the Flow D contract accepts the same VMMS-sourced vehicle ID already used by BMS availability and dispatch.
- [ ] Confirm the approved service client, audience, route, scope, gateway path, rate limits, payload limits, and response schema are available to BMS.
- [ ] Agree correction behavior after VMMS accepts an event and decide whether VMMS review outcomes must be reflected in BMS.

## BMS Driver and CS workflow

- [ ] As a Driver, enter a valid closing odometer in the existing post-service form and submit it.
- [ ] Reopen the post-service record and confirm the persisted value and unit are displayed.
- [ ] Submit a malformed, missing, negative, or out-of-range value according to the approved validation rules; confirm a clear error and no false success.
- [ ] Confirm the odometer is required for a new post-service submission with a VMMS-sourced vehicle, while a record without an assigned VMMS vehicle retains the existing BMS flow and creates no Flow D event.
- [ ] As CS, open the submission and confirm the Driver-entered odometer and trip/vehicle context are visible.
- [ ] Verify a valid record and confirm the verification decision is audited.
- [ ] Return a record with a reason; confirm it remains unfinalized and the Driver sees the reason, can correct the odometer, and resubmit.
- [ ] Confirm a returned record cannot be finalized until the Driver resubmits it.
- [ ] Confirm CS cannot silently replace the Driver's submitted value unless a separately approved audit-preserving correction behavior is defined.
- [ ] Confirm existing post-service records remain readable and are not automatically backfilled or emitted.

## BMS-to-VMMS delivery

- [ ] While delivery is unimplemented, confirm BMS-local submission and CS return/finalization do not contact VMMS or create outbound events.
- [ ] Confirm a verified trip creates exactly one durable outbox event with the approved event ID, BMS trip ID, VMMS vehicle ID, `odometerKm`, and UTC `completedAt`.
- [ ] Confirm the event excludes customer, booking, route, address, driver identity, and attachment data.
- [ ] Confirm BMS sends the existing VMMS-sourced vehicle ID unchanged and does not introduce another mapping or guess an identifier.
- [ ] Simulate a transient failure and confirm retry/backoff, persisted delivery state, and Admin visibility.
- [ ] Retry the same event ID and body; confirm BMS retries consistently. Reuse the ID with a changed body; confirm BMS does not treat it as an ordinary retry and surfaces the contract error.
- [ ] Confirm permanent 4xx responses do not retry indefinitely and can be inspected/retried only through the approved recovery path.

## BMS response handling

- [ ] On the contract's successful intake response, mark BMS delivery accepted but do not display or record that the master odometer was applied.
- [ ] On timeout, network, rate-limit, or server error, retain the outbox event and retry according to the approved policy.
- [ ] On authentication, validation, stale-reading, or conflict errors, surface the explicit response and do not report success.
- [ ] Confirm BMS does not issue direct database writes/reads to determine downstream review or master-odometer state.

## Regression and boundaries

- [ ] Existing Driver post-service submission, CS verification, and trip-completion flows still work for records without a VMMS handoff.
- [ ] No cross-system database access, user-token impersonation, attachment transfer, or unapproved shared-auth grant is introduced.
- [ ] No Flow E utilization or Flow F inspection-defect behavior is added as part of this spec.
- [ ] Confirm BMS delivery status is not confused with downstream review or master-update status; any API returning those decisions requires a separate approved contract.
