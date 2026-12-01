# Outsourcing

Jira WL-E4. In house first; outsourced shops never get accounts. Back to [index](index.md).

## Slice 4: Outsourcing

### 36. Outsourced shop directory · in-progress
WL-405. An Admin managed list of approved shops.
**Done when:** Admin can add, edit and deactivate shops, and deactivated shops leave pickers but stay on old tickets.
- Note (2026-11-01, replan): from spec 0016. Add the outsourced group after In house in the assignment picker (WL-401).
- Note (2026-11-23, replan): your 2026-11-20 call in feature 56 says VMMS owns the shop list (`OutsourcedProvider`) and VRMS reads it, building no directory of its own. So this feature becomes reading that list, and the **Done when** above changes with it. Design it with feature 56 (or right after), not before.
- Note (2026-12-02, `/architect`): umbrella spec [0038](../../specs/vrms/0038-outsourced-repairs/index.md), child [0001](../../specs/vrms/0038-outsourced-repairs/0001-outside-shop-directory.md). VMMS owns the shop list (route 8, live on VMMS's `development`). VRMS shows it read only in Settings, Outside shops, with its own numbers per shop (jobs sent, at the shop now, days against promised, on time, spend, sent back), plus the At outside shops dashboard card and Analytics' In house vs outsourced section. `STUB_SHOPS` goes once route 8 is on staging. The Done when changes with it (PM list). Shop job money sits behind its own key, `ticket.outsource.costs` (Admin and Chief on; off for Chief gives Admin only closing).
- [x] Design it (spec): `/architect outsourced shop directory`
- [ ] Build it: `/develop outsourced repairs` (spec 0038 build plan step 9)
  - [ ] Outside shops section and per shop numbers, shop jobs list (AC-9 to AC-12)
  - [ ] Dashboard card and Analytics section; remove the stand in shops (AC-13, AC-14)
- [ ] Verify it: `/check verify outsourced shop directory` (waits for lock-in)
- [ ] Test it: `/test outsourced shop directory` (waits for lock-in)
- [ ] Polish it (optional, ask first): `web-design-guidelines` · `break-ui` (long shop names and addresses, empty directory)

### 37. Transfer to outsourced shop · in-progress
WL-401 and WL-404. Outsourcing only when no in house option is free, with a printable job order for the shop.
**Done when:** outsourcing needs a justification or no available in house option, the ticket turns Outsourced with shop, date sent and expected completion, a job order PDF prints, and reports can show the in house vs outsourced ratio.
- Note (2026-11-01, replan): from spec 0014. The outsourced moves (M7 to M13 in its table) are written but off; switch them on through `applyStatusMove` with this feature's trigger. Same for features 38 and 39.
- Note (2026-11-01, replan): from spec 0015. Default the Chief Mechanic to **on** for recording an outsourced transfer and for closing it (feature 38).
- Note (2026-11-03, replan): from spec 0018. Decide whether a returned outsourced truck needs an After photo. The photo rules skip moves M9 to M13 (M9 only sets `workStartedAt`).
- Note (2026-12-02, `/architect`): spec 0038, child [0002](../../specs/vrms/0038-outsourced-repairs/0002-send-to-outside-shop.md). New keys `ticket.outsource` (Admin and Chief on) and `ticket.outsource.costs`. Every send needs a reason from the new "Outsource reasons" list, the work requested and an expected return date, which becomes the due date (source `OUTSOURCE`, so it reaches BMS and the due alerts). A free mechanics snapshot is stored. The mechanics are released and the sender gets the due alerts. The server builds a job order PDF (`REP-…-S1`), stored on the ticket and never rebuilt. New move M15, Bring back in house. One `outsourced_jobs` table, migration `20261205000000_outsourced_jobs`. The After photo question from spec 0018 is settled: not required.
- [x] Design it (spec): `/architect transfer to outsourced shop`
- [ ] Build it: `/develop outsourced repairs` (spec 0038 build plan steps 1 to 5, 8 and 10)
  - [ ] Keys, migration, shared contracts: catalog keys in welinc-auth, the table, `ticketTotal()`, audit types, move messages (AC-1 to AC-8)
  - [ ] Send end to end: the context and send routes, release, due date, the dialog and job panel (AC-15 to AC-22)
  - [ ] Job order PDF: build, store, Retry, download (AC-24 to AC-28)
  - [ ] Bring back in house and the endings: M15, cancel and override, retire `PUT outside-shop`, VMMS shop name refresh (AC-23, AC-29 to AC-31)
  - [ ] Seed: outsourced history in every job state (AC-8)
- [ ] Verify it: `/check verify transfer to outsourced shop` (waits for lock-in)
- [ ] Test it: `/test transfer to outsourced shop` (waits for lock-in)
- [ ] Polish it (optional, ask first): `impeccable` · `web-design-guidelines` · `break-ui` (long job order text for the printable page)

### 38. Close outsourced repair · in-progress
WL-402. Admin or Chief Mechanic uploads the receipt and total cost and marks it done.
**Done when:** closing needs a receipt and a cost in PHP, the receipt counts as proof, and the cost shows in reports.
- Note (2026-12-02, `/architect`): spec 0038, child [0003](../../specs/vrms/0038-outsourced-repairs/0003-close-outsourced-repair.md). Closing needs `ticket.outsource.costs`, receipts (linked to the job when uploaded), the final cost and the date returned. An inspection note and an After photo are optional. The shop cost goes into a new `outsourced_cost` and the total is parts + labour + outsourced cost. No approval needed means M11 to Closed; otherwise M10 to Pending approval.
- [x] Design it (spec): `/architect outsourced repairs` (umbrella 0038)
- [ ] Build it: `/develop outsourced repairs` (spec 0038 build plan step 6)
  - [ ] Close route, receipts on the job, `outsourced_cost`, the close dialog with the approval preview (AC-32 to AC-40)
- [ ] Verify it: `/check verify close outsourced repair` (waits for lock-in)
- [ ] Test it: `/test close outsourced repair` (waits for lock-in)
- [ ] Polish it (optional, ask first): `web-design-guidelines`

### 39. Management approval for outsourced repairs · in-progress
WL-403, built on Jira's proposed rules. An approver signs off outsourced work before it closes.
**Done when:** after the receipt upload the ticket waits for approval, the approver is notified and approves or rejects with a reason, and their name and date are recorded.
- Note (2026-11-01, replan): from spec 0015. Default the Chief Mechanic to **off** for approving outsourced spend, since that is a management call.
- Note (2026-12-02, `/architect`): spec 0038, child [0004](../../specs/vrms/0038-outsourced-repairs/0004-outsourced-approval.md). Approval only when the final cost reaches `outsource.approvalThreshold` (PHP 20,000) or is more than `outsource.overAuthorizedPercent` (10%) over the authorized amount. A new key `ticket.outsource.approve` (Admin only). No self approval. Approve is M12 to Closed; Return (with a reason) is M13 back to Outsourced, prefilled for resubmission. Three new notification types and a Waiting for your approval list on the dashboard.
- [x] Design it (spec): `/architect outsourced repairs` (umbrella 0038)
- [ ] Build it: `/develop outsourced repairs` (spec 0038 build plan step 7)
  - [ ] Approve and return routes, the approval panel, the notifications, the dashboard list (AC-41 to AC-48)
- [ ] Verify it: `/check verify management approval` (waits for lock-in)
- [ ] Test it: `/test management approval` (waits for lock-in)
- [ ] Polish it (optional, ask first): `web-design-guidelines`
