# 0062. VMMS trip-specific number-coding eligibility

**Status**: VMMS source implementation complete; shared contract activation and runtime acceptance remain pending.
**Scope**: A read-only BMS service endpoint that evaluates a selected VMMS vehicle against the proposed trip context.

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md). Cross-system proposal: [root spec 0025](../../_root/0025-bms-trip-number-coding-eligibility/index.md).

## Contract

- `POST /vmms/fleet/vehicles/{vehicleId}/trip-eligibility` accepts a Manila service date, local dispatch time, estimated duration from 1 through 1,440 minutes, and a Makati route flag.
- The endpoint requires the BMS service identity, VMMS audience, and candidate `fleet.trip-eligibility.read` scope. It derives the plate from the active VMMS vehicle record and never persists a coding result.
- Weekday endings follow the proposed plate schedule; standard windows are 07:00–10:00 and 17:00–20:00. A Makati route uses 07:00–19:00. The full driving interval is checked, including a trip crossing midnight. Weekends have no restriction.
- Responses include the vehicle ID, eligibility, stable reason code, restricted window, policy version, and evaluation time. Unknown or inactive vehicles return not found; invalid input returns 400.
- The endpoint does not change vehicle status, maintenance schedules, work orders, or dispatch records.

## Activation boundary

The service grant, holiday and official suspension calendar, exact partner contract acceptance, gateway availability, deployment, and joint assignment/trip-start acceptance remain external gates. This implementation does not enable or provision any of them.
