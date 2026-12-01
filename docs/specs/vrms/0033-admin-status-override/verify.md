# Verify: Admin status override · spec 0033 · updated 2026-12-01
_Steps derived from spec 0033 acceptance criteria and its Value sourcing table. `/check verify` runs these; `/test` locks the durable ones._

Sign in on the portal (http://localhost:8000) as `vrms.admin@welinc.com` (code in `docker logs welinc_auth_service`) and as `vrms.chief@welinc.com`. Steps marked (done 2026-12-01) already passed in the `/develop` live run through the gateway.

## UI / manual
- [x] As Admin, open a Closed ticket, open the Status card ⋮ menu → "Change status…" sits above any Cancel ticket, after a divider → AC-1 (done 2026-12-01 verify run)
- [x] As Admin, open an In progress ticket → the menu item shows on every status (Open to Cancelled) → AC-1 (done 2026-12-01 verify run)
- [x] As Chief and as Mechanic → no "Change status…" in the menu → AC-1 (done 2026-12-01, by API, database and catalog evidence)
- [ ] In the portal, turn `ticket.status.override` off for Admin, wait a minute → the item is gone and the route answers 403; turn it back on → AC-1 (not run 2026-12-01, accepted by the lead)
- [x] Settings, Permissions in the portal lists "Override ticket status" under Tickets, Admin on, Chief and Mechanic off → AC-1 (done 2026-12-01, by API, database and catalog evidence)
- [x] Dialog on a Closed ticket with one mechanic → offers Assigned, In progress, For verification, Cancelled; never Closed, Open, On hold, Outsourced or Pending approval → AC-2 (done 2026-12-01 verify run)
- [ ] Dialog on a Cancelled ticket with no mechanic → offers Open, not Assigned → AC-2 (not run 2026-12-01, accepted by the lead)
- [x] Type a 4 character reason → the field says 5 to 500 characters and nothing is sent → AC-2 (done 2026-12-01 verify run)
- [x] Pick In progress on a Closed ticket whose truck is linked to VMMS → "Reopens the ticket." and "VMMS will show the truck Under Repair again." → AC-10 (done 2026-12-01 verify run)
- [ ] Same on a truck not linked to VMMS (no `vmms_vehicle_id`) → only "Reopens the ticket." → AC-10, Value sourcing (truckInVmms) (not run 2026-12-01, accepted by the lead)
- [x] Pick Closed on an open ticket → "Closes without a Chief's check." → AC-10 (done 2026-12-01 verify run)
- [ ] Pick an open status on a ticket past its due date → "This ticket will show Overdue. Change the due date after." Then change the due date in the browser clock or the data and reopen the dialog → the line follows `dueAt` against the dialog's open time → AC-10, Value sourcing (consequence lines) (not run 2026-12-01, accepted by the lead)
- [x] Open the dialog, then as the assigned mechanic press Start work in another browser, then confirm → toast "changed status since you opened this", dialog closes, the ticket reloads → AC-11 (done 2026-12-01 verify run)
- [x] Reopen a Closed ticket to In progress → the grey line "Status changed by <Admin> on <date>: <reason>" shows under the status → AC-9 (done 2026-12-01, by API, database and catalog evidence)
- [ ] Then make any normal move (Send for verification) → the grey line is gone → AC-9, Value sourcing (override line) (not run 2026-12-01, accepted by the lead)
- [x] Override an In progress ticket with no photos, no "What fixed it" notes and "Require costs before closing" on, to Closed → it closes; People card reads "Closed by override" with the Admin's name; no "verified" notice reaches the mechanic → AC-3, AC-5, AC-7 (done 2026-12-01, by API, database and catalog evidence)
- [ ] History page: that row reads "override by <Admin>" (tooltip "Closed by override by <Admin>"); a closed row with no verifier and no override reads "Closed without a verifier"; the "Verified by" filter does not list the Admin → AC-5 (not run 2026-12-01, accepted by the lead)
- [x] Audit log page: the override reads "<Admin> overrode the status of REP-…" with the before and after badges and the reason in quotes → AC-4 (done 2026-12-01 verify run)
- [x] Send back trap: Chief returns a ticket (it shows in Sent back and the banner shows), Admin removes its mechanics, overrides to Open, assigns again and moves it to In progress → no banner, not in the Sent back list → AC-8 (done 2026-12-01 verify run)
- [x] Mechanic's bell after an override of their ticket: one item "REP-… status changed", "<Admin> changed it from <old> to <new>: "<reason>"" → AC-7 (done 2026-12-01, by API, database and catalog evidence)
- [ ] A person who is both the assigned mechanic and holds `ticket.verify` gets one item, not two, on an override out of For verification → AC-7 (not run 2026-12-01, accepted by the lead)
- [x] Close a ticket, then create a new ticket for the same truck. As Admin open the closed one's dialog → "This truck has an open repair, REP-…. Close or cancel it first." with a working link; Open, Assigned, In progress and For verification greyed; Cancelled still selectable → AC-12 (done 2026-12-01 verify run)
- [x] Open that dialog, then in another tab cancel the newer ticket, and back in the first tab reload → the line is gone and the open statuses are offered → AC-12, Value sourcing (vehicleOpenTicket) (done 2026-12-01 verify run)
- [ ] Open the dialog on a closed ticket whose truck has no open ticket, then create one for that truck in another tab, then confirm In progress → the server's message with the link shows under the picker, the reason is kept, the ticket reloads → AC-12 (not run 2026-12-01, accepted by the lead)
- [x] Settings, Notifications lists "An Admin changes your ticket's status" (Your work) and "An override skips or changes verification" (Verification), email off by default → AC-7 (done 2026-12-01, by API, database and catalog evidence)

## Commands
- [x] Chief calls `POST /vrms/repairs/:id/status-override` → 403; `/vrms/permissions/me` lacks the key; Admin's has it (done 2026-12-01) → AC-1
- [x] `expectedStatus` differs → 409 `STATUS_CHANGED`; same status → 409 `SAME_STATUS`; Open with a mechanic → 409 `HAS_MECHANICS`; 4 character reason → 400; `ON_HOLD` → 400 (done 2026-12-01) → AC-2, AC-11
- [x] Assigned with no mechanic → 409 `NO_MECHANICS` → AC-11 (done 2026-12-01 verify run)
- [x] Reopen Closed to In progress: 200, `closedAt`, verifier fields and `sentBackAt` null, `workStartedAt` kept, one `STATUS_OVERRIDE` row (before, after, reason as note), no new `STATUS_CHANGE` row (done 2026-12-01) → AC-3, AC-4, AC-5
- [x] The same reopen queued a VMMS `REPAIR_EVENT` `STATUS_UPDATED` `IN_PROGRESS` and a BMS `REPAIR_UPDATE` "Status changed to In progress" (done 2026-12-01) → AC-6, Value sourcing (VMMS event)
- [x] Close by override: `closedByOverride` true with the Admin's name on detail and History, 13 `ticket.override_verification` items to verify holders, the mechanic one `ticket.status_overridden` (done 2026-12-01) → AC-5, AC-7
- [x] Override Closed to Cancelled → `closedAt` fresh, `cancellationReason` equals the reason, verifier cleared → AC-3, AC-5 (done 2026-12-01 verify run)
- [x] Override Cancelled to Open → `closedAt` and `cancellationReason` null → AC-5 (done 2026-12-01 verify run)
- [x] Override an Outsourced ticket to In progress → `vmmsProviderId` and `outsideShopName` null → AC-3 (done 2026-12-01 verify run)
- [x] Override to Closed on a ticket with a waiting BMS expedite → the expedite is declined → AC-3 (done 2026-12-01 verify run)
- [x] Two overrides on one ticket at once (same `expectedStatus`) → one 200, the other 409 with no code (stale) → AC-11 (done 2026-12-01 verify run)
- [x] With the VMMS stack up (`--build -V`, migrations deployed): reopen a VMMS linked ticket → before VMMS's change the event fails and shows on Deliveries with Retry; after it, route 4 answers the open status and route 5 a null `closedAt` → AC-6 (2026-12-02, run on staging, not locally: VMMS had already shipped its change, so the failed delivery half was not seen; reopen of REP-20261201-9KP9 answered 200 and VMMS showed the ticket In progress and the truck Under Repair again)
- [ ] Reopen a ticket whose truck is reopened past its due date → the Overdue alert fires once for that date (`due-alerts.job.ts`), unless that date was alerted before the close → AC-10 (not run 2026-12-01, accepted by the lead)
- [x] Reopen a Closed ticket whose truck has another ticket On hold → 409 `OPEN_TICKET_EXISTS` with `ticket` {id, repairNumber} naming it; no audit row, status unchanged → AC-12 (done 2026-12-01 verify run)
- [x] Same ticket Closed to Cancelled → 200 (not a reopen, no guard) → AC-12 (done 2026-12-01 verify run)
- [x] Set the truck's `is_active` false, reopen → 409 `TRUCK_INACTIVE`; set it back → AC-12 (done 2026-12-01 verify run)
- [x] `GET /vrms/repairs/:id` on that closed ticket: as Admin `vehicleOpenTicket` names the other ticket; as Chief it is null; on an open ticket it is null for everyone → AC-12, Value sourcing (vehicleOpenTicket) (done 2026-12-01 verify run)
- [x] `GET /vrms/repairs/:id` on a closed ticket: `truckInFleet` true; set the truck's `is_active` false → false (and the dialog shows "This truck is no longer in the active fleet, so this ticket can't reopen." with the open statuses greyed); set it back → AC-12, Value sourcing (truckInFleet) (done 2026-12-01, by API, database and catalog evidence)
- [x] A truck both inactive and with another open ticket → reopen answers 409 `TRUCK_INACTIVE`, and the dialog shows only that line → AC-12 (done 2026-12-01 verify run)
- [x] Fire a create and a reopen on one truck at the same moment (two `curl` in parallel) → one succeeds, the other 409 `OPEN_TICKET_EXISTS`; the truck has one open ticket → AC-12 (done 2026-12-01 verify run)
- [x] `docs/openapi.json` lists `OPEN_TICKET_EXISTS` and `TRUCK_INACTIVE` on the override route → AC-12 (done 2026-12-01 verify run)
- [x] `npm test` in welinc-backend-vrms (apply-status-move, status-override, audit-events, repairs.status specs) and `npx vitest run` in welinc-web-vrms (statusOverride, closedBy) → all pass → AC-2 to AC-11 (done 2026-12-01 verify run)

## Acceptance-criteria coverage
- AC-1: menu steps 1 to 5, command 1
- AC-2: dialog offer steps, reason step, command 2
- AC-3: close with no photos, the Closed to Cancelled, Outsourced and expedite commands, reopen command
- AC-4: audit page step, reopen command
- AC-5: People card and History steps, close and Cancelled commands
- AC-6: VMMS event command, VMMS stack run
- AC-7: bell steps, settings step, close command
- AC-8: send back trap step
- AC-9: grey line steps
- AC-10: consequence line steps, overdue alert command
- AC-11: stale dialog step, refusal commands, race command
- AC-12: the three reopen dialog steps, the reopen guard commands, the parallel create and reopen command
