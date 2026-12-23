> Historical decision record. The current contract is [Module 2](../0003-operations-odometer-ownership/index.md), based on VMMS repository behavior.

# Rationale

Decision record for [index.md](index.md).

## Context

VRMS's next-slice contract defines the vehicle registration payload and expects VMMS Operations to register the vehicle. The shared checklist still labels registration as later work, and does not currently include this route. VMMS also receives `STATUS_UPDATED` events but presently refuses all updates once its state is closed. Retirement decision responses are currently accepted only for 200/202, causing permanent 4xx errors to retry indefinitely.

## Decisions

- Use the request/event identifiers and payload defined in VRMS spec 0029 child 0005; preserve the partner ownership boundary by storing requests without creating vehicles.
- Make registration requests a durable Operations queue, and transition to ready only when a VMMS vehicle with the normalized plate exists.
- Interpret `STATUS_UPDATED` with any VRMS open status as a reopen only from a terminal VMMS integration state; require monotonically increasing version and occurred-at time.
- Record permanent retirement delivery failure explicitly so the minute job does not reclaim it. Keep transient retry timing unchanged.
- Preserve existing seed behavior; source inspection shows `prisma/seed.ts` refreshes fixtures in a transaction and does not clean the database.
- Do not modify shared integration docs or auth grants in the VMMS repository. Those require cross-group agreement and a shared spec/PR.
