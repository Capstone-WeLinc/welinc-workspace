# 0087: Switch on the VMMMS schedule feed in staging

**Status:** Built locally (2026-12-21); not yet in a pull request.

## What changes

`BMS_VMMS_SCHEDULE_FEED_ENABLED=true` is added to the bms-dispatch settings in `infra/env/staging.parameters.json`, and `docker-compose.bms.yml` passes the flag to the dispatch container (default `false`).

## Why

VMMMS reported that BMS never shows the acknowledgement for a scheduled maintenance (spec 0072, Flow B). The schedule feed reader starts only when this flag is exactly `true`, and staging never had it, so nothing was read, no block or flagged trip was created and no "Maintenance schedule to acknowledge" notification was sent.

## What does not change

- No application code. The flag already exists in `schedule-feed.service.ts` and `config/env.ts`.
- Local runs stay off unless `BMS_VMMS_SCHEDULE_FEED_ENABLED=true` is set in the environment.

## Still needed on staging (spec 0072, "Needed before switching on")

1. The auth grant `maintenance.schedule.read` for client `bms`, audience `VMMS`.
2. VMMMS's feed deployed.
3. Dispatch migrations `20261211120000_vmms_schedule_review` and `20261217120000_vmms_maintenance_acknowledge` applied.
4. Staging dispatch redeployed after this merges.
