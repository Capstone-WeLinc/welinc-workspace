# Verify: VRMS registration requests and repair reopening

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

Steps derived from [index.md](index.md).

## Backend

- [ ] Verify service token type, audience, `client_id=vrms`, and `vehicle.register.write` enforcement.
- [ ] Verify DTO validation, identical replay, conflicting IDs, and duplicate pending plate behavior.
- [ ] Verify Operations queue pagination and that registering a matching vehicle marks the request ready.
- [ ] Verify `STATUS_UPDATED` reopens completed and cancelled states atomically and rejects stale/invalid events.
- [ ] Verify retirement decision 2xx success, terminal 4xx, and transient 5xx/network retry behavior.
- [x] Apply the migration `20261201000100_vrms_vehicle_register_requests_and_retry_failure` to the local VMMS database; Prisma reported all migrations applied.
- [ ] Verify seed source leaves integration records intact.

## Web

- [ ] Verify Operations can review pending request details and use the existing vehicle registration flow to match a request.
- [ ] Verify ready requests show the matched vehicle and are removed from the pending queue.

## Commands and runtime

- [x] `npm run build` passed in `welinc-backend-vmms` and `welinc-web-vmms`.
- [ ] Verify the Operations flow against a database.
- [ ] Focused unit and integration acceptance remains to be run.
- [ ] Local auth client seed was synced for `vrms` and `vmms`, and the local VRMS stack is running; exercise the end-to-end delivery and Operations flows.
- [ ] Use local auth and VRMS HTTP stubs to verify the service grants and event
      delivery contract. Partner grant provisioning remains a rollout dependency.
