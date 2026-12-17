# Verification: VMMS notification events and preferences

Checks derive from [index.md](index.md). Mark only evidence actually run.

## Code-level checks

- [ ] Stable event codes and unique dedupe keys cover every listed producer.
- [ ] Person-triggered schedule notifications exclude the acting user; actorless cron and integration events keep their listed recipients.
- [ ] Routine work-order alerts reach the active, permanent VMMS Mechanic specifically assigned to the work order and its assigned Chief Mechanic; overdue escalation uses schedule assignee IDs or a unique active Chief match for legacy name-only assignments, even if the person-role snapshot is stale; fuel and BMS notices remain Admin/Operations only.
- [ ] The assigned Mechanic and Chief Mechanic can each list and mark their own schedule notifications read; an unrelated assigned role cannot read them.
- [ ] Fuel anomaly/escalation notifications never include Chief Mechanic or Mechanic recipients.
- [ ] An open fuel anomaly notifies at days 1, 3, and 7, then once per day from day 8; resolution or fill-up voiding stops the sequence and repeated scheduler runs do not duplicate a daily notice.
- [ ] Extension request, approval, and rejection events carry their specified event codes and reach the inbox plus required email/push recipients, excluding the actor.
- [ ] Work-order submission and review-decision events carry stable codes, remain in the inbox, and create no email/push deliveries; unknown event codes are logged rather than silently treated as an in-app-only policy.
- [ ] Cancellation, log-void, and log-unlock requests and decisions carry their specified stable event codes, audiences, and in-app-only channel policy.
- [ ] Extension, cancellation, log-void, and log-unlock decisions commit their inbox notices atomically with the underlying business decision.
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

