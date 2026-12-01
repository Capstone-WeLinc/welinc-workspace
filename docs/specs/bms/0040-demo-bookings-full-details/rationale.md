# 0040. Rationale: Demo bookings with full booking details

Decision record for [index.md](index.md). The index is the build contract.

## Context

Spec 0030 gave BMS a year of demo bookings with realistic customers, addresses, trucks and crews. Its bookings still left out several fields a web booking always has: the requested payment method, the down payment, the booked add-ons, insurance, permit, special handling, landmarks and notes.

Testing the mobile post-service form on 2026-12-01 showed the effect: "Booked as: ." and a ₱0.00 down payment on every job order. Spec 0039 adds work that depends on these fields: add-on totals, payment method pre-fill and remaining balances. It needs realistic data to test against.

## Decision 1: how many bookings get each detail

All bookings having a detail, or none, would leave one side of each screen untested. The shares are set so both cases appear often:
- about 40% of bookings with a down payment, of 30% to 50%;
- about 30% with add-ons, of one to five items, since the catalog has five;
- the payment method split across the wizard's options.

The values are plain constants at the top of the plan, so they can be tuned in one place.

## Decision 2: the amount follows the wizard's rules

### Option 1: keep the truck rate as the amount and only list the extras

**Pros:** amounts in existing reports stay the same.
**Cons:** a booking with ₱1,000 of bubble wrap would cost the same as one without, and the remaining balance would be wrong.

### Option 2: the amount is the wizard's grand total (chosen)

**Pros:** a demo booking reads like one made on the web.
**Cons:** demo totals rise, and dashboards and analytics show higher sales than before.

## Decision 3: collections follow the down payment

The completion seeder recorded the full booking amount as collected. With a down payment, that is more than the client still owes. Recording a real collection of that size would be refused, so seeded data must not hold one either.

## Decision 4: methods Daily Sales accepts

The completion seeder used `BPI`, which Daily Sales does not offer. Collections now use Cash, GCash, BDO and Xendit, following the booking's requested method. Bookings are requested as GCash, Cash on Delivery, BDO or Xendit. Xendit is the gateway for e-wallets, cards, direct debit, retail outlets and PayLater, so cards are not a method of their own.

The web wizard listed "Credit Card" next to Xendit and had no BDO, so a booking made there could not be requested as a bank transfer, and a card booking had no Daily Sales method to match. Replacing the Credit Card option with BDO makes the wizard offer the same four methods Daily Sales records.

### Bookings already saved with a card method

**Option 1: keep the saved value and map it to Xendit in Daily Sales.** It keeps the original text. But every other screen (booking details, the phone's "Booked as") would keep showing a method that is no longer offered, and each new reader of the field would need the same mapping. **Rejected.**

**Option 2: change the saved value to Xendit with a data migration (chosen).** Every screen agrees, and no mapping rule is needed anywhere. The original "Credit Card" text is lost, which is harmless because it meant Xendit.

## Decision 5: a new dataset key

Existing demo rows are fingerprinted when seeded, and a rerun keeps rows it already owns, so changing the plan under the same key would leave the old rows in place. A new key (`bms-demo-v3`) replaces them cleanly, the way v2 replaced v1. Rows someone edited since seeding are still kept.
