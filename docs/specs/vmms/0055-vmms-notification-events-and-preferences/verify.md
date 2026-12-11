# Verification: VMMS notification events and preferences

Checks derive from [index.md](index.md). Mark only evidence actually run.

## Code-level checks

- [ ] Stable event codes and unique dedupe keys cover every listed producer.
- [ ] Person-triggered schedule notifications exclude the acting user; actorless cron and integration events keep their listed recipients.
- [ ] Routine work-order alerts reach the active, permanent VMMS Mechanic specifically assigned to the work order and its assigned Chief Mechanic; overdue escalation uses schedule assignee IDs or a unique active Chief match for legacy name-only assignments, even if the person-role snapshot is stale; fuel and BMS notices remain Admin/Operations only.
- [ ] The assigned Mechanic and Chief Mechanic can each list and mark their own schedule notifications read; an unrelated assigned role cannot read them.
- [ ] Fuel anomaly/escalation notifications never include Chief Mechanic or Mechanic recipients.
- [ ] VRMS referral accepted/rejected, repair completed, and repair cancelled transitions create the corresponding event notification once.
- [ ] BMS odometer/defect events notify only after durable intake; messages clearly say pending review.
- [ ] Email and push consume the same persisted event and audience as the in-app inbox; transport failure leaves the in-app row intact.
- [ ] API enforces locked mandatory channels and persists optional settings per VMMS user.
- [ ] Web and VMMS mobile settings display current server values; VRMS preference behavior is unchanged.
- [ ] Odometer reminders are deduplicated per schedule; repeated processing creates no duplicate.
- [ ] Notification messages omit prohibited costs, customer/booking data, attachments, and credentials.

## Runtime checks

- [ ] Verify all event/audience cases with seeded accounts for Admin, Operations, Chief Mechanic, and Mechanic.
- [ ] Verify locked settings cannot be disabled via UI or direct API request.
- [ ] Change each optional setting, reload and sign in again, and confirm it persists for the same VMMS account only.
- [ ] Verify email with a local mail sink and push on an authorized Android/iOS VMMS mobile device.
- [ ] Verify duplicate partner events, repeated cron runs, retries, and transport failures do not duplicate or suppress in-app records.
- [ ] Verify the VMMS web and mobile inbox route each actionable event to its expected screen.

