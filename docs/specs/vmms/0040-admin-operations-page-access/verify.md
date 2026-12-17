# Verification — 0040 Admin and Operations page access

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

## Acceptance checks

- Compare Admin and Operations sidebar destinations. Requests & reviews is
  shared; Settings, Audit Logs, and Manage People are Admin-only.
- Open each shared VMMS page directly as Admin and Operations.
- Open `/settings` and `/audit-logs` as Operations; both must redirect to the
  dashboard. Confirm Admin can open both.
- Confirm Admin and Operations can open Requests & reviews. As Admin, confirm
  schedule cancellation, maintenance-log void, and fuel void requests load and
  can be reviewed with required reasons. As Operations, confirm due-date
  extensions, vehicle requests, and evidence queues load; verify extension
  approval requires a later due date and rejection requires a reason. Confirm
  Admin review actions are not shown to Operations.
- Confirm Chief Mechanic and Mechanic remain blocked from the web app.
- Confirm feature-specific controls and API role guards remain unchanged.

## Status

- [x] Implementation complete; browser acceptance for the role-specific
      queues and review actions remains pending.
- [x] Web build passes (`npm run build`).
- [ ] Run local route/component acceptance with Admin, Operations, Chief
      Mechanic, and Mechanic fixtures; verify allowed pages, direct URLs, and
      role-specific actions.
- [x] Feature-level permission regression reviewed; this change only updates
  navigation visibility and role-specific route checks.

