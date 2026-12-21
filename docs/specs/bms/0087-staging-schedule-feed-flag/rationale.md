# Rationale

- The flag was already the agreed switch in spec 0072; the only gap was that no environment file set it, so staging stayed off.
- Staging gets `true` in the parameters file next to the other `BMS_VMMS_*` flags, so the infra deploy carries it.
- Compose passes it through with a default of `false`, like `BMS_VMMS_TRIP_ELIGIBILITY_ENABLED`, so local runs keep today's behaviour and can opt in.
- Production is not touched: its parameters are a separate decision once VMMMS's feed is verified there.
