# Verify: moving demo window · spec 0045

Steps from [index.md](index.md). Ticked only where it was actually checked.

## Automated

- [x] `welinc-backend-bms`: `npm run audit:ci`, `typecheck`, `lint:ci`, `build` and `npm test` pass, with the new tests
- [x] Spec 0040's tests pass unchanged; its helper code is byte for byte the same, the dispatch seeder is untouched, and none of 0040's lines in the completion seeder changed

## On throwaway copies of the local databases, with copies of the three services

- [x] Planned for 2026-12-02; a second run that day added nothing
- [x] Moved to 12-03 (21 of 755 replaced) and 12-10 (60 of 751). Each time:
  - the window is 365 days back to 14 ahead, and every planned booking is saved with its planned status;
  - no past booking is still Assigned or For Plotting;
  - no booking number is used twice, and no truck or person twice in a day;
  - job orders up to today are Distributed and later ones Pending;
  - only the last two days wait for CS;
  - no trip or work record lacks its booking.
- [x] Spec 0040 on the saved rows, each time: the amount is the rate plus add-ons, insurance and COD charge; the method is one of the four; the shares hold; each collection is the balance or half of it, in the booked method
- [x] Seven worked-on bookings: edited today, edited a year ago, job order distributed, driver's submission, change request, payment recorded, payment rejected. All their rows in the three services were unchanged after moving to 12-12 and 12-30, and the kept ones got no twin. A deleted booking didn't come back
- [x] Moved a month and a year further without errors; a run again the same day added nothing
- [x] Job order distributed and payment rejected through the app's own API: both bookings are then named by `demo-edited`
- [x] Daily submissions: every past day whose collections are all verified has one, after the first seed and after moving to 12-03 and 12-10; none has a pending collection
- [x] Full fleet size (24 bookable trucks, about 6,000 bookings, 62 kept edits; planner only): no duplicate numbers, ids or shared emails
- [x] With dispatch unreachable, the seed stopped and changed no booking

## Local database (backed up first)

- [x] Reseeded from the 30 Nov `v2` demo: 754 planned, 730 old ones replaced. The 11 protected bookings (8 real, 3 edited) with their requests, trips, job orders, work records, payments and refunds, and the crew, are unchanged. The second run added nothing. The first version left 252 past days without their submission; the final code wrote them
- [x] Analytics projected 765 bookings. 17 endpoints answered 200, and six Admin pages load: Dashboard, Booking, Scheduling, Job Order, Post-Service and Sales Report

## Fields

- [x] On copies, then on the local database after reseeding: `address` equals the delivery address on all 755 demo bookings; `submitted_by` is the trip's driver on all 686 work records; `last_edited_by` is filled
- [x] A stored plan without `PLAN_FORMAT` rewrote every untouched booking once (755), the next run added nothing, and spec 0040's amounts, methods, shares and collections held
- [x] A forced rewrite with seven worked-on bookings and one deleted left all of them as they were
- [x] The 11 protected local bookings, their rows in all three services and the crew are unchanged after the rewrite

## Customers and addresses (C5)

- [x] Names, full addresses, the seven listed cities, email and phone formats checked on all 733 demo bookings of the old seed; on the new one, no two customers share an email

## Staging

- [ ] Reseed on two different days: the second moves the bookings to that day, and edited ones are kept
