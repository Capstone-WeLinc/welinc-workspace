# Verify: Request, review, and fuel anomaly histories · spec 0067

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

Steps derived from the acceptance criteria in [index.md](index.md).

## Local implementation

- [x] Build the VMMS backend after schema and API changes -> AC-5, AC-7.
      Evidence: `npm run build` passed, including Prisma Client generation.
- [x] Build the VMMS web app after adding Requests & Reviews and fuel anomaly
      timelines -> AC-1, AC-2, AC-4, AC-7.
      Evidence: `npm run build` passed (`tsc -b` and Vite production build).
- [ ] Apply the migration to a local database and confirm the new table and
      indexes -> AC-5.
- [ ] Create and review each supported request type; verify its timeline shows
      receipt/submission, decision, actor, time, reason, and state values.
- [ ] Verify completed items remain discoverable after disappearing from the
      pending queue, and that Operations cannot access Admin-only Audit Logs.
- [ ] Confirm a BMS inspection handoff and verify history records the decision
      without changing defect resolution or BMS dispatch readiness.
- [ ] For fuel anomalies, verify detection evidence, acknowledgement, note,
      attachment, repair referral, resolution, and reopening events where those
      operations are supported. Confirm links still enforce attachment access.
- [ ] Force or simulate a history-write failure for each workflow mutation;
      verify the state mutation rolls back and no partial success is reported.
- [ ] Verify events are ordered by event time, are append-only through the API,
      retain actor/reason data, and contain no secrets or uploaded file content.
- [ ] Verify existing role-based visibility, fuel data restrictions, current
      status behavior, and existing partner contracts remain unchanged.

## Acceptance status

Implementation is complete in local source. API/UI runtime checks, role access,
database migration application, and transactional failure verification remain
pending.
