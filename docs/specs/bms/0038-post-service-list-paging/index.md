# Post-Service list: one page at a time

Status: merged. Branches: `BMS/post-service-list-paging` in `welinc-backend-bms` and `welinc-web-bms` (each into `development`); workspace branch: `docs/bms-post-service-list-paging` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches:

- `welinc-backend-bms`:
  - **booking:** `src/booking/booking.service.ts`, `internal-booking.controller.ts`; new test `summaries.spec.ts`.
  - **completion:** `src/work/work.service.ts`, `work.controller.ts`, `src/booking-client.service.ts`, `src/dispatch-client.service.ts`; new tests `src/work/post-service-page.spec.ts` and `src/clients-0038.spec.ts`.
- `welinc-web-bms`:
  - new `src/lib/post-service-page.ts`;
  - `src/pages/admin/PostService.tsx`, `src/pages/customerservice/CsPostService.tsx`.

No migration, no mobile change.

The first of the list-page changes the BMS group took up on 2026-12-01, after specs 0032 to 0037. It is the "add pagination" part of the lead's request. Post-Service came first because it was the slowest list. Booking, Job Order, Daily Sales and Scheduling follow, each as its own spec.

## Problem

The Admin and CS Post-Service pages downloaded the whole list (`GET /post-service`) and filtered, counted and paged it in the browser. Locally that was 673 records, 400 KB, taking 1.3 to 3 seconds.

To build that list, completion read every booking from booking, then ran two or three queries per booking for its work record and payments: about 2,000 queries per page load. The list grows with every finished job.

Opening or saving one record by its alias was also slow: completion read every booking to find it. The pages save by alias, and so does recording a collection.

## What it does

**`GET /post-service/page?rules=&tab=&search=&dateFrom=&dateTo=&page=&pageSize=`** (completion; Admin, CS, Operations). It returns one page of the list, its total, the page served and the four counts the pages show (total, pending review, finalized, issues).

- **Which records:** the same list as before:
  - ready in dispatch;
  - post-service report submitted (arrival time recorded, issue details if an issue was reported);
  - not cancelled;
  - newest booking first.
- **How it is read:**
  1. Completion finds the submitted work records in its database.
  2. Dispatch says which are ready, 1,000 at a time.
  3. Booking gives a short summary of each (alias, number, client, date, status), 500 at a time, from a new internal `POST /internal/booking/summaries`.
  4. Full rows with payments are built only for the page shown, with three queries in all.
- **`rules=admin` or `rules=cs`:** the two pages filter and count slightly differently, and each keeps its own rules:

  | | Admin | CS |
  |---|---|---|
  | Search | as typed | trimmed |
  | Pending Review tab | work status "Pending Review" | CS status "Pending Review" |
  | Pending count | blank or "Pending Review" | CS status "Pending Review" |
  | Finalized | work status | CS status |

  The CS status is the page's own `getCustomerServiceStatus`: an issue, then Finalized, then a completed booking, else the work status.
- **`pageSize=all`:** the page's "All rows" choice. The exports use it too, to get every filtered row.

**The pages.** Both now ask for the page they show through one shared hook (`usePostServicePage`). Tabs, search, dates, page and page size all go to the server, and the KPI cards read the counts. The search is sent 250 ms after typing stops. The whole-page spinner shows on first load and after a save, as before. PDF and Excel exports fetch every filtered row when clicked.

**The full list `GET /post-service`** still answers, for the Job Order pages, which read payment amounts from it until their own change. It now builds its rows with three queries instead of two or three per booking. Its answer is unchanged, byte for byte.

**One record by alias.** Booking has a new internal `GET /internal/booking/alias/:bookingId`. Completion's `resolve()` uses it instead of reading every booking. This speeds up viewing and saving a post-service record, and recording a collection. An unknown alias still answers 404 "Booking not found".

**Payment method order.** A booking's payment method is its last verified collection. Collections are now read in creation order (no local booking has more than one), as in spec 0037.

## Not in this change

- **The full summary read:** each request still reads a short summary of every submitted record. The list's rules span three services, and completion's own copy of the booking number, client and date is written once and can go stale. It is about 100 bytes per record instead of a full booking, with no per-record queries.
- **The other list pages:** Booking, Job Order (which still loads the full `/post-service` for amounts), Daily Sales and Scheduling come next.

## Testing

- `bms-completion-service/src/work/post-service-page.spec.ts`:
  - which records are listed (ready, submitted, not cancelled), newest first;
  - the Admin and CS counts and tabs, including Pending Review and Issue Reported, which the local data lacks;
  - searching as typed or trimmed;
  - date filters, page clamping and "all";
  - full rows built only for the page shown;
  - the query checks.
- `bms-completion-service/src/clients-0038.spec.ts`: an alias resolved with one lookup; readiness checked 1,000 at a time.
- `bms-booking-service/src/booking/summaries.spec.ts`: the summary fields and limits; the alias lookup and its not-found answer.

## Deploy notes

Deploy `welinc-backend-bms` (booking and completion) before or with the web: the pages call the new route. No migration, no settings change.
