# Verify

- [x] `infra/env/staging.parameters.json` is still valid JSON; only the bms-dispatch block changed.
- [ ] After the staging redeploy, the dispatch log shows no "VMMS schedule feed read failed" warning (a 403 means the `maintenance.schedule.read` grant is missing; a 404 means VMMMS has no feed yet).
- [ ] A maintenance schedule created in VMMMS on a truck with a booked trip appears in BMS within about a minute: the trip is flagged and Operations gets "Maintenance schedule to acknowledge".
- [ ] Operations can acknowledge it in Scheduling.
