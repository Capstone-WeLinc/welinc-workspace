# 0052. Referral details and photos: a VMMS referral brings what the inspection saw

**Date**: 2026-12-16
**Status**: In Progress (built and on staging 2026-12-17)
**Scope**: Panel ask 2 from the final defense (2026-12-12), widened to a field by field audit of what a VMMS referral should carry. It extends route 1 of the repair integration and adds one VMMS route (18). It also changes how **every** new ticket prefills its driver: the newest of BMS's last finished trip and VRMS's last ticket, through one new BMS route (19).
**Amends**: [0016](../0016-new-ticket-assignment/index.md) AC-11 and AC-12 (the driver prefill: last VRMS ticket only) and [0029](../0029-cross-group-integration/index.md) AC-8 and AC-12 (a referral ticket starts with no driver). See AC-37 to AC-46.
**Builds on**: [0029](../0029-cross-group-integration/index.md) (route 1, the retry rule, service tokens, a referral ticket has no driver), [0016](../0016-new-ticket-assignment/index.md) (drivers, account type), [0017](../0017-file-upload-storage/index.md) (ticket files, private Blob Storage, signed links, the purge), [0018](../0018-before-after-photos/index.md) (Before and After photos), [0019](../0019-admin-ticket-editing/index.md) (reasons on finished tickets), [0024](../0024-ticket-detail-redesign/index.md) (the Photos card), [0038](../0038-outsourced-repairs/index.md) (a server made file: the job order), [0046](../0046-branches/index.md) (garage scope), [0048](../0048-new-ticket-form/index.md) (the new ticket form)

## Summary

A VMMS referral today carries the failed checklist items' labels and the Chief Mechanic's notes, and nothing else. The VRMS Admin decides, and the VRMS mechanic starts work, without the photos, the readings, the limits, the VMMS mechanic's own notes or who did the inspection, although VMMS holds all of it.

With this spec route 1 carries, all optional:
- **per failed item**: the VMMS mechanic's note, the expected result, the measurement (reading, label, unit, limits), the parts the VMMS mechanic used on it (no costs), and its photos;
- **per inspection**: the schedule title, the checklist and its version, VMMS's schedule priority, the mechanic's and Chief Mechanic's names, the outside shop when the job was outsourced, the garage, the time of the For Repair decision, and the mechanic's overall remarks;
- **per fuel anomaly**: the fill up's date, liters and station, the efficiency against the rolling average and the threshold, and who filled it.

Right after a referral arrives, VRMS fetches each photo once from a new VMMS route (route 18), rebuilds it like any upload and keeps its own copy. The Admin sees everything on the referral before deciding. Opening a ticket from it fills the issue lines with the reading, and the ticket gets the photos in its **Before** group with a "VMMS" mark. Anyone who can see the ticket can open the inspection read only from the "From VMMS" chip. Only an Admin can remove a VMMS photo, with a reason that lands in the ticket's Activity; nobody moves them.

**Money** stays out on purpose: VMMS's parts and labor costs are VMMS's maintenance costs, not the repair's. A referral without any of the new fields works exactly as today.

**The driver** doesn't come from VMMS (it has none). Instead every new ticket, ordinary or from a referral, prefills the truck's **newest known driver**: VRMS asks BMS for the truck's last finished trip before the ticket's moment (now, or the inspection time on a referral) and compares it with the driver of the truck's last VRMS ticket; the more recent wins. The picker says where it came from, "(last trip, Dec 14)" or "(drove it last, repair Nov 2)", and the person filling the form can change it. When BMS is down, slow or hasn't built the route yet, VRMS uses its own last ticket's driver, as today, and saving never waits on BMS. A referral ticket's driver stays optional.

## Field audit

What VMMS holds that a referral could carry. "Sends today" is VMMS's sender as built (`vrms-repair-referrals.service.ts`). "Gone at For Repair" marks data VMMS's For Repair step clears from the work order **before** it builds the referral (`work-order-workflow.ts`: the failed items' `partDetails` entries are deleted and their execution notes blanked), so VMMS must read the work order as it was just before that step.

### Per failed checklist item

| Field | VMMS has it (where) | Sends today | VRMS has a place | Recommendation |
|---|---|---|---|---|
| Item id | `inspectionItems[].id` (= `ChecklistItem.id`) | yes, `checklistItemId` | `Referral.findings` | keep |
| Label | `inspectionItems[].label` (the template text) | yes, `label` | `findings` | keep |
| Chief Mechanic's note | `inspectionItems[].note` | yes, `note` | `findings` | keep |
| VMMS mechanic's note | `executionItems[].note`; gone at For Repair | no | `findings` (new key) | **send** `mechanicNote`: what the person who did the work saw |
| Measurement reading | `executionItems[].measurementValue` | no | `findings` (new key) | **send** in `measurement.value` |
| Measurement label, unit, min, max | `ChecklistItem.measurementLabel/Unit/Minimum/Maximum` | no | `findings` (new key) | **send** in `measurement`; VRMS works out "out of range" itself |
| Expected result | `ChecklistItem.expectedResult` | no | `findings` (new key) | **send** `expectedResult`: the target the repair must reach |
| Instruction | `ChecklistItem.instruction` | no | none | not needed: how to inspect, not how to repair; VRMS has its known fixes |
| Requires note, requires photo | `ChecklistItem.requiresNote/requiresPhoto` | no | none | not needed |
| Parts used, quantity | `partDetails[id].partsUsed`, `.quantity`; gone at For Repair | no | `findings` (new key) | **send** as text: shows what was already replaced during the maintenance |
| Material cost | `partDetails[id].materialCost`; gone at For Repair | no | none | not needed: VMMS's maintenance cost; VRMS costs its own repair |
| Photos | `partDetails[id].attachments` (up to 5 per item, 5 MB); gone at For Repair (the files stay in storage) | no | `ReferralPhoto` (new), then ticket `Attachment` | **send** references, at most 20; VRMS copies through route 18 |
| Status | `inspectionItems[].status` | no (always `fail`) | none | not needed |
| Earlier inspection rounds | `progress.inspectionHistory` | no | none | later, if a second round ever matters |

### Per inspection (the maintenance schedule)

| Field | VMMS has it (where) | Sends today | VRMS has a place | Recommendation |
|---|---|---|---|---|
| Schedule id, work order number | `MaintenanceSchedule.id`, `.workOrderNumber` | yes | `Referral` columns | keep |
| Odometer | `progress.serviceOdometerReading`, else `Vehicle.odometer` | yes | `Referral.odometerReading` | keep |
| Chief Mechanic's remarks | `progress.inspectorRemarks` | yes, `chiefMechanicRemarks` | `Referral` column | keep |
| Title | `MaintenanceSchedule.title` | no | `Referral.details` (new) | **send** `scheduleTitle` |
| Checklist type and version | `ChecklistTemplate.type`, `.version` (through `checklistTemplateId`) | no | `details` | **send**: tells the mechanic which checklist found it |
| Priority | `MaintenanceSchedule.priority` (`HIGH`, `MEDIUM`, `LOW`, set by Operations when scheduling) | no | `details` | **send** and show as "VMMS priority". Not a fault severity (it is set before the inspection), so it does not set the ticket's priority (decision 2). A real per finding severity would need VMMS to add one to For Repair: later |
| Assigned mechanic name | `MaintenanceSchedule.assignedMechanic` (text) | no | `details` | **send** `mechanicName` |
| Chief Mechanic name | `MaintenanceSchedule.chiefMechanic` (text) | no | `details` | **send** `chiefMechanicName`: who referred it |
| Mechanic's overall remarks | `progress.maintenanceRemarks` | no | `details` | **send** `mechanicRemarks` |
| Garage | `MaintenanceSchedule.garageId` (the truck's VMMS garage when scheduled) | no | `Garage.vmmsGarageId` maps every VMMS garage (spec 0029 child 0001) | **send** `garageId`. The ticket lands in the garage the Admin picks on the new ticket form; today it is prefilled with the truck's garage. With this, the schedule's garage comes first when it maps to an active VRMS garage the caller may use. Who sees the referral stays the truck's garage (spec 0046) |
| Account type | `MaintenanceSchedule.accountType` (`IN_HOUSE` or `OUTSOURCED`: who did the maintenance) | no | none that matches: VRMS's `accountType` (`ONLINE` or `CORPORATE`) is the customer account the truck serves (spec 0016) | not sent: a different meaning; `outsourcedProvider` carries the useful part |
| Outside shop | `MaintenanceSchedule.outsourcedProvider` (text) | no | `details` | **send**: "Serviced at …"; null means in house |
| Started, completed | `startedAt`; `progress.workCompletedAt` (mechanic submitted); `completedAt` is set only on Completed, never on For Repair | no | `details` | **send** one time, `inspectedAt`: the For Repair decision. VRMS's `receivedAt` can lag it by retries |
| Expected return date | `MaintenanceSchedule.expectedReturnDate` | no | none | not needed: the maintenance job's plan; the repair's due date is VRMS's own (spec 0030) and VMMS hears it on route 2 |
| Parts, labor, total cost | `partsCost`, `laborCost`, `totalCost` | no | none | not needed: VMMS's money |
| Trigger and interval, log number, maintenance class | `triggerType`, `interval*`, `logNumber`, `progress.maintenanceClass` | no | none | not needed |

### The truck and the driver

| Field | VMMS has it (where) | Sends today | VRMS has a place | Recommendation |
|---|---|---|---|---|
| Truck id, plate | `Vehicle.id`, `.plateNumber` | yes | `Referral` columns | keep |
| Make, model, year, size, status | `Vehicle` | no | VRMS's fleet copy (routes 6 to 8) | not needed: already copied |
| Driver | **nowhere**: no driver field in VMMS's schema. `assignedDriver` in VMMS's schedule DTO is an old alias of `assignedMechanic`. The BMS pre-trip handoff to VMMS carries no driver either | no | `RepairTicket.driverId`; VRMS's own `Driver` list (name and LTO license, added on the new ticket form) | **not sent** on route 1. Comes from BMS instead (AC-37 to AC-46) |

**Where the driver comes from.** VRMS drivers are VRMS's own rows, added by people on the new ticket form (spec 0016). BMS is the only system that knows who drove a truck, and it is up to date: every trip has a `DispatchAssignment.driverId`, the driver starts it in BMS's app (`PreTripStart.driverId`, `startedAt`) and finishes it by submitting the completion form (`WorkOutcome.submittedAt`, which marks the booking Completed, spec bms/0062). VRMS's own last driver is only as fresh as the truck's last repair, often weeks old. So every new ticket asks BMS for the truck's last finished trip before the ticket's moment and takes whichever of the two is newer (decision 1). `VehicleDispatchProfile.driverId`, the truck's regular driver, is not used: it is a plan, not who drove.

### Fuel anomaly referrals (`source: FUEL_ANOMALY`)

| Field | VMMS has it (where) | Sends today | VRMS has a place | Recommendation |
|---|---|---|---|---|
| Fuel transaction id | `FuelFillUp.id` | yes, `fuelTransactionId` | `Referral` column | keep |
| Efficiency, rolling average | `FuelAnomaly.efficiency`, `.rollingAverage` | only as text in the finding's note | `Referral.details.fuel` (new) | **send** as numbers |
| Threshold, baseline samples | `FuelAnomaly.thresholdPercent`, `.baselineSamples` | no | `details.fuel` | **send** `thresholdPercent`; samples not needed |
| Fill up date, liters, station | `FuelFillUp.entryDate`, `.liters`, `.stationNameSnapshot` | no | `details.fuel` | **send** |
| Filled by | `FuelFillUp.filledBy` (free text name) | no | `details.fuel` | **send** as text, shown as "Filled by"; never linked to a VRMS driver (free text, no license) |
| Odometer | `FuelFillUp.odometer` | yes | `odometerReading` | keep |
| Price, total cost, PO and SI numbers | `FuelFillUp` | no | none | not needed: money |
| Anomaly note, acknowledgment | `FuelAnomaly.note`, `.acknowledgment` | note only, inside the finding's note | `findings` | keep as today |
| Anomaly attachments, receipt | `FuelAnomalyAttachment`, `FuelReceiptAttachment` | no | `ReferralPhoto` could hold them | later: route 18 would read a second VMMS table; VRMS's side is one filter (AC-4) |

## Requirements

**User stories**:
- As a VRMS Admin, I want the inspection's photos, readings and notes on a referral, so I can decide open, add or reject with the evidence in front of me.
- As a VRMS mechanic, I want the inspection on my ticket, so I see the fault, its reading and the target before I walk to the truck.
- As a Chief or Admin, I want the VMMS photos kept even if VMMS later removes them, so the ticket's Before record is complete.

**Acceptance criteria**:

*Route 1 carries the inspection*
- **AC-1**: Route 1 (`POST /vrms/integrations/vmms/repair-referrals`) gains an optional `photos` list: `{ photoId: uuid, checklistItemId: uuid, fileName: string }[]`. Missing or empty means no photos. `photoId` is VMMS's attachment id. A photo whose `checklistItemId` is not one of the referral's findings, and a repeat of a `photoId` already in the body, are ignored, never refused: VMMS never retries a 4xx, so a refusal would lose the whole referral. Ids that are not uuids are 400, as for every id on route 1. `fileName` is cut at 255 characters.
- **AC-2**: VRMS keeps the first **20** photos in body order and ignores the rest. The referral detail says "20 of 27 photos" when it cut some.
- **AC-3**: Every new field is part of the body the duplicate check hashes (`payloadHash`, the body as received), so the same `referralId` with any changed field answers 409 `REFERRAL_ID_REUSED`.
- **AC-4**: A fuel anomaly referral carries no `photos` and no `inspection`: VRMS ignores them when present.
- **AC-5**: Each finding gains optional `mechanicNote`, `expectedResult`, `measurement { label, unit, value, min, max }`, `partsUsed` and `quantity`. They are read leniently, never refused: text is trimmed and cut (`mechanicNote` 2,000, `expectedResult` 500, `partsUsed` 200, `quantity` 20, measurement `label` 100 and `unit` 30), empty becomes null; a measurement number that is not a finite number becomes null; a measurement with no `value` is dropped. They are stored in the finding's JSON beside `label` and `note`.
- **AC-6**: An optional `inspection` object: `scheduleTitle` (100), `checklistType` (100), `checklistVersion` (whole number, else null), `priority` (`HIGH`, `MEDIUM` or `LOW`, else null), `mechanicName` (100), `chiefMechanicName` (100), `outsourcedProvider` (150, null for in house), `garageId` (uuid, else null), `inspectedAt` (ISO 8601 UTC, else null), `mechanicRemarks` (4,000). Read leniently as in AC-5 and stored in `Referral.details`.
- **AC-7**: An optional `fuel` object, read only with `source: 'FUEL_ANOMALY'`: `entryDate` (`YYYY-MM-DD`), `liters`, `stationName` (100), `efficiencyKmPerL`, `rollingAverageKmPerL`, `thresholdPercent` (number or null), `filledBy` (100). Read leniently and stored in `Referral.details.fuel`.
- **AC-8**: `measurement`, `inspection` and `fuel` are plain objects to the validation pipe: a key VRMS doesn't know inside them is ignored, so VMMS can add one later without a 400. A top level field VRMS doesn't know is still 400 (as today), so VRMS ships before VMMS sends anything new. Route 1 carries no cost and no driver field.

*Copy on receipt*
- **AC-9**: In the same transaction that stores the referral, VRMS writes one `ReferralPhoto` row per kept photo, state `PENDING`. After the commit, VRMS tries each copy at once (not awaited by the 202), and a worker every minute picks up rows that are due. The 202 answer does not wait for any copy.
- **AC-10**: A copy calls route 18 (AC-33) with VRMS's service token through the gateway, timeout **30 s** per photo. On a 200, the bytes go through spec 0017's checks and rebuild: type from the first bytes (JPEG, PNG or HEIC only), at most `uploads.max_file_mb`, rebuilt to JPEG with a WebP thumbnail, EXIF removed. The copy is stored in `vrms-attachments` under `referrals/<referralId>/<referralPhotoId>/file.jpg` and `thumb.webp`, blob first, then the row (state `COPIED`, with key, size, width, height, `sha256` of the bytes as fetched).
- **AC-11 (retry rule)**: Each answer sets the row's next state by the integration's retry rule (`retry-rule.ts`, the same table as deliveries):

  | Answer | State |
  |---|---|
  | 200 and the rebuild works | `COPIED` |
  | 401, 403, 408, 429, 5xx, network error, timeout | stays `PENDING`, next try after 30 s doubling up to 1 hour |
  | 404 or 410 (VMMS no longer has it) | `SKIPPED`, reason "Removed in VMMS" |
  | 200 but the wrong type, too large, or the rebuild fails | `SKIPPED`, reason "Not a usable photo" |
  | any other 4xx | `FAILED` at once, code kept |
  | still not copied 24 hours after the first try | `FAILED` |

  Rows are claimed with a lease like deliveries, so two replicas never copy the same photo.
- **AC-12**: `POST /vrms/referrals/:id/photos/retry` (`integration.respond`, garage scope) sets every `FAILED` or `SKIPPED` photo of the referral back to `PENDING` with a fresh 24 hours, and tries them at once. Answers 202 with the referral's photo states. Nothing else retries a `SKIPPED` photo.
- **AC-13**: A copy that keeps failing never blocks anything: the referral can be opened, added or rejected, and the ticket works normally.

*On the referral*
- **AC-14**: `GET /vrms/referrals/:id` gains `details` (AC-6 and AC-7 as stored, with `garage: { id, name } | null` for a `garageId` that maps to a VRMS garage), the new finding keys (AC-5) with `measurement.outOfRange` worked out by VRMS (below `min` or above `max`), `photos: { id, checklistItemId, fileName, state, reason, removed, url, thumbnailUrl }[]` (links only for `COPIED` photos not removed on a ticket, signed like ticket files, 10 minute window) and `photosCut: { kept, sent } | null`. The list (`GET /vrms/referrals`) gains `photoCount` (copied ones). Same permission and garage scope as today (`integration.respond`).
- **AC-15**: The referral dialog shows, above the findings, one facts row: work order, schedule title, checklist and version, "VMMS priority High", "Serviced by …", "Referred by …", "Serviced at …" (outsourced only), "Inspected at <garage>" and the inspection time; only the facts that came. Each finding shows its label, a reading chip ("2 mm, below 3 mm" in the danger tint when out of range, plain otherwise), the expected result, the Chief Mechanic's note, the mechanic's note, the parts used, and its photos as thumbnails (a tap opens the photo viewer). The mechanic's overall remarks show under the Chief Mechanic's remarks. A fuel anomaly shows "5.1 km/L against a 7.8 km/L average (35% below; flags at 20%)", the fill up ("120 L at <station>, 14 Dec") and "Filled by …".
- **AC-16**: Photo lines on the dialog: while copies run, "Copying 3 photos from VMMS"; when some are not copied, "2 photos could not be copied from VMMS" with a **Retry** button (AC-12) for a caller with `integration.respond`. A referral without photos or new fields shows exactly what it shows today.
- **AC-17**: A rejected referral keeps its details and photos, read only, on its detail. Copies of a rejected referral still finish.

*Opening a ticket or adding to one*
- **AC-18**: The new ticket form filled from a referral (spec 0048) prefills the garage with the referral's `details.garage` when it is active and the caller may open tickets there, else the truck's garage (today). Each issue line's description is "Label: note" as today, plus the reading when there is one ("Reading 2 mm, allowed 3 to 12 mm"), cut to the 500 character limit. The add to ticket dialog fills its lines the same way.
- **AC-19**: The priority field shows "VMMS priority: High" under it when the referral has one (decision 2); it never sets or changes the ticket's priority, which only the Admin picks.
- **AC-20**: The driver is prefilled by the newest known driver rule (AC-37 to AC-46), with the inspection time as the moment. It stays optional on a referral ticket: the person can clear it, and a ticket saved without one keeps `driverId` null and reads "None (from VMMS)" (spec 0029, AC-12).

*On the ticket*
- **AC-21**: When a referral is linked to a ticket (opened through `RepairsService.create` with `referralId`, or added through `ReferralDecisionsService.addToTicket`), every `COPIED` photo not yet linked becomes an `Attachment` on that ticket in the same transaction: kind `VEHICLE_PHOTO` (Before) always, even when work has started, `referralPhotoId` set, `storageKey` and `thumbnailKey` the referral copy's keys (no second copy), uploader name "VMMS", uploader id the system id spec 0038 uses.
- **AC-22**: A photo copied after its referral was linked is attached by the copier, under the ticket row lock, the same way. Linking is idempotent (`Attachment.referralPhotoId` is unique, and a removed one is never linked again). It also happens on a finished ticket: the photo was taken before the repair.
- **AC-23**: A linked photo whose bytes match a live photo already on the ticket (spec 0018's photo group and `sha256` unique index) is not linked again; the referral photo stays `COPIED` and shows on the referral only.
- **AC-24**: Each link writes one audit row on the ticket, `REFERRAL_PHOTOS_ADDED` (category FILES), system actor, with the count and the work order: "3 photos from VMMS WO-20261216-000123". No `ATTACHMENT_ADDED` rows for them.
- **AC-25**: Referral photos do **not** count toward `uploads.max_vehicle_photos` (`checkCaps` counts only rows with no `referralPhotoId`). A VMMS photo counts as the Before photo Start work asks for.
- **AC-26**: `GET /vrms/repairs/:id/referrals` (new) answers the referrals linked to the ticket, each with the AC-14 detail minus the decision fields, to anyone who can see the ticket (`ticket.view` and its garage rules); no `integration.respond` needed. The "From VMMS" chip on the ticket header becomes a button that opens a read only **VMMS inspection** dialog with the AC-15 content, one section per referral, without the decision buttons. The route answers `{ items: [...] }`.

*Removing and moving VMMS photos*
- **AC-27**: Nobody moves a VMMS photo: `canMove` is false for any attachment with `referralPhotoId`, and the move route answers 409 `FILE_FROM_VMMS`, "Photos from the VMMS inspection can't be moved."
- **AC-28**: Only a holder of the new key `ticket.files.remove_vmms` at the ticket's garage may remove one (`canRemove` true only for them). Anyone else, the uploader rule and `ticket.files.remove_any` included, gets 403 `FILE_FROM_VMMS`, "Only an Admin can remove a photo from the VMMS inspection."
- **AC-29**: The remove always needs a `reason` of 5 to 500 characters after trimming (400 `REASON_REQUIRED` otherwise), on open tickets too. On a Closed or Cancelled ticket it also needs the ticket unlocked (409 `TICKET_FINISHED` otherwise), the same lock rule as the After photo removal. The removal is the usual soft delete and writes `ATTACHMENT_REMOVED` (category FILES) with the reason as its note, so it shows in the ticket's Activity with who removed it and why.
- **AC-30**: A removed VMMS photo shows on the referral as "Removed on the ticket", without a link. After removal its blobs follow the normal purge of removed files; before that, the retention purge and the orphan sweep never delete a referral photo's blobs. The sweep gains the `referrals/` prefix, checked against `referral_photos.id`, for half written copies only (no row, or a row that ended SKIPPED or FAILED, after 24 hours).

*Who sees them*
- **AC-31**: Visibility is the ticket's: anyone who can see the ticket (spec 0046) sees its VMMS photos and its VMMS inspection. Before the ticket exists, only callers with `integration.respond` in the truck's garage see them (the referral routes). Photos are not cost paperwork (`costsOnly` false).
- **AC-32**: The attachment view gains `fromVmms: { workOrderNumber, checklistLabel } | null`. The Photos card shows those photos first in Before with a small navy "VMMS" mark (the `FromVmmsChip` tint), the checklist label as the viewer's caption, no move control, and a remove control only for an AC-28 holder (it asks for the reason). They never show "Added after work started" (spec 0024, AC-22). The phone app already follows `canRemove` and `canMove`; its "VMMS" mark is a later step.

*VMMS side, auth and docs (see Needs VMMS)*
- **AC-33**: Route 18, served by VMMS: `GET /vmms/integrations/vrms/repair-referrals/:referralId/photos/:photoId`, service token from client `vrms`, audience `VMMS`, scope `repair.referral-photo.read`. It answers 200 with the file bytes and its `Content-Type` only when `photoId` is in that referral's sent `photos`, reading the file from what the referral stored (the work order no longer lists it after For Repair); 404 when it is not listed or the file is gone. `Cache-Control: no-store`.
- **AC-34**: welinc-auth: the client seed grants `vrms` on `VMMS` the scope `repair.referral-photo.read` (`prisma/seeds/clients.seed.ts`), and the VRMS catalog (`prisma/catalog/vrms.ts`) gains `ticket.files.remove_vmms`: label "Remove photos from VMMS", group Tickets, subgroup "Overrides and approvals", description "Remove a photo from the VMMS inspection, with a reason.", Admin on, Chief Mechanic and Mechanic off, locked off for Mechanic.
- **AC-35**: `docs/integration/repair-integration.md` gets route 1's new fields with their lengths, route 18 in the routes table, the new grant, and one VMMS checklist item (the ready to send text below).

*Data and seed*
- **AC-36**: The demo seed gives one waiting inspection referral full details (a reading out of range, an expected result, names, checklist, priority) and two copied photos (spec 0032's seed photos), one fuel anomaly referral its `fuel` details, and one ticket opened from a referral its photos, so the panel sees the flow without VMMS.

*The driver, on every new ticket (decision 1; amends spec 0016 AC-11 and AC-12, spec 0029 AC-8 and AC-12)*
- **AC-37**: `GET /vrms/new-ticket/last-driver?vehicleId=<uuid>&referralId=<uuid>` (new; `ticket.create`, the vehicle summary's garage rule; `referralId` optional and, when given, readable only as `GET /vrms/referrals/:id` is, else 404) answers the truck's two candidates and which one to prefill:
  ```ts
  {
    bms: 'OK' | 'UNAVAILABLE' | 'NOT_LINKED';   // NOT_LINKED: the truck has no vmmsVehicleId
    lastTrip: { driverId: string | null; name: string; licenseNumber: string | null;
                endedAt: string; bookingNumber: string } | null;     // from BMS, matched (AC-41)
    lastTicket: { driverId: string; name: string; licenseNumber: string;
                  at: string; repairNumber: string } | null;         // VRMS's own
    prefill: 'LAST_TRIP' | 'LAST_TICKET' | null;
  }
  ```
  The moment T is now; with `referralId` it is the referral's `details.inspectedAt`, else its `receivedAt`.
- **AC-38**: `lastTicket` is the driver of the truck's newest non cancelled ticket created before T **that has a driver**, when that driver is active and not deleted; `at` is that ticket's `createdAt`. The vehicle summary's `lastDriver` (spec 0016, AC-11) uses the same rule with T = now, so a driverless referral ticket no longer hides the last real driver.
- **AC-39**: `lastTrip` comes from BMS route 19 (`GET /bms/integrations/vrms/vehicles/:vmmsVehicleId/last-trip?before=<T>`, scope `schedule.read`, the shape in [Route 19](#route-19-last-finished-trip-bms-serves)), read through the same client as route 9: one 3 s budget, one fresh token after a 401, nothing stored or cached. Any failure (timeout, network, no token, any non 2xx including 404 while BMS hasn't built it, a body of the wrong shape) answers `bms: 'UNAVAILABLE'` and `lastTrip: null`; a trip whose `endedAt` is after T is dropped. The route answers within 3.5 s whatever BMS does.
- **AC-40**: `prefill` is `LAST_TRIP` when `lastTrip.endedAt` is later than `lastTicket.at` (or there is no `lastTicket`), `LAST_TICKET` when the ticket is as recent or later (or there is no `lastTrip`), null when there is neither.
- **AC-41**: A BMS driver is matched to VRMS's `Driver` list: first by license (trimmed, upper cased) equal to an active driver's `licenseNumber`; else by name (trimmed, case and repeated spaces ignored) equal to exactly **one** active driver's name; else no match (`driverId` null). Two or more name matches are no match. A license that matches an inactive or deleted VRMS driver is no match, so saving it as a new driver reactivates that row (spec 0016, AC-6). `licenseNumber` is sent to the web only when it fits VRMS's LTO format (`A01-23-456789`), else null.
- **AC-42**: The new ticket form calls the route once per picked truck, beside the vehicle summary. Only while the driver is still empty and the person hasn't touched it: `prefill: 'LAST_TRIP'` with a `driverId` picks that driver; with no `driverId` it opens **Add new driver** with BMS's name and license filled (the license left empty for the person to type when BMS has none, since VRMS needs one); `LAST_TICKET` picks that driver. A choice made while the route is loading wins, and the prefill never overwrites one. While it loads, the driver field stays usable with "Looking up the last driver…".
- **AC-43**: The picker marks the source next to the name: the matched BMS driver "(last trip, Dec 14)", the last ticket's driver "(drove it last, repair Nov 2)"; when both are the same person, only the newer mark. This replaces spec 0048 AC-3's plain "(drove it last)". Dates are Asia/Manila, with the year added when it isn't this year. An unmatched BMS driver shows the line "From BMS: last trip Dec 14, BN-…" under the Add new driver fields. `bms: 'UNAVAILABLE'` changes nothing on screen beyond what the form shows today (the trips card already says when BMS can't be reached).
- **AC-44**: The person filling the form (`ticket.create`) may change or clear the prefill (clear only where the driver is optional, a referral ticket); after saving, the driver is changed through spec 0019's ticket edit (`ticket.edit`, Admin by default), as today. Saving never waits on BMS.
- **AC-45**: A VRMS driver row is only ever added on save, by the person saving the ticket, through the existing new driver path (`driverForLicense`: `DRIVER_EXISTS` 409, the "Use <name>" switch, reactivation, `isVerified` false), never by the read route and never in the background. Every new or reactivated driver on create now writes one ticket audit row, `DRIVER_ADDED` (category EDITS): "Driver Juan Dela Cruz (A01-23-456789) added", plus ", from BMS trip BN-…" when the create body's `newDriver.fromBmsTrip` (optional booking number, at most 50 characters, used only for this note) is set.
- **AC-46**: `docs/integration/repair-integration.md` and `bms-vrms-integration.md` list route 19 (C6) as asked, not built, with its shape and the BMS checklist item; the ask in [Needs BMS](#needs-bms) goes to the BMS group. VRMS ships its side first: until BMS answers, every ticket behaves as AC-39's fallback, which is today's prefill plus the referral prefill.

## Decision

**Chosen option**: VMMS sends the inspection's details as optional, leniently read fields on route 1 (no money, no driver), plus photo references; VRMS copies each photo into its own storage on receipt through a new VMMS service route (route 18). Only an Admin removes a VMMS photo, with a reason. VMMS's priority is shown, never applied, and anyone who can see the ticket opens the inspection read only from the "From VMMS" chip. Every new ticket prefills the newest known driver, BMS's last finished trip or VRMS's last ticket, through a new BMS read (route 19), falling back to VRMS's own when BMS can't answer.

**Decisions taken (2026-12-16)**:
1. **Driver**: the newest known driver on **all** new tickets, ordinary and referral (changed from the proposed "empty on a referral"). VRMS's last repair is often stale; BMS knows every trip.
2. **VMMS priority**: as proposed, shown as "VMMS priority: High" under the ticket's priority field, never set from it.
3. **Inspection on the ticket**: as proposed, the read only VMMS inspection dialog from the "From VMMS" chip, in this build.

Structured fields, instead of more text in the finding's note, let VRMS mark a reading out of range, fill the issue lines and show the facts in one row. Reading them leniently keeps route 1's rule that a referral is never lost over a detail. The photo copy survives anything VMMS later does to its work order and keeps VRMS's rule that no file is stored unchanged; fetching through a service route uses what both groups already run and needs no storage access across groups. The driver read copies route 9's pattern and scope, so it needs no new grant and can't slow or block a save.

**Implementation skills**: `nestjs-best-practices` · `prisma-client-api` · `prisma-cli` (migration) · `vercel-react-best-practices` (all in `.claude/skills/`)

## Rationale

See [rationale.md](rationale.md).

## Feature design

### Data model

Migration `20261217000000_referral_details` (renamed from `referral_photos` because it now covers more; the lead sets the final timestamp against this round's other migrations).

```prisma
enum ReferralPhotoState {
  PENDING
  COPIED
  SKIPPED
  FAILED
}

// Spec 0052: one photo a VMMS referral listed, and VRMS's own copy of it
model ReferralPhoto {
  id              String             @id @db.Uuid // made before the blob write; part of the key
  referralId      String             @map("referral_id") @db.Uuid
  vmmsPhotoId     String             @map("vmms_photo_id") @db.Uuid
  checklistItemId String             @map("checklist_item_id") @db.Uuid
  checklistLabel  String             @map("checklist_label") @db.VarChar(200) // the finding's label, cut as route 1 cuts it
  fileName        String             @map("file_name") @db.VarChar(255)
  position        Int                // body order, 0 based
  state           ReferralPhotoState @default(PENDING)
  reason          String?            @db.VarChar(100) // why SKIPPED or FAILED, shown to the Admin
  attempts        Int                @default(0)
  firstAttemptAt  DateTime?          @map("first_attempt_at") @db.Timestamptz(6)
  nextAttemptAt   DateTime           @default(now()) @map("next_attempt_at") @db.Timestamptz(6)
  leaseUntil      DateTime?          @map("lease_until") @db.Timestamptz(6)
  lastStatusCode  Int?               @map("last_status_code")
  lastError       String?            @map("last_error") @db.VarChar(500)
  storageKey      String?            @unique @map("storage_key") @db.VarChar(300)
  thumbnailKey    String?            @map("thumbnail_key") @db.VarChar(300)
  mimeType        String?            @map("mime_type") @db.VarChar(100)
  sizeBytes       Int?               @map("size_bytes")
  width           Int?
  height          Int?
  sha256          String?            @db.Char(64)
  copiedAt        DateTime?          @map("copied_at") @db.Timestamptz(6)
  createdAt       DateTime           @default(now()) @map("created_at") @db.Timestamptz(6)

  referral   Referral    @relation(fields: [referralId], references: [id], onDelete: Restrict)
  attachment Attachment?

  @@unique([referralId, vmmsPhotoId])
  @@index([state, nextAttemptAt])
  @@map("referral_photos")
}
```

- `Referral` gains `photosSent Int @default(0) @map("photos_sent")` (the photos left after AC-1's filters, before the cut to 20, for "20 of 27") and `details Json?` (AC-6 and AC-7 as stored; nothing queries it, so one JSON column instead of eleven).
- `Referral.findings` keeps its JSON column; each stored finding gains the AC-5 keys (`StoredFinding` in `referral-intake.ts`). Older rows simply lack them.
- `Attachment` gains `referralPhotoId String? @unique @map("referral_photo_id") @db.Uuid` with its relation (`onDelete: Restrict`).
- `AUDIT_ACTIONS` (`audit-events.ts`, code only, no schema change) gains `REFERRAL_PHOTOS_ADDED` (FILES) and `DRIVER_ADDED` (EDITS, AC-45).
- The driver strand adds **no column and no table**: route 19's answer is never stored, and a driver row is the existing `Driver`. It needs no migration, so it can ship before or after `20261217000000_referral_details`.

### Route 1, proposed body

```ts
{
  // as today
  referralId: string; vmmsVehicleId: string; vehiclePlate: string;
  source?: 'INSPECTION' | 'FUEL_ANOMALY';
  maintenanceScheduleId?: string; workOrderNumber?: string; fuelTransactionId?: string;
  odometerReading: number;
  chiefMechanicRemarks: string | null;
  findings: {
    checklistItemId: string; label: string; note: string | null;  // as today
    mechanicNote?: string | null;      // executionItems[id].note, before For Repair blanks it
    expectedResult?: string | null;    // ChecklistItem.expectedResult
    measurement?: { label: string; unit: string; value: number; min: number | null; max: number | null } | null;
    partsUsed?: string | null;         // partDetails[id].partsUsed, before For Repair clears it
    quantity?: string | null;          // partDetails[id].quantity
  }[];
  // new, all optional
  photos?: { photoId: string; checklistItemId: string; fileName: string }[]; // at most 20 kept
  inspection?: {                       // INSPECTION only
    scheduleTitle: string; checklistType: string | null; checklistVersion: number | null;
    priority: 'HIGH' | 'MEDIUM' | 'LOW' | null;
    mechanicName: string | null; chiefMechanicName: string | null;
    outsourcedProvider: string | null; // null = in house
    garageId: string | null;           // MaintenanceSchedule.garageId
    inspectedAt: string | null;        // the For Repair decision, UTC
    mechanicRemarks: string | null;    // progress.maintenanceRemarks
  };
  fuel?: {                             // FUEL_ANOMALY only
    entryDate: string; liters: number; stationName: string;
    efficiencyKmPerL: number; rollingAverageKmPerL: number; thresholdPercent: number | null;
    filledBy: string | null;
  };
}
```

### Route 19: last finished trip (BMS serves)

`GET /bms/integrations/vrms/vehicles/:vmmsVehicleId/last-trip?before=<ISO 8601 UTC>` (`before` optional, default now), `@ServiceRoute('schedule.read', 'vrms')` beside route 9, `Cache-Control: no-store`:

```ts
{ trip: {
  bookingNumber: string;          // BN-…
  driverName: string;             // the driver's full name, from welinc-auth (Driver.userId)
  licenseNumber: string | null;   // Driver.licenseNumber, optional in BMS
  endedAt: string;                // ISO 8601 UTC: WorkOutcome.submittedAt
} | null }                        // null: no finished trip at or before `before`, or an unknown truck
```

What BMS reads (its `development`, checked 2026-12-16):
- **The truck's trips**: `DispatchAssignment` rows (dispatch service) with `vehicleId` = the VMMS truck id and `state` `CONFIRMED` (an assignment stays `CONFIRMED` after the trip).
- **Finished, and when**: the booking's `WorkOutcome.submittedAt` (completion service) is set, the driver's post service submission that marks the booking Completed (spec bms/0062); it is the same time BMS already sends VMMS as the trip's `completedAt` (flows D and E). The newest one at or before `before` wins.
- **The driver**: `PreTripStart.driverId` when the driver started that trip in BMS's app (who really drove), else the assignment's `driverId`; then `Driver.licenseNumber`, and the name from welinc-auth through `Driver.userId`.
- Not used: `VehicleDispatchProfile.driverId` (the truck's regular driver, a plan), client, address and rate.
- If the completion time is hard to reach from the dispatch service before Dec 22, the newest `PreTripStart` (`startedAt` as `endedAt`) is an acceptable stand in; BMS says which it used.

VRMS waits 3 s at most (AC-39).

### API surface

| Route | Change |
|---|---|
| `POST /vrms/integrations/vmms/repair-referrals` | optional `photos`, `inspection`, `fuel`, finding keys (AC-1 to AC-8) |
| `GET /vrms/referrals`, `GET /vrms/referrals/:id` | `photoCount`; `details`, finding keys, `photos`, `photosCut` (AC-14) |
| `POST /vrms/referrals/:id/photos/retry` | new, `integration.respond` (AC-12) |
| `GET /vrms/repairs/:id/referrals` | new, ticket visibility (AC-26) |
| `GET /vrms/repairs/:id/attachments` | `fromVmms`; `canRemove`, `canMove` for VMMS photos (AC-27, AC-28, AC-32) |
| `DELETE /vrms/repairs/:id/attachments/:attachmentId` | VMMS photos: `ticket.files.remove_vmms` and a reason (AC-28, AC-29) |
| move route of attachments | 409 `FILE_FROM_VMMS` for VMMS photos (AC-27) |
| VMMS `GET /vmms/integrations/vrms/repair-referrals/:referralId/photos/:photoId` | new route 18, VMMS builds it (AC-33) |
| `GET /vrms/new-ticket/last-driver` | new, `ticket.create` (AC-37 to AC-41) |
| `GET /vrms/vehicles/:id/summary` | `lastDriver` skips tickets without a driver (AC-38) |
| `POST /vrms/repairs` | optional `newDriver.fromBmsTrip`; `DRIVER_ADDED` audit row (AC-45) |
| BMS `GET /bms/integrations/vrms/vehicles/:vmmsVehicleId/last-trip` | new route 19 (C6), BMS builds it; scope `schedule.read`, already granted |

**Permission keys**: one new user key, `ticket.files.remove_vmms` (AC-34). One new service scope, `repair.referral-photo.read`. The driver strand needs none: route 19 reuses `vrms`'s existing `schedule.read` on `BMS`.

### Backend structure

- `integrations/referrals/repair-referral.dto.ts`: `ReferralPhotoDto` and the list; the new finding keys, `inspection` and `fuel` declared as optional plain objects (`@IsObject()`, no nested validation, AC-8).
- `integrations/referrals/referral-intake.ts` (pure): `storedFindingDetails`, `storedInspection`, `storedFuel`, the lenient readers of AC-5 to AC-7; the photo filters and the cut to 20.
- `integrations/referrals/referral-intake.service.ts`: `details`, `photosSent` and the photo rows in the intake transaction.
- `integrations/referrals/referral-photos.worker.ts` (new): claim, fetch, rebuild through the attachments pipeline (a new `AttachmentsService.storeReferralPhoto` beside `storeGeneratedFile`, so there is one rebuild path), next state through `retry-rule.ts`, then link when the referral has a ticket.
- `integrations/referrals/referrals.service.ts`: the AC-14 view (`outOfRange`, the garage lookup, photo links); shared by the ticket route.
- `attachments/referral-photo-link.ts`: `linkReferralPhotos(tx, referralId, ticketId)`; `attachments/referral-photo-store.ts`: the photo row SQL; `integrations/vmms/vmms-photo.client.ts`: the route 18 client.
- `attachments/attachments.service.ts`: the AC-27 to AC-29 rules in `canRemove`, `canMove`, `remove` and `move`; `checkCaps` count; `fromVmms` in `view()`.
- `attachments/attachment-purge.job.ts`: the `referrals/` prefix in the orphan sweep.
- `vrms/repairs.service.ts` (create with `referralId`) and `vrms/referral-decisions.service.ts` (`addToTicket`): call `linkReferralPhotos` in their transactions; `vrms/repairs.controller.ts`: `GET :id/referrals`.
- Driver strand: `integrations/bms/bms-schedule.client.ts` gains `lastTrip(vmmsVehicleId, before)` and a `parseLastTrip` beside `parseTrips` (same token, timeout and null on failure); `vrms/last-driver.ts` (new, pure): `matchBmsDriver` (AC-41) and `pickPrefill` (AC-40); `vrms/new-ticket.service.ts` and `new-ticket.controller.ts`: `GET last-driver`; `vrms/config/config.service.ts`: the AC-38 query (`driverId: { not: null }`), shared with the route; `vrms/ticket-inputs.ts` and `repairs.service.ts`: `DRIVER_ADDED` on create, `fromBmsTrip` in `NewDriverDto`; `audit-events.ts` and `audit-log/audit-words.ts`: the new action and its words.

### Web structure

- `features/repair/components/referrals/ReferralDialog.tsx`: the facts row, the finding details and thumbnails, the copying and not copied lines, Retry; its body split into a `ReferralInspection` part reused by the ticket's dialog.
- `features/repair/components/VmmsInspectionDialog.tsx` (new) and `TicketHeader.tsx`: the chip opens it.
- `features/repair/lib/referralPrefill.ts`: the reading in `findingDescription`, the garage pick; `new-ticket/` priority hint.
- `features/repair/components/PhotosCard.tsx`, `PhotoThumb.tsx`, `PhotoViewer.tsx`: the "VMMS" mark, order, caption, the remove with a reason for AC-28 holders.
- Driver strand: `lib/api/vrmsConfigApi.ts` (or the new ticket api): `lastDriver(vehicleId, referralId?)`; `features/repair/new-ticket/NewTicketPage.tsx`: the AC-42 prefill replaces today's `summary.lastDriver` prefill and its "never on a referral" rule; `Step1Truck.tsx`: the AC-43 marks and the "From BMS" line; `driverTouched` in the form state so a late answer never overwrites.
- Follows `design.md` and `docs/context/vrms/design.md`; no new page.

### Security

- VRMS stores no VMMS link or key, only VMMS's photo id. Bytes cross between the backends only, through the gateway with a service token; browsers get VRMS's own short lived signed links.
- Route 18 serves only photos the referral itself listed, so the scope can't read any other VMMS file.
- Every fetched byte is rebuilt; a type or size VRMS would refuse from a person is refused from VMMS too.
- No money and no driver cross on route 1. Names are the two VMMS staff on the work order, shown only to people who can see the referral or the ticket.
- Route 19 gives VRMS one driver's name and license per call, only for a truck VRMS names, only to callers with `ticket.create` in that truck's garage, and VRMS keeps nothing unless the person saves that driver on a ticket (then it is an ordinary, audited `Driver` row). No other BMS personal data crosses.
- A VMMS photo leaves the ticket only by an Admin's reasoned, audited removal.

### Critical test scenarios

- A body as today, with `[]` photos, and with 3 photos: 202, 0, 0 and 3 rows; a finding id not in the findings and a repeated `photoId`: those photos left out; a photo id that is not a uuid: 400; a fuel anomaly with photos and `inspection`: both ignored; 27 photos: 20 rows, `photosCut` 20 of 27, verifies **AC-1**, **AC-2**, **AC-4**.
- Lenient readers, pure: a 3,000 character mechanic note cut to 2,000; a measurement value `"abc"` or `NaN` becomes null and the measurement is dropped; `priority: 'URGENT'` and `garageId: 'x'` become null; an unknown key inside `inspection` ignored; an unknown top level field 400, verifies **AC-5** to **AC-8**.
- Same `referralId`, a changed `inspection.mechanicName`: 409 `REFERRAL_ID_REUSED`, verifies **AC-3**.
- Retry rule, pure: 200 copied; 503, 401, timeout pending with 30 s then 60 s; 404 skipped; 400 failed; pending at 24 h failed; a PDF or 30 MB answer skipped, verifies **AC-11**.
- Two workers claim the same row: one fetch, verifies **AC-11**.
- Referral detail: a reading of 2 with min 3 is `outOfRange`; a `garageId` mapped to a VRMS garage returns its name; an unmapped one returns null, verifies **AC-14**.
- Open a ticket from a referral with 2 copied and 1 pending: 2 Before attachments in the transaction, the third attached by the worker later, one audit row each time, verifies **AC-21**, **AC-22**, **AC-24**.
- Add to an open ticket where work started: kind `VEHICLE_PHOTO`, no "Added after work started", verifies **AC-21**, **AC-32**.
- A photo identical to one already on the ticket: not linked, no error, verifies **AC-23**.
- Before cap full with mechanics' photos: referral photos still link; a mechanic upload counts only their own, verifies **AC-25**.
- Ticket referrals route: a mechanic who can see the ticket gets the details; a mechanic in another garage gets 404, verifies **AC-26**, **AC-31**.
- Move by anyone: 409 `FILE_FROM_VMMS`. Remove by the uploader rule and by `remove_any` without the new key: 403 `FILE_FROM_VMMS`. Remove by the key holder without a reason or with 4 characters: 400 `REASON_REQUIRED`; with a reason on an open ticket: removed, `ATTACHMENT_REMOVED` with the note; on a locked Closed ticket: 409; on an unlocked one: removed. Purge before removal leaves the blobs; a removed photo is not linked again, verifies **AC-27** to **AC-30**.
- Retry route on a failed and a skipped photo: both pending with a fresh window; on a copied one: unchanged, verifies **AC-12**.
- Web, pure: `findingDescription` with a reading and with none, both within 500 characters; the garage pick prefers the referral's active, allowed garage, verifies **AC-18**.
- Driver, pure: trip Dec 14 against ticket Nov 2 gives `LAST_TRIP`; ticket Dec 14 against trip Nov 2 and equal times give `LAST_TICKET`; neither gives null; a trip after T dropped, verifies **AC-39**, **AC-40**.
- Driver match, pure: license `a01-23-456789 ` matches `A01-23-456789`; no license and one name match (`juan  dela cruz`) matches; two name matches, no match; a license of an inactive driver, no match; a license not in LTO format sent as null, verifies **AC-41**.
- Route: BMS 404, 503, a 4 s answer, a wrong body: `UNAVAILABLE` with `lastTicket` and `prefill: 'LAST_TICKET'` within 3.5 s; a truck without `vmmsVehicleId`: `NOT_LINKED`; with `referralId`, BMS is asked with `before` = the inspection time; a referral the caller can't read: 404, verifies **AC-37**, **AC-39**.
- Summary: the newest ticket has no driver, the one before has one: `lastDriver` is that one, verifies **AC-38**.
- Create with a new driver, with and without `fromBmsTrip`: one `DRIVER_ADDED` row with the right note; with an existing driver: none, verifies **AC-45**.
- Web, pure: the prefill fills an empty, untouched driver, picks the matched driver or opens Add new driver with BMS's name, and never replaces a choice made while loading; the marks for two people and for one, verifies **AC-42**, **AC-43**.

## Needs VMMS

Ready to send (VRMS ships its side first, because VRMS refuses unknown fields today; we say when it is live):

> **Referral details and photos (panel ask).** Two changes, please ship them together after we say VRMS is live:
> 1. **Route 1** gains optional fields. Build them from the work order as it was just before For Repair, because that step deletes the failed items' `partDetails` and blanks their execution notes:
>    - each finding: `mechanicNote` (execution note), `expectedResult`, `measurement { label, unit, value, min, max }` (template plus `measurementValue`), `partsUsed`, `quantity`. No costs.
>    - `photos: { photoId, checklistItemId, fileName }[]`: the failed items' attachments, JPEG and PNG only, at most 20. `photoId` is your attachment `id`. Keep those files and their storage names with the referral.
>    - `inspection: { scheduleTitle, checklistType, checklistVersion, priority, mechanicName, chiefMechanicName, outsourcedProvider, garageId, inspectedAt, mechanicRemarks }`.
>    - Fuel anomaly referrals: `fuel: { entryDate, liters, stationName, efficiencyKmPerL, rollingAverageKmPerL, thresholdPercent, filledBy }`, and no `photos` or `inspection`.
> 2. **New route 18:** `GET /vmms/integrations/vrms/repair-referrals/:referralId/photos/:photoId`, `@ServiceRoute('repair.referral-photo.read', 'vrms')`. Answer the file bytes with its `Content-Type` only for a photo that referral listed; 404 otherwise. `Cache-Control: no-store`.
>
> Types and lengths are in repair-integration.md, route 1. Referrals sent before your change keep working.

## Needs BMS

Ready to send (safe to ship any time: VRMS falls back to its own last driver until it answers):

> **Last finished trip of a truck (small read, beside route C1).** VRMS will prefill a new repair ticket's driver with whoever drove the truck last. Please add:
> `GET /bms/integrations/vrms/vehicles/:vmmsVehicleId/last-trip?before=<ISO UTC>`, `@ServiceRoute('schedule.read', 'vrms')`, the same guard as C1, so no new grant.
> Answer `{ trip: { bookingNumber, driverName, licenseNumber, endedAt } | null }`: the newest trip of that truck the driver finished (`WorkOutcome.submittedAt`, at or before `before`); the driver from `PreTripStart.driverId`, else the assignment's `driverId`; `licenseNumber` null when you have none. `Cache-Control: no-store`. No client, address or rate.
> Details in repair-integration.md, route 19. Merge it before the Dec 22 freeze (2 h before the defense) only if it is done and checked; after the defense is fine too.

## Build plan

Tracer bullet: one referral with one photo and one reading, from the intake to the ticket, first; then the edges.

1. welinc-auth: the scope in `clients.seed.ts` and `ticket.files.remove_vmms` in the VRMS catalog, satisfies **AC-34**. XS. Ships first.
2. Backend, migration and intake: model, enum, `Attachment.referralPhotoId`, `Referral.photosSent` and `details`, DTO, lenient readers, photo rows, satisfies **AC-1** to **AC-9**. S.
3. Backend, worker and link: route 18 client, `storeReferralPhoto`, retry states, lease, `linkReferralPhotos` in create, addToTicket and the worker, audit row, satisfies **AC-10**, **AC-11**, **AC-13**, **AC-21** to **AC-24**. M.
4. Backend, reads and rules: referral detail and list fields, `GET /repairs/:id/referrals`, retry route, remove and move rules, caps, sweep, `fromVmms`, satisfies **AC-12**, **AC-14**, **AC-17**, **AC-25** to **AC-31**. M. Backend unit tests from the scenarios. Steps 2 to 4: about two days.
5. Seed: **AC-36**. S.
6. Web: referral dialog (facts, finding details, photos, lines), new ticket and add dialog prefill and the priority hint, the VMMS inspection dialog from the chip, the Photos card mark, caption and reasoned remove, satisfies **AC-15**, **AC-16**, **AC-18** to **AC-20**, **AC-26**, **AC-32**. M (about a day). Can build on a fixture in parallel with step 3.
7. Docs: repair-integration.md, satisfies **AC-35**. XS. Then the Needs VMMS text goes out.

**Driver strand** (independent of steps 1 to 7: no migration, no auth change; about half a day VRMS side):

8. Backend: `lastTrip` on the BMS client, `last-driver.ts` (match and pick), `GET /vrms/new-ticket/last-driver`, the summary's `lastDriver` rule, `DRIVER_ADDED` and `fromBmsTrip` on create, with the driver unit tests, satisfies **AC-37** to **AC-41**, **AC-45**. S (about 3 hours).
9. Web: the prefill on every new ticket (referral included), the source marks and the "From BMS" line, satisfies **AC-20**, **AC-42** to **AC-44**. S (about 2 hours).
10. Docs: route 19 (C6) in both integration files as asked (done with this spec), then the Needs BMS text goes out, satisfies **AC-46**.

**Size**: about 4 days: 3.5 for details and photos, half a day for the driver.

**Before Dec 22**: all steps fit if they start Dec 17, and each is safe to merge alone: a referral without the new fields behaves as today, and the driver strand without route 19 prefills from VRMS's last ticket. Suggested merge order: 1, 8 and 9 (small, can go first), 2 (so VMMS can start sending), 3 to 5, 6, 7. With the seed (AC-36) the panel sees the whole flow even if VMMS has not shipped. The live flows need VMMS's two changes and BMS's route 19; a local test against their branches is the last step if they ship in time. No merge from 2 hours before the defense until it ends.

## Consequences

**Positive**:
- The Admin decides and the mechanic starts with the inspection's evidence: photos, readings against their limits, both mechanics' notes, who did it, and which checklist.
- The ticket's issue lines carry the reading, and anyone on the ticket can open the inspection.
- Every new ticket starts with the person who really drove the truck last, not the driver of a weeks old repair, and the form says where the name came from.
- No storage access across groups, no links that expire, nothing new in Azure; one rebuild path and one retry rule.

**Negative / tradeoffs**:
- Route 1 grows by three optional objects and five finding keys, and VMMS must read the work order from before its For Repair step.
- One more VMMS route, one more scope and one more permission key to keep in step.
- VRMS stores a second copy of each photo (at most 20 per referral, small after the JPEG rebuild).
- A photo VMMS removes in the minutes before VRMS copies it is lost (`SKIPPED`, "Removed in VMMS").
- An `Attachment` row may point at a blob under `referrals/` instead of `tickets/`; the sweep and purge rules cover it.
- The new ticket form makes one more BMS call per picked truck (up to 3 s, never blocking), and BMS's driver may be a person VRMS hasn't listed yet, so the form sometimes opens Add new driver and, when BMS has no license, asks the person to type one.
- A driver row added from BMS's name can differ in spelling from a VRMS row typed earlier; the license match catches most, and `DRIVER_EXISTS` catches the rest on save.

**Neutral**:
- Only failed items' details and photos travel; passed items stay in VMMS.
- Referral tickets now start with a prefilled driver, still optional.

## Follow-up

- Phone app: the "VMMS" mark and caption on referral photos, and the VMMS inspection view.
- Fuel anomaly photos (`FuelAnomalyAttachment`, the receipt) through route 18.
- Keeping VRMS's driver list in step with BMS's (a driver sync), if adding drivers on the form proves tedious.
- A per finding severity chosen by the VMMS Chief Mechanic at For Repair, if VMMS adds one.
- A retention rule for photos of rejected referrals, if storage ever matters.
