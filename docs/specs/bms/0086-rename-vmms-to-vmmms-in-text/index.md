# 0086: Rename VMMS to VMMMS in readable text

**Status:** Built and checked locally (2026-12-21); pushed on 2026-12-21 as branch `BMS/rename-vmms-to-vmmms-text` in the four BMS repos (backend, web, mobile, analytics) and `docs/bms-rename-vmms-to-vmmms-text` in the workspace repo. No pull request yet.

Touches only text a person reads: UI labels, messages, comments and documents in the BMS repos and the BMS docs. No behavior, API, database or workflow changes.

## Problem

The maintenance system is now written **VMMMS** (three Ms). BMS screens, messages, comments and docs still said **VMMS**, so BMS and VMMMS used different names for the same system.

No earlier BMS spec covers a naming change like this (0019 and 0008 rename other labels; 0072, 0083 and 0085 are VMMMS integration work), so this is its own spec.

## What changes

Every readable "VMMS" (capitals) becomes "VMMMS":

| Where | What was changed |
|---|---|
| `welinc-web-bms` | Screen text and toasts, for example "VMMMS handoff", "VMMMS offline", "Retry VMMMS handoff", "Managed in VMMMS"; code comments; tests that read those texts |
| `welinc-backend-bms` | Messages BMS answers or logs (for example "Vehicle is under maintenance in VMMMS"), notification and audit texts, comments, test names, the READMEs and CI comments |
| `welinc-backend-bms-analytics-ai`, `welinc-mobile-bms` | Comments and texts, same rule |
| `docs/specs/bms/` | All existing BMS specs, including headings |
| `docs/context/bms/`, `docs/integration/` | Prose in the context and integration documents |

Heading anchors changed with the headings (for example `#route-a2-truck-status-vmmmms-sends-bms-receives`), so the links to them were updated too, including one in `docs/specs/_root/0026-bms-vmms-in-transit-read/index.md`.

## What does not change

These are names the software depends on. Changing them would change behavior, so they stay `VMMS` / `vmms`:

- Token audience and system codes: `audience: 'VMMS'`, `system: 'VMMS'`, the role map key in `roles.ts`, the system icon and description maps.
- Environment variables (`VMMS_INTERNAL_URL`, `BMS_VMMS_FLOW_F_ENABLED` and the like) and anything with an underscore.
- Database tables and columns (`vmms_*`), and everything under `prisma/migrations/`.
- Routes (`/vmms/...`, `/bms/integrations/vmms/...`), JSON fields such as `vmmsVehicleId`, class, file and folder names such as `VmmsFlowAService` or `vmms-fleet.provider.ts`.
- Lowercase `vmms` everywhere, including document file names such as `bms-vmms-integration.md`.
- The VMMS group's own repositories and folders (`docs/specs/vmms/`, `docs/context/vmms/`), and VRMS and auth.
- The untracked drafts `docs/context/bms/database-diagrams*` and `integration-architecture.md`, which are not part of the repo yet.

## How it was done

A script listed every tracked file in scope, replaced the word only inside comments, text strings with other words around it, JSX text and Markdown prose, and left quoted bare codes and anything with an underscore alone. It was run as a dry run first, and every changed non-comment code line was read. The first pass changed seven identifier lines by mistake (`audience: 'VMMMS'` and a few more); those were put back by hand, and a second run found only those lines left to change.

## Testing and deploy notes

- Automated checks are in [verify.md](verify.md).
- The running containers still show the old text until they are rebuilt (BMS runs without source mounts). Rebuild the BMS images and `up -d --no-deps` to see the new text.
- `docs/integration/` is shared with the other groups. Their files changed only in prose and anchors; send this as a pull request they can see.
