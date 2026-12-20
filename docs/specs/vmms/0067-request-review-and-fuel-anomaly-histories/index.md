# 0067. Request, review, and fuel anomaly histories

**Status**: Implemented in VMMS backend and web source; local migration and interactive acceptance pending
**Scope**: [VMMS requests and reviews](../../../scope/vmms/index.md#3-maintenance-scheduling-and-alerts), [fuel expenses and anomaly handling](../../../scope/vmms/index.md#5-fuel-expenses-and-anomaly-handling)

Decision history: [rationale.md](rationale.md). Verification plan: [verify.md](verify.md).

## Summary

Add an append-only, per-record activity history for items in Requests & Reviews
and for fuel anomalies. Authorized staff can inspect the sequence of meaningful
workflow events, including the actor, time, action, reason, and relevant state
change. These histories support operational follow-up and remain distinct from
the Admin-only business Audit Logs oversight page.

## Behavior

### Requests & Reviews

- Each reviewable record exposes a chronological history of submission or
  receipt, review decisions, and subsequent VMMS-owned status changes.
- A history entry identifies the event, actor where known, event time, reason
  where supplied, and relevant before/after status or decision values.
- Confirm and dismiss decisions are recorded as review outcomes. Confirming a
  BMS inspection handoff does not resolve an inspection defect, clear a BMS
  dispatch hold, or claim that maintenance work was completed.
- Completed decisions remain discoverable in Requests & Reviews history after
  the item leaves the pending queue. Users can open an item's history from the
  corresponding record or history view.
- Events received from existing integrations may be shown with their source
  and received time. This spec does not add or change BMS, VRMS, auth, or
  gateway contracts.

### Fuel anomalies

- Each anomaly exposes a chronological history for detection, acknowledgement,
  note changes, attachment additions/removals where supported, repair referral
  creation or status changes, resolution, and reopening where supported.
- Each event records its actor when known, timestamp, action, reason or note
  when supplied, and relevant prior/new status. Detection entries retain the
  measured efficiency, baseline, and threshold used to explain why the anomaly
  was created.
- Escalation milestones may be recorded when they change operational follow-up
  state. Routine delivery retries and duplicate notification attempts are not
  required as timeline events.
- Existing attachment authorization remains in force. History entries link to
  attachment records; they do not expose storage paths or bypass download
  permissions.

### Storage and access

- Persist workflow events append-only. Corrections are represented by a new
  event; prior entries are not edited or deleted through workflow APIs.
- Store stable subject identifiers, event type, actor identity and role when
  available, event timestamp, reason, and structured event details. Do not
  duplicate secrets, uploaded file contents, or unrelated personal data.
- Enforce the same role and record visibility rules as the parent workflow.
  This feature does not broaden access to fuel costs, anomalies, or review
  records.
- Keep Admin-only Audit Logs access and behavior unchanged. Workflow history
  is a record-level operational view, not a replacement for the central audit
  oversight surface.

## API and data impact

- Add append-only persistence for Requests & Reviews and fuel anomaly events,
  with indexes for subject and event time.
- Add read APIs for a subject's ordered history and write history entries in
  the same transaction as the workflow mutation they describe.
- Preserve existing workflow endpoints and current-record status fields for
  compatibility. A history write failure must prevent a mutation from
  succeeding without its corresponding history entry.
- Do not change shared auth, portal, gateway, BMS, or VRMS contracts.

## Acceptance criteria

1. Authorized users can open an individual Requests & Reviews record's history
   and see its submission/receipt, decisions, actors, timestamps, reasons, and
   relevant state changes in chronological order.
2. Completed review items remain discoverable with their decision history
   after leaving the pending queue.
3. Confirming a BMS inspection handoff is represented only as a review event;
   it does not imply repair completion or clear a BMS dispatch hold.
4. Authorized users can open a fuel anomaly's history and understand its
   detection evidence and subsequent acknowledgement, notes, attachment,
   referral, resolution, and supported reopening events.
5. Workflow changes and their history events commit atomically. History is
   append-only through application APIs and retains actor, time, reason, and
   relevant state data without storing secrets or file contents.
6. Existing role restrictions, attachment access, current status behavior,
   Admin-only Audit Logs access, and integration contracts remain intact.
7. Web and backend builds pass, and API/UI verification covers event ordering,
   actor and reason capture, access restrictions, transactional failure, and
   history visibility after completion.

## Verification status

Backend and web builds pass. The migration has not been applied to a local
database, and role-specific interactive acceptance remains pending. See
[verify.md](verify.md) for the remaining procedure.
