# 0052 rationale: Referral details and photos

## Context

The panel asked at the final defense (2026-12-12) that a VMMS referral carry its checklist photos into VRMS. The question then widened: is that everything a referral should carry? The field audit in [index.md](index.md#field-audit) answers it field by field. What it rests on:

- **VMMS** keeps a work order's progress as JSON on `MaintenanceSchedule.workOrderProgress`: `executionItems` (the mechanic's work per checklist item: status, note, `measurementValue`), `partDetails` keyed by checklist item id (`partsUsed`, `quantity`, `materialCost`, `attachments`), `inspectionItems` (the Chief Mechanic's pass or fail and note), `inspectorRemarks`, `maintenanceRemarks`, `serviceOdometerReading`, `inspectionHistory`. The checklist item's label, unit, limits, expected result and instruction live on `ChecklistItem`. Photos sit in VMMS's private container under `work-orders/<scheduleId>/<attachmentId><ext>`; the only way to read one is a person's route.
- **VMMS's For Repair step clears the failed items' data first.** In `work-order-workflow.ts` (intent `REPAIR`), the failed items' execution rows go back to pending with an empty note and their `partDetails` entries are deleted, so the work order no longer lists their photos or parts. The referral sender then builds the body from that cleared progress. The files themselves stay in storage (nothing deletes them), but VMMS's person route 404s for them because it looks them up in `partDetails`. So VMMS must build the new fields from the progress as it was just before the step, and route 18 must find each file from what the referral stored.
- **VMMS has no driver.** No driver field anywhere in its schema; `assignedDriver` in its schedule DTO is an old alias of `assignedMechanic`. BMS owns drivers (`Driver`, with an optional license number and the name in welinc-auth; `DispatchAssignment.driverId` per trip; `PreTripStart` when the driver starts a trip in BMS's app; `WorkOutcome.submittedAt` when the driver finishes it; `VehicleDispatchProfile.driverId` for the regular driver). VRMS keeps its own `Driver` list (name and a required, unique LTO license) that people fill on the new ticket form. Today an ordinary ticket prefills the driver of the truck's last VRMS ticket (spec 0016, AC-11 and AC-12), and a referral ticket prefills none (spec 0029, AC-8 and AC-12; the web's comment cites 0029 AC-31, which is the VMMS odometer start beside it).
- **VRMS** keeps ticket files as `Attachment` rows (spec 0017) in its own container, rebuilds every image and opens them through 10 minute signed links. `VEHICLE_PHOTO` is Before, `PROOF` is After (spec 0018). A server made file already exists: the job order of spec 0038. The After photo removal on unlocked tickets (2026-12-12) set the pattern for a removal with a reason of 5 to 500 characters written as the audit note.
- **Azure**: both stagings run in one subscription but in different storage accounts, and each backend's identity reads only its own container.

Constraints: six days to the integration defense; VMMS's and BMS's repos are read only for us; anything they must do goes through one short message.

## Options considered

### 1. How the details travel

- **A. Structured optional fields on route 1, read leniently** (chosen). VRMS can mark a reading out of range, fill the issue lines and show the facts in one row. Lenient reading (cut, null, drop, never refuse) keeps route 1's rule that VMMS never loses a referral to a 4xx. The three objects take unknown inner keys, so VMMS can add one later without a 400.
- **B. More text in each finding's note.** What the fuel anomaly does today. No VRMS change, but VRMS can't tell a reading from a remark, can't mark out of range, and the note's 2,000 characters fill fast. Rejected.
- **C. VRMS reads the work order from VMMS on demand** (a new VMMS read route). Always current, but VRMS would depend on VMMS's JSON shape and uptime, and the For Repair step has already cleared the data. Rejected.

### 2. What stays out

- **Money** (material cost, parts and labor cost, fuel price): VMMS's maintenance costs, not the repair's. VRMS reports would double count or confuse them. The suite's ownership table already keeps costs in their own system.
- **VMMS account type**: `IN_HOUSE` or `OUTSOURCED` means who did the maintenance; VRMS's `ONLINE` or `CORPORATE` is the customer account (spec 0016). Same word, different meaning, so no mapping. The outside shop's name carries the useful part.
- **Expected return date, intervals, log number, instruction**: about the maintenance job, not the fault.

### 3. The driver (now on every new ticket)

- **A. Leave it empty on a referral unless the Admin picks one** (the proposed default). Costs nothing, but the Admin types or picks a driver VRMS could have known.
- **B. Ask BMS for the truck's regular driver** (`VehicleDispatchProfile.driverId`). A plan, not who drove. Rejected.
- **C. Prefill the truck's last VRMS driver** (what ordinary tickets do today). VRMS only learns a driver when the truck comes in for repair, so on a truck that runs daily the name is often weeks out of date.
- **D. The newest known driver: BMS's last finished trip before the ticket's moment, or VRMS's last ticket when that is newer** (chosen, on all new tickets). BMS records every trip and who finished it, so it is usually the fresher source; VRMS's own is the fallback when BMS is slower than 3 s, down, or hasn't built the read. One small BMS route on the pattern of route 9 and its existing `schedule.read` grant, so no auth change. The moment is the inspection time on a referral, so a trip after the truck was found faulty doesn't count.

How the two lists meet: VRMS needs an LTO license per driver and BMS's is optional, so a BMS driver matches a VRMS row by license first, then by an exact name when only one row has it. An unmatched BMS driver is never added in the background: the form opens Add new driver with BMS's name (and license when it fits), and the row is created only when the person saves, through the existing path, now with a `DRIVER_ADDED` row in the ticket's Activity. That keeps one way to add a driver, one audit trail, and no VRMS row without a real license.

Rejected for the match: by name alone (two drivers can share a name), and by BMS's driver id (VRMS would need a new column for one integration; the license already is the key, spec 0016).

### 4. VMMS's priority

- **A. Show it as "VMMS priority", don't set the ticket's priority** (chosen default). VMMS's priority is set by Operations when scheduling, before anyone saw the fault, so it is not a severity. Only the Admin sets a ticket's priority (VR-RL-17).
- **B. Prefill the ticket's priority from it** (`HIGH` to High, and so on). One less click, but it presents a scheduling choice as a judgement about the fault.

### 5. How VRMS gets the photos

- **A. VMMS sends references, VRMS copies on receipt through a new VMMS service route, route 18** (chosen). Same tokens, gateway and retry rule both groups already run; about 30 lines on VMMS's side; the route serves only photos the referral listed. The copy survives a VMMS remove and goes through VRMS's rebuild.
- **B. Short lived signed links (SAS) in the body.** VMMS signs nothing today and runs on managed identity, links expire before a late retry, and anyone holding one can read it. Rejected.
- **C. VRMS reads VMMS's container directly.** A role on another group's storage account, tied to their key layout. Rejected.
- **D. Bytes inside route 1.** Up to 100 MB bodies, stored as JSON by VMMS. Rejected.
- **E. Links only, or a live proxy on every view.** VMMS downtime blanks the photos and a VMMS remove changes the record. Rejected.

Only failed items' photos travel, JPEG and PNG, at most 20, copied on receipt so the Admin sees them before deciding. They live in a `ReferralPhoto` table and become `Attachment` rows that reuse the blob when the referral joins a ticket, so every attachment reader works unchanged.

### 6. Removing and moving VMMS photos

- **A. Only an Admin removes one, with a reason; nobody moves them** (chosen). A wrong or private photo can leave the ticket, and the reason and the person stay in the ticket's Activity. Moving a VMMS photo to After would misstate when it was taken.
- **B. Nobody removes them.** The record can't change, but a wrong photo would stay forever. Replaced by A.
- **C. Anyone with `ticket.files.remove_any`** (Admin and Chief Mechanic by default). Wider than "an Admin".

A new key, `ticket.files.remove_vmms` (Admin only by default), gives "only an Admin" without hard coding a role, and a custom role can be given it. Reusing `ticket.administer` would skip the catalog change but give the right to everyone who may cancel tickets.

### 7. The inspection on the ticket

- **A. A read only VMMS inspection dialog from the "From VMMS" chip, for anyone who can see the ticket** (chosen default). The mechanic sees readings, limits and notes without `integration.respond`. It reuses the referral dialog's body; one small route.
- **B. Only the issue lines' text and the photos.** Cheaper, but the limits, names and remarks stay on the referral, which mechanics can't open.

### 8. Caps

Referral photos do not count toward `uploads.max_vehicle_photos`, the same way job orders don't count toward `uploads.max_documents`; otherwise a referral could stop mechanics from adding their own Before photos.

## Decisions taken (2026-12-16)

Already picked before: VRMS copies each photo through a new VMMS route; only failed items' photos, at most 20; an Admin may remove a VMMS photo with a reason, logged in the ticket's Activity, and nobody else removes or moves them.

1. **The driver.** Changed from the proposed 3A to **3D, on every new ticket**: the newest of BMS's last finished trip and VRMS's last ticket, VRMS's own when BMS can't answer. Amends spec 0016 (AC-11, AC-12) and spec 0029 (AC-8, AC-12). About half a day VRMS side, plus one small BMS route.
2. **VMMS's priority.** As proposed (4A): shown as "VMMS priority: High" under the ticket's priority field, never set from it.
3. **The inspection on the ticket now.** As proposed (7A): the read only dialog from the "From VMMS" chip, in this build.

Smaller defaults, kept: no money and no VMMS account type on route 1; the schedule's garage prefills the new ticket's garage when it maps and the caller may use it; the reading goes into the issue description; the removal key is a new `ticket.files.remove_vmms` (not `ticket.administer`); a reason is needed on open tickets too; details and photos show on the referral before the decision; a rejected referral keeps them; a photo copied after the ticket finished is still attached; referral photos always go to Before; fuel anomaly photos wait.

Driver defaults, can be overturned: route 19 reuses `schedule.read` (no new scope); a tie goes to VRMS's ticket; a name match needs exactly one VRMS driver; the summary's `lastDriver` skips driverless tickets; every driver added on create gets a `DRIVER_ADDED` row, from BMS or typed.

## Fit for VRMS

The design reuses three tested parts of VRMS (the rebuild pipeline, the integration retry rule with its lease, the server made file pattern), adds one table, two columns and one permission key, and keeps the lock and reason rules of spec 0019. VMMS's part is one route behind a pattern it already has and a richer body built from data it already holds. BMS's part is one read route on the pattern and grant of route 9; VRMS's driver strand reuses the route 9 client and the existing new driver path, with no migration. Nothing changes in Azure, so it fits the six days and the shared subscription.
