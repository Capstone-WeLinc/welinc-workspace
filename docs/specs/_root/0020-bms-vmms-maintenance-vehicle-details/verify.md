# Verification: BMS reads maintenance details from VMMS vehicles

Implementation status is separate from acceptance evidence. Run focused repository build/type checks after implementation. Do not treat local builds as cross-system runtime acceptance.

## VMMS

- [ ] Create and edit a vehicle with dimensions; verify list and detail fleet routes return the saved dimensions.
- [ ] Start an assigned work order; verify fleet routes return the work-order title/reason, `startedAt`, expected-back date, and maintenance remarks once present.
- [ ] Verify completed/cancelled work orders no longer produce active maintenance status details.
- [ ] Verify both fleet routes remain service-token protected and `Cache-Control: no-store`.

## Shared Auth and Flow B

- [ ] Verify client `bms` can request `fleet.read` and `maintenance.schedule.read` for audience `VMMS`.
- [ ] Verify the Flow B feed accepts `maintenance.schedule.read` and refuses `fleet.read` alone.
- [ ] Verify BMS Flow B requests the dedicated scope and the schedule feed returns all pages.

## BMS

- [ ] Verify the vehicle detail API prefers VMMS dimensions and active maintenance status fields, then uses BMS profile values only when VMMS returns null.
- [ ] Verify the vehicle detail panel displays Size, Reason, Since, Expected back, and Remarks from the VMMS-backed response.
- [ ] Run joint VMMS/BMS runtime acceptance through the internal service route in an authorized environment.
