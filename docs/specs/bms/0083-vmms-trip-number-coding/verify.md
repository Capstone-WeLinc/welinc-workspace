# 0083: Checklist

## Automated

- [x] Eligible, restricted, error status, timeout, mismatched answer, unknown reason, no route time, switched off, Subcon
- [x] Request holds only date, time, minutes and Makati flag
- [x] Assignment and trip start refused on the server without the screen's preview
- [x] Dispatch `typecheck` and `npm test`; backend `lint:ci`
- [x] Web `typecheck`, `lint`, `test`

## Against a running VMMMS (local, 2026-12-17)

- [x] Eligible and restricted trips (preview API)
- [x] A direct assign of a restricted trip is refused with 409 and nothing changes
- [ ] Already-unavailable truck keeps its repair or maintenance reason
- [ ] Stale preview, then save
- [ ] VMMMS stopped
- [ ] Mobile trip start shows the refusal
- [ ] Preview in the assign window (browser)
- [ ] Owner acceptance
- [x] During a coding window, Vehicles filtered by "Unavailable" lists only the trucks coded that day, marked Unavailable; outside the window it is empty.

## Local run, 2026-12-17

- Truck under maintenance, direct assign: 409 `VEHICLE_UNAVAILABLE`.
- Trip start by the assigned driver (API): coded truck 409 `NUMBER_CODING`; allowed truck passed the check and stopped at the missing inspection. Nothing was recorded.
- VMMMS stopped after an eligible preview: preview `unverified`; save 503 `FLEET_UNAVAILABLE`; trip start 503 `ELIGIBILITY_UNVERIFIED`.
- VMMMS stopped, availability list: All and Available load with coding unchecked; Unavailable 503.
- Thursday 5:36 PM, on screen: Unavailable listed the 9 trucks with plates ending 7 or 8, marked Unavailable; Available (20) had none of them; All showed the free ones as Unavailable and maintenance trucks as before.
- Not run: the mobile app screen itself, a narrow phone screen.
