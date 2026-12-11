# 0039. Customer Service verifies and finalizes post-service records

**Date**: 2026-12-02
**Status**: Built locally, not yet in pull requests. Branches: `BMS/cs-finalizes-post-service` in `welinc-backend-bms` and `welinc-web-bms` (each into `development`), `feature/cs-finalizes-post-service` in `welinc-mobile-bms` (into `development`); workspace branch `docs/bms-cs-finalizes-post-service` (into `main`).
**Scope**: `welinc-backend-bms` (completion, booking), `welinc-web-bms` (Admin and CS Post-Service pages, Daily Sales) and `welinc-mobile-bms` (post-service form). No change to shared auth, portal or the suite gateway (Nginx).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

## Summary

The driver submits the post-service record from the mobile app. Customer Service (CS) reviews it on the existing Post-Service page, may correct it, and finalizes it. Admin only views it. A finalized record can no longer be changed by anyone.

Finalizing is kept apart from the displayed status. A record without an issue shows **Completed** once finalized. A record where the driver reported an issue keeps showing **Issue Reported**, and is marked finalized separately. The **Finalized** status and filter are removed.

Everything the driver submits from the app is shown to CS as reference, and the add-ons the driver records raise the amount to collect. A booking reaches Daily Sales only after CS finalizes its record.

This replaces the earlier rules from spec 0022, where any CS save made that user the record's finalizer, and where only the Admin page could set `Finalized`.

## Requirements

**User stories**:

- As a driver, I submit the post-service record after the service, and tick Issue Reported if something happened during the trip (for example a damaged item).
- As CS, I see every submitted record that is waiting for me, including the driver's payment and add-on details, correct it if needed, and finalize it.
- As Admin, I monitor post-service records without changing them.
- As CS on Daily Sales, I collect the full amount the client owes, including add-ons.

**Acceptance criteria**:

- **AC-1**: A driver's submission without an issue sets the status to `Pending Review`. With Issue Reported ticked, the status is `Issue Reported`. Neither finalizes the record. The driver may resubmit until the record is finalized (spec 0022 behaviour kept).
- **AC-2**: `Issue Reported` is not a revision status. Nothing sends the record back to the driver.
- **AC-3**: Only a `CUSTOMER_SUPPORT` user can edit a record on the web (`PUT /bms/post-service/:id`). Editing never finalizes it: the status stays `Pending Review` or `Issue Reported`, following the issue checkbox.
- **AC-4**: Only a `CUSTOMER_SUPPORT` user can finalize (`POST /bms/post-service/:id/finalize`). Finalizing checks the required fields (service completed, arrival time, issue details when an issue is reported). It then sets `finalized = true`, `finalizedBy` (the CS user) and `finalizedAt` (server time). It also sets the status to `Completed`, or keeps `Issue Reported` when an issue is reported.
- **AC-5**: Admin and Operations get 403 on edit and finalize. The Admin page has no Edit or Finalize action; it can view and export.
- **AC-6**: Once finalized, every change is refused with 409 `POST_SERVICE_FINALIZED`: a CS edit, a second finalize, and a driver submission. The mobile form opens read-only.
- **AC-7**: A finalize based on an outdated view (the record changed since CS opened it) is refused with 409 `POST_SERVICE_CHANGED`, and the page reloads the record.
- **AC-8**: The Post-Service pages' tabs are All, Pending Review, Completed and Issue Reported. The KPI cards are Total, Pending Review, Completed and Issue Reported. `Finalized` appears nowhere.
- **AC-9**: The CS record view shows what the driver submitted, as reference:
  - when it was submitted;
  - the payment method and add-ons payment the driver reported;
  - the add-ons with their unit quantities, unit prices and line totals;
  - the total service amount including add-ons, the down payment and the remaining balance;
  - completion notes and issue details.
- **AC-10**: Add-on unit prices come from the booking service's protective materials catalog. The prices and quantities are saved on the record when it is submitted or edited, so a later catalog change does not change past records. An add-on name the catalog doesn't have is refused with 400.
- **AC-11**: The add-on total is the sum of each saved unit price multiplied by its quantity, calculated in integer cents. The amount due for a booking is the booking amount plus the record's add-on total. It is used for:
  - the Post-Service payment status and remaining balance;
  - the Daily Sales draft amount;
  - the balance check when a collection is recorded.
- **AC-12**: A Daily Sales draft appears only for a finalized record, and belongs to the CS user who finalized it. Each booking has one row for its full remaining balance. The method is pre-filled from the driver's reported payment method, and CS can change it.
- **AC-13**: The mobile app reads the add-on list and prices from the backend instead of its built-in list, and keeps the last list it read for offline use.
- **AC-14**: When the booking has no requested payment method, the app hides the "Booked as" hint instead of showing "Booked as: .".
- **AC-15**: Existing records are migrated:
  - `Finalized` becomes finalized, with status `Completed`, or `Issue Reported` when an issue was reported;
  - other `Completed` records become `Pending Review`, not finalized;
  - `finalizedBy` and `finalizedAt` are cleared on records that are not finalized.
- **AC-16**: The completion demo seed writes the new shape:
  - past jobs finalized by a CS user (Completed, or Issue Reported for about 3%);
  - the last two days' unpaid jobs still open for CS (Pending Review, or Issue Reported for about 15%);
  - about 10% of jobs with one or two trip add-ons at catalog prices, and the driver's reported payment method;
  - collections only for finalized jobs, for the balance after the down payment plus the add-ons.

## Decision

Keep the displayed status and the finalized state in separate fields, give finalizing its own CS-only route, and price add-ons on the server from the existing catalog. Details and the options weighed are in [rationale.md](rationale.md).

## Feature design

### Statuses

| Situation | Status shown | `finalized` |
|---|---|---|
| Driver submitted, no issue | Pending Review | false |
| Driver submitted with an issue | Issue Reported | false |
| CS finalized, no issue | Completed | true |
| CS finalized, with an issue | Issue Reported | true |

The status is computed by the server from the issue checkbox and `finalized`. Callers no longer send `postServiceStatus`. If one is sent, it is ignored.

The booking's own status is unchanged by this spec. The driver's submission still confirms the work and marks the booking (and the job order) as done, as in spec 0022.

### Who can do what

| Action | Driver | CS | Admin | Operations |
|---|---|---|---|---|
| Submit / resubmit from the app (until finalized) | yes | | | |
| View list and record | | yes | yes | yes |
| Edit on the web (until finalized) | | yes | | |
| Finalize | | yes | | |

### Finalize

`POST /bms/post-service/:id/finalize`, body `{ version }`, where `version` is the record's `updatedAt` as last read.

1. 409 if there is no submitted record (none, or only a draft).
2. 409 `POST_SERVICE_FINALIZED` if already finalized.
3. 409 `POST_SERVICE_CHANGED` with `current` if `version` differs from the stored `updatedAt`.
4. 409 if the booking has not confirmed the work yet (the record's work confirmation is still pending).
5. 400 if the required fields are missing (arrival time; issue details when an issue is reported).
6. Sets `finalized`, `finalizedBy`, `finalizedAt`, and the status as in the table, in one conditional update on `updatedAt`, so a driver submission racing it cannot be lost.

The web page asks for confirmation first: "Finalize this record? It can no longer be changed by anyone." Finalize saves the form as shown, then finalizes with the `version` that save returned, so CS finalizes exactly what it verified.

### Add-on prices

- The booking service adds an internal `GET /internal/booking/protective-materials` for completion. `GET /bms/config/protective-materials` also allows the `DRIVER` role, so the app can read the list.
- When the driver submits, or CS saves, completion reads the catalog. It stores `addOnItems` (`[{ name, price, quantity }]`) and `addOnTotal` on the work record. If an add-on is unchanged from the stored list, it keeps the stored unit price, so re-saving does not re-price earlier add-ons.
- Each selected mobile add-on has a quantity stepper. Quantity starts at one, decrementing from one removes the add-on, and the 50-unit request limit applies across all add-ons. The phone stores repeated keys (one per unit) and sends repeated catalog names; completion stores one `addOnItems` entry with `quantity`, and computes its line total and `addOnTotal` using integer cents. Older entries without a quantity mean one.
- Names are matched to the catalog ignoring case, spaces and "×" versus "x", so the current app's "20×20×20 Box" matches the catalog's "20x20x20 Box".
- Amount due = `booking.amount + addOnTotal`. The remaining balance = amount due − down payment − verified collections.

### Daily Sales

- The draft rule changes from "post-service complete" to "post-service finalized".
- The draft amount and the eligibility check use the amount due (booking amount plus add-ons).
- The draft belongs to `finalizedBy`, which now is always the CS user who finalized.
- Recording a collection is refused until the record is finalized, and checks against the same amount due.

### Web pages

- **CS Post-Service:** an open record's action is **Review and finalize**. Its dialog has **Save** and **Finalize**, plus a "Submitted from the mobile app" panel with the fields in AC-9. The add-on picker loads saved quantities, allows CS to adjust them, and shows each line total and the selected add-ons total. Finalized records have only View. If the record was changed or finalized meanwhile (409), the page says so and reloads the list.
- **Admin Post-Service:** the unused edit dialog and its Finalize Booking button are removed. View (the same record view as CS, with the driver's report) and export stay.
- **Both pages:** the tabs and KPI cards follow AC-8. `GET /bms/post-service/page` takes `tab=All|Pending Review|Completed|Issue Reported` and returns the counts `total`, `pendingReview`, `completed`, `issues`. The `rules=admin|cs` split from spec 0038 remains only for the search (Admin as typed, CS trimmed), since both pages now read the status the same way.
- **Dashboards:** the server's counts (spec 0033) read open records as `finalized = false`. "To verify" is every open record without an issue: the driver's submission already marks the booking Completed, so the booking status no longer tells them apart.

### Mobile app

- The form locks when `finalized` is true, instead of when `postServiceStatus === 'Finalized'`. Its notice reads "This record is finalized and can no longer be changed."
- The add-on list comes from `GET /bms/config/protective-materials` on every driver sync, saved in a new `add_ons` table and loaded at start-up for offline use. Until the first read, the built-in list is used; its "20×20×20 Box" is now "20x20x20 Box", as in the catalog. Items the app already knew keep their keys, so records saved on a phone before keep their ticks. Add-ons are sent by catalog name, repeated once per unit.
- The form has quantity controls and a quantity-aware total; the existing 50-unit request limit applies across all selected add-ons. Repeated local keys and repeated names sent to completion represent quantities without changing the saved phone-record schema.
- Whether the service was done comes from the record's new `serviceCompleted` field, since an open record shows Pending Review either way.
- The job order card says "Finalized" for a finalized record.
- Failures the app already handles (offline, server down, a retry later) are logged as info with a short reason (`offline`, `HTTP 403`), not as on-screen warnings. `console.warn` stays for problems someone has to act on.
- The "Booked as" hint is hidden when blank.

## API and data impact

**Completion database** (one migration on `work_outcomes`):

| Column | Type | Notes |
|---|---|---|
| `finalized` | boolean, not null, default false | the finalized state |
| `add_on_items` | jsonb, not null, default `[]` | `[{ name, price, quantity }]`; `price` is the unit price saved at submission time and old entries without `quantity` mean one |
| `add_on_total` | numeric(12,2), not null, default 0 | sum of unit price × quantity |

The data migration follows AC-15. Records saved before add-ons were priced only have their names. A one-time backfill, `npm run backfill:add-on-prices` in completion, prices them from the catalog. It touches only records without prices, leaves names the catalog doesn't have unpriced (they show as "Not priced"), and leaves `updated_at` alone, so a driver's saved version on the phone stays valid.

**Routes**:

| Route | Change |
|---|---|
| `PUT /bms/post-service/:id` | `CUSTOMER_SUPPORT` only; repeated add-on names encode quantity (up to 50 total units); never finalizes; 409 when finalized |
| `POST /bms/post-service/:id/finalize` | new, `CUSTOMER_SUPPORT` only |
| `PUT /bms/post-service/mine/:bookingUuid` | status `Pending Review` / `Issue Reported`; refused when `finalized` |
| `GET /bms/post-service/mine` | `finalized` read from the flag |
| `GET /bms/post-service`, `/page`, `/:id` | rows add `finalized`, `submittedAt`, `reportedPaymentMethod`, `reportedAddOnPayment`, `addOnItems`, `addOnTotal`, `amountDue` (booking amount plus add-ons), `requestedPaymentMethod`, `version`; amounts use the amount due. The driver's answers also add `serviceCompleted` |
| `GET /bms/config/protective-materials` | adds `DRIVER` |
| `GET /internal/booking/protective-materials` | new, internal |

**Phone database**: `DATABASE_VERSION` 5 to 6, with a new `add_ons` table (key, label, price, sortOrder) for the saved list. Selected quantities reuse repeated keys in the existing post-service JSON field; no schema migration is needed for quantities. The catalog cache is not cleared when another person signs in.

**Audit log**: the finalize route is logged as "Finalized post-service"; a web save as "Updated post-service details" or "Reported issue on post-service".

## Security and failure behavior

- Roles are checked by the backend; the pages only hide what the backend already refuses.
- Every save (driver or CS) and the finalize are conditional updates on `updatedAt` and `finalized = false`, so none can overwrite another or change a finalized record.
- If the catalog cannot be read while saving, the save fails with 503 and nothing is stored, rather than saving add-ons without prices.
- The driver can't send `finalized`, `finalizedBy` or a status; the server sets them.

## Not in this change

- **The analytics projection** still computes payment status from the booking amount, so a booking with add-ons collected shows as fully paid there only up to the booking amount. Its own change follows.
- **A notice to the driver** when CS finalizes the record.
- **The work confirmation retry** (`GET /bms/post-service/pending`, `POST /bms/post-service/:id/retry`, Admin only, used by no page). It re-sends the "mark the booking Completed" request when the booking service missed it. It changes no record fields and no finalized state, so this spec leaves it as it is.

## Affected repositories

| Repository | Area | Change |
|---|---|---|
| backend | completion `prisma/schema.prisma`, `migrations/20261202120000_cs_finalizes_post_service` | columns, data migration, index |
| backend | completion `src/work/post-service-rules.ts` (new) | status, add-on pricing, amount due |
| backend | completion `src/work/work.service.ts`, `work.controller.ts` | statuses, finalize route, roles, rows, page tabs and counts, dashboard counts |
| backend | completion `src/collections/collections.service.ts` | drafts and collections after finalize, amount due |
| backend | completion `src/booking-client.service.ts`, `src/audit-rules.ts` | read the catalog; audit labels |
| backend | completion `scripts/seed-demo.mjs` | AC-16 |
| backend | completion `scripts/backfill-add-on-prices.mjs` (new), `package.json` | price add-ons saved before this change |
| backend | booking `src/catalog/catalog.controller.ts`, `src/booking/booking.service.ts`, `internal-booking.controller.ts` | `DRIVER` read, internal catalog route |
| backend | tests: completion `team-submission.spec.ts`, `post-service-page.spec.ts`, `completion-dashboard.spec.ts`, `refunds.spec.ts`, new `post-service-roles.spec.ts`; booking new `protective-materials.spec.ts` | |
| web | `src/pages/customerservice/CsPostService.tsx` | Review and finalize, Save / Finalize, quantity-aware driver panel and amount preview, tabs |
| web | `src/pages/admin/PostService.tsx` | view only, tabs, shared record view |
| web | `src/lib/post-service-page.ts` | tabs and counts |
| mobile | `services/AddOnCatalog.ts` (new), `services/SyncService.ts`, `database/`, `seeders/addOns.ts`, `App.tsx` | catalog add-ons, `serviceCompleted`, DB version 6 |
| mobile | `screens/PostServiceFormScreen.tsx`, `screens/PostServiceScreen.tsx` | lock notice, "Finalized" card label, "Booked as" hint |
| mobile | `utils/log.ts` (new), stores, screens and services that logged handled failures | info logs instead of warnings |

## Deploy notes

Deploy `welinc-backend-bms` (booking first, then completion with its migration) before the web and the app. Then run `npm run backfill:add-on-prices` once in completion. Until the new app is installed, an old app still works: it locks on `finalized`, which the server keeps sending, and add-ons sent under the old "20×20×20 Box" name are matched to the catalog's "20x20x20 Box". Two things look off on an old app until it is updated, both only after the office changes a record: the "Service successfully completed" box shows unticked, and a "20x20x20 Box" add-on shows unticked (the old app still calls it "20×20×20 Box").

The migration converts the records already seeded (all finalized). A seed run only adds new demo jobs in the new shape. Locally, the open demo jobs of the last two days were re-seeded once to get records waiting for CS.
