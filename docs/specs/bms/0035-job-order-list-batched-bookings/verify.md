# Verify: job order list with one batched booking lookup · spec 0035

Steps from [index.md](index.md). Ticked only where it was actually checked.

## API / automated

- [x] `welinc-backend-bms`: `npm run audit:ci`, `typecheck`, `lint:ci`, `build` and `npm test` pass, including `job-order-list.spec.ts` (3 tests)
- [x] Locally, signed in as Admin, the new `GET /job-order` answer is identical to the old one: the same 691 job orders in the same order, byte for byte (435 KB). It took 0.95 s instead of 3.8 s. Three single job orders (`GET /job-order/:id`) are identical too

## Web / manual

Checked in a real Chromium on the local stack.

- [x] The Admin Reports page, which loads `/job-order` together with four other full lists, loaded 3 times in a row with no failed call. Before, `/job-order` (and sometimes `/post-service`) answered 503. The booking service logged no "timeout exceeded when trying to connect" during the runs; before, it logged hundreds each time
- [x] Admin → Job Order: `/job-order` answers 200, the job orders are listed, no error message, no failed call
- [x] Operations → Job Order: the same
- [ ] On staging after the reseed: the Job Order pages and the Reports page load without 503
