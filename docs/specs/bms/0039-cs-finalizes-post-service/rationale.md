# 0039. Rationale: Customer Service verifies and finalizes post-service records

Decision record for [index.md](index.md). The index is the build contract.

## Context

After spec 0022, drivers submit post-service records from the mobile app, but the web flow still followed the older office-only design:

- Only the Admin page could set `Finalized`.
- Any CS save set `finalizedBy` and `finalizedAt` without finalizing. Daily Sales used that field to decide which CS user owned a booking's draft.
- `Finalized` and `Issue Reported` shared one status field. A record with an issue could therefore never be recorded as finalized.
- A driver's submission set the status to `Completed`. Its booking went to Daily Sales before anyone in the office had reviewed it.
- The app priced add-ons from its own built-in list. The backend stored only their names, so Daily Sales collected the booking amount without the add-ons.

The BMS group set the target workflow on 2026-12-01: the driver submits, CS reviews and finalizes, and Admin only monitors.

## Decision 1: where the finalized state lives

### Option 1: a `Finalized` status value, as before

**Pros:** no new column.
**Cons:** a record with an issue must keep showing `Issue Reported`, so it can't also carry `Finalized`.

### Option 2: treat `finalizedAt` being set as finalized

**Pros:** no new column.
**Cons:** existing rows have `finalizedAt` from ordinary CS saves, so the migration would have to clear it anyway. A plain flag is clearer to query and to read in the code.

### Option 3: a `finalized` flag next to the status (chosen)

**Pros:**
- The status says what happened on the trip, and the flag says whether CS has closed the record.
- `finalizedBy` and `finalizedAt` keep their names, now with their literal meaning.

**Cons:** one more column, and a data migration for existing rows.

## Decision 2: drop the `Finalized` status

Once finalizing is a flag, a record without an issue would show either `Finalized` or `Completed` for the same state. `Completed` is the clearer word for staff, so the finalized no-issue record shows `Completed` and `Finalized` is removed from the statuses, tabs and cards. Before finalizing, a record shows `Pending Review`, so `Completed` always means "closed by CS".

## Decision 3: a separate finalize route

### Option 1: a status value in the existing save

**Pros:** one route.
**Cons:**
- Admin and CS share that route, so the role rule would depend on the body.
- An edit could finalize by accident.

### Option 2: `POST /:id/finalize`, CS only (chosen)

**Pros:**
- The role is checked on the route itself.
- Finalizing records exactly who did it and when, and checks the version so CS finalizes what it actually saw.

**Cons:** one more route.

## Decision 4: Admin is view only

The workflow gives verification to CS, and Admin monitors. The backend removes `ADMIN` from the edit and finalize routes, rather than only hiding the buttons. The Admin-only work confirmation retry route is outside this workflow and is left as it is (see "Not in this change" in the index).

## Decision 5: nobody changes a finalized record

Finalized records feed Daily Sales and collections. Allowing later edits would let amounts change after money was recorded against them. No un-finalize action is provided.

## Decision 6: add-on prices from the existing catalog

### Option 1: trust the prices the app sends

**Pros:** no server lookup.
**Cons:** the amount to collect would depend on a phone's built-in list, and a changed or old app could send any price.

### Option 2: a new price list in completion

**Pros:** completion owns its own data.
**Cons:** it duplicates the booking service's `protective_materials_catalog`, which Admin already maintains and which has the same five items and prices.

### Option 3: read the booking catalog and save the prices on the record (chosen)

**Pros:**
- One price list, maintained in one place.
- Saved prices keep past records stable when the catalog changes later.

**Cons:**
- Saving depends on the booking service being reachable (it already does: every save resolves the booking).
- Names must match. They are compared ignoring case, spaces and "×" versus "x", to accept the current app's "20×20×20 Box".

## Decision 7: Daily Sales after finalize, one row per booking

A booking whose record CS has not checked could carry wrong add-ons or amounts, so Daily Sales waits for finalizing. Add-ons paid by a different method than the booking still go in the same single row. The driver's add-ons payment is shown on the Post-Service record for CS to see, and CS sets the row's method.

## Decision 8: existing records

- Records already set to `Finalized` are kept finalized.
- Other `Completed` records were never reviewed under these rules, so they go back to `Pending Review`, and their `finalizedBy`/`finalizedAt` are cleared.
- Their add-ons are priced by a one-time backfill script, not by the migration: pricing needs booking's catalog, which completion reads over its internal API, not from the booking database. Leaving them at 0 until the next save was rejected, because a record CS finalizes without saving would then be collected without its add-ons.

## Decision 9: decisions made while building

- **Finalize saves first.** The CS dialog's Finalize saves the form as shown, then finalizes with the version that save returned. Corrections CS made in the dialog are therefore part of what is finalized, and a driver resubmitting in between makes the finalize fail with "changed" instead of finalizing a copy CS never saw.
- **The booking must have confirmed the work.** A record whose work confirmation is still pending in booking cannot be finalized. Finalizing would otherwise send it to Daily Sales while the booking is not yet Completed.
- **`serviceCompleted` on the driver's answer.** Before, the app read "service done" from the status, which was `Completed` for every submission. Open records now show `Pending Review` whether or not the service was done, so the server sends the fact itself.
- **Phone add-on keys stay.** Records saved on phones store the built-in keys (`BOX_20`, …). Catalog items the app already knew keep those keys, and only a new catalog item uses its name. Nothing stored on a phone has to be rewritten.
- **Admin's view reuses the CS record view.** Admin sees the same record, including what the driver submitted, without a second copy of the layout.
- **Seed data.** The migration turns every record seeded before into a finalized one, so a database seeded earlier has nothing waiting for CS. The completion seed now leaves the last two days' unpaid jobs open, so a fresh seed has records to verify.

## Decision 10: add-on quantities

The existing mobile request and local storage use add-on names/keys, and completion limits submissions to 50 add-on entries. Keep that contract: the mobile app stores one repeated key per unit and sends one repeated catalog name per unit. The CS picker also loads and edits quantities, then sends one repeated catalog name per unit. Completion aggregates the names into `{ name, price, quantity }`, preserving a single priced catalog item per add-on. This avoids a phone database migration and keeps old records (which have no quantity) at one unit. Completion retries keep saved quantities because they resend the unique material names without an editable quantity.

The mobile total, backend add-on total, and CS amount preview calculate in integer cents. CS sees the saved quantity and line total, can change the quantity, and sees the updated total before saving.
