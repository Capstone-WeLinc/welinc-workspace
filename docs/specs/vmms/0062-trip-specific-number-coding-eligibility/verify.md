# Verification

## Local source checks

- [ ] Validate date-only values, 24-hour dispatch times, boolean Makati flag, and a whole-minute duration from 1 to 1,440.
- [ ] Check plate endings 1–0 across Monday–Friday, weekend behavior, standard morning/evening windows, and Makati's continuous window.
- [ ] Check exact window boundaries and a duration that overlaps a window only after departure or across midnight.
- [ ] Confirm an inactive/deleted/unknown vehicle is not evaluated and no vehicle or maintenance field is written.
- [ ] Confirm only the BMS service token with VMMS audience and candidate scope can call the endpoint.

## External acceptance

- [ ] Approve and deploy the BMS client grant and gateway route in an authorized environment.
- [ ] Agree on authoritative holiday/suspension exceptions and the policy version before activation.
- [ ] Verify BMS assignment and trip-start enforcement, stale preview recheck, and fail-closed behavior jointly.
