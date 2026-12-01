# 0040. Demo bookings with full booking details

**Date**: 2026-12-02
**Status**: Merged (backend #95, web #59). Branches: `BMS/demo-bookings-full-details` in `welinc-backend-bms` and `welinc-web-bms` (each into `development`); workspace branch `docs/bms-demo-bookings-full-details` (into `main`).
**Scope**: `welinc-backend-bms` seed scripts (booking and completion) one data-only migration in the booking service, and one payment option in the `welinc-web-bms` booking wizard. No route or schema change, and no change to `welinc-mobile-bms`.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

## Summary

The year of demo bookings from spec 0030 leaves several booking fields empty that a booking made on the web always has. The most visible ones are the requested payment method, the down payment and the booked add-ons. The mobile app then shows "Booked as: ." and a ₱0.00 down payment on every job order. Daily Sales also cannot pre-fill a payment method, and the add-on parts of the post-service and payment screens are never exercised.

The booking seeder now fills these fields the way the web booking wizard does, and the booking amount includes what they add. The completion seeder's payments follow the new amounts.

The wizard's payment step also replaces its "Credit Card" option with "BDO". Cards are paid through Xendit, so the options become GCash, BDO, Xendit and Cash on Delivery, the same four Daily Sales records. Bookings already saved with a card method are changed to Xendit.

## Requirements

**User stories**:

- As a team member testing the app, I see job orders with a booked payment method, a down payment where there is one, and the add-ons the client booked.
- As CS testing Daily Sales and Post-Service, I see bookings whose remaining balance and payment method are realistic.

**Acceptance criteria**:

- **AC-1**: Every demo booking has a requested payment method: `GCash` (35%), `COD` (25%), `BDO` (20%) or `Xendit` (20%). Xendit covers e-wallets, credit and debit cards, direct debit, retail outlets and PayLater, so card payments are booked as Xendit.
- **AC-2**: About 30% of demo bookings have booked add-ons (`protectiveMaterials`): one to five different items from the protective materials catalog (20x20x20 Box, Bubble Wrap, Cling Wrap, Half Bubble Wrap, Packaging Tape).
- **AC-3**: About 40% of demo bookings have a down payment of 30% to 50% of the booking amount, rounded down to the nearest ₱10.
- **AC-4**: The booking amount is the truck rate plus:
  - the add-ons at catalog prices;
  - the insurance (₱1,500) when taken;
  - the cash-on-delivery charge (₱300) for `COD`.

  This is the same sum the web wizard makes. `total_amount` holds the same value as text (for example "₱8,320.00").
- **AC-5**: The remaining booking fields are filled the same way:

  | Field | Share | Values |
  |---|---|---|
  | `has_insurance` | 20% | true |
  | `permit_required` | 15% | true |
  | `services_availed` | 35% | one or two of Fragile Items, Heavy Items, Appliance Handling |
  | `pickup_landmark` | 50% | e.g. "Near the barangay hall" |
  | `delivery_landmark` | 50% | same list |
  | `notes` | all | same text as `special_instructions`, as the wizard saves it |
  | `additional_services_availed` | all | `[]` (no packing services; see "Not in this change") |
- **AC-6**: The completion seeder records a paid booking's collection as the booking amount minus its down payment. A partial payment is half of that, and a refund a quarter of the collection. A verified collection therefore never goes over the remaining balance.
- **AC-7**: The completion seeder's collection methods are the four Daily Sales accepts (Cash, GCash, BDO, Xendit). A collection's method follows the booking's requested method: `COD` → Cash, `GCash` → GCash, `BDO` → BDO, `Xendit` → Xendit. `BPI` is no longer used.
- **AC-8**: The dataset key moves from `bms-demo-v2` to `bms-demo-v3`. The first run replaces the v2 rows in booking, dispatch and completion the same way v2 replaced v1, keeping any row someone changed after it was seeded.
- **AC-9**: Running `npm run seed` twice in a row changes nothing the second time.
- **AC-10**: The web booking wizard's payment options are GCash, BDO, Xendit and Cash on Delivery. The BDO option is saved as `BDO` and described as "Bank transfer". Credit Card is no longer offered.
- **AC-11**: A booking service migration changes `requested_payment_method` to `Xendit` on every booking whose value names a card (for example "Credit Card" or "Credit/debit card", matched without regard to case). Other values are not touched. Afterwards, every screen shows those bookings as Xendit.

## Decision

Fill the fields in the booking seeder's plan with the same shares for every run (seeded from the booking number, as the rest of the plan is), and reuse the web wizard's price rules for the amount. Details in [rationale.md](rationale.md).

## Feature design

### Booking seeder (`bms-booking-service/scripts/demo-common.mjs`, `seed-demo.mjs`)

- `planDemo` gets the protective materials catalog next to the truck rates it already reads. It adds `paymentMethod`, `materials`, `insurance`, `permit`, `specials`, the two landmarks, `downpayment` and the computed `amount` to each planned booking.
- The insert writes:
  - `requested_payment_method`, `protective_materials`, `has_insurance`, `permit_required`, `services_availed`;
  - `pickup_landmark`, `delivery_landmark`, `notes`;
  - `additional_services_availed = []`, `downpayment`, and `amount` with `total_amount`.
- `DATASET = 'bms-demo-v3'`.

### Completion seeder (`bms-completion-service/scripts/seed-demo.mjs`)

- Collection amount: `amount − downpayment`; partial is half of that; refund is a quarter of the collection.
- Method: as in AC-7.
- The post-service fields it writes (`post_service_status`, `finalized_by`, and the rest) are unchanged here. Spec 0039 updates them to its new shape.

### Dispatch seeder

No change other than taking part in the v2 → v3 replacement.

### Web booking wizard (`welinc-web-bms/src/components/booking/NewBookingWizard.tsx`)

The payment step's `Credit Card` option (`sub: 'Visa / Mastercard'`) becomes `{ id: 'BDO', label: 'BDO', sub: 'Bank transfer' }` with a bank icon. BDO adds no charge, as GCash and Xendit add none. The other options, the cash-on-delivery charge and the totals are unchanged.

### Card bookings become Xendit (`bms-booking-service/prisma/migrations/<timestamp>_card_payments_to_xendit`)

```sql
UPDATE bookings SET requested_payment_method = 'Xendit', updated_at = now()
WHERE requested_payment_method ~* 'card';
```

- Data only: no column changes.
- The booking `version` is not raised, since no booking-workflow state changes.
- The analytics projection picks the change up through `updated_at`.

## API and data impact

None to routes or schemas. The booking migration changes card methods to Xendit in every environment it runs in. Running the seed changes local and staging data:
- demo bookings get new ids and booking numbers, from the new dataset key;
- the old v2 demo rows are removed;
- notifications and analytics follow on their next projection run.

## Security and failure behavior

- If the protective materials catalog is empty, the seed stops with a message instead of planning bookings without add-on prices.
- The existing seed guard is kept: no seeding outside local and staging.
- Emails stay on `example.com`.

## Not in this change

- **Additional services** (packing services, ocular inspection) on demo bookings, and their cash charges.
- **The post-service status and driver fields** in the completion seeder (spec 0039).

## Affected repositories

| Repository | File | Change |
|---|---|---|
| backend | `scripts/demo-common.mjs` and its identical copies in booking, dispatch and completion `scripts/` | plan the new fields and the amount; `balanceDue`, `COLLECTION_METHOD`; dataset v3 |
| backend | `bms-booking-service/scripts/seed-demo.mjs` | read the catalog; write the new fields |
| backend | `bms-completion-service/scripts/seed-demo.mjs` | collection amount and method |
| backend | `test/demo-contract.test.mjs` | shares, amounts, catalog check, balance and method |
| backend | `bms-booking-service/prisma/migrations/<timestamp>_card_payments_to_xendit/` | card methods to Xendit |
| web | `src/components/booking/NewBookingWizard.tsx` | Credit Card option replaced by BDO; the four address effects in step 2 (exact addresses, ZIP codes) read the draft when they run, which clears the file's four `react-hooks/exhaustive-deps` warnings with the same behaviour (this fix came after web #59 and ships with the spec 0039 web branch) |

## Deploy notes

Run `npm run seed` in booking, then dispatch, then completion, as the reseed and the staging jobs already do. Deploy the booking service with its migration (`prisma migrate deploy`, as every booking deploy does), before or with the web, so no new card bookings arrive after it ran. No settings change.
