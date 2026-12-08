# Verification — 0040 Admin and Operations page access parity

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

## Acceptance checks

- Compare Admin and Operations sidebar destinations. They must match except
  Settings, Audit Logs, and the shared portal Manage People link, which remain
  Admin-only.
- Open each shared VMMS page directly as Admin and Operations.
- Open `/settings` and `/audit-logs` as Operations; both must redirect to the
  dashboard. Confirm Admin can open both.
- Confirm Chief Mechanic and Mechanic remain blocked from the web app.
- Confirm feature-specific controls and API role guards remain unchanged.

## Status

- [x] Implementation complete.
- [x] Web build passes (`npm run build`).
- [ ] Run local route/component acceptance with Admin, Operations, Chief
      Mechanic, and Mechanic fixtures; verify allowed pages, direct URLs, and
      role-specific actions.
- [x] Feature-level permission regression reviewed; this change only updates
  navigation visibility and the Settings/Audit Logs route checks.

