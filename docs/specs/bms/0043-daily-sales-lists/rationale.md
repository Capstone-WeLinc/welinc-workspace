# 0043. Daily Sales lists and the Reports page: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

Daily Sales was the last list page of the lead's 2026-12-01 "add pagination" request. While surveying it on 2026-12-02, a larger download turned up on the Reports page: every saved report, unused. The user chose one spec with two parts.

## Decision 1: each page asks for what it shows, in its own shape

The three pages use the list differently, so each gets the shape it needs rather than one paged list:
- **Admin Daily, Weekly and Monthly:** a date range. A period holds a bounded number of sales, and the page's own grouping and totals then run unchanged.
- **Yearly:** month figures. A year can hold most of the history, so it is counted on the server.
- **CS:** offset paging, because its table is the worklist followed by the sales.

## Decision 2: counting in SQL, in cents

The year's figures and the page's order and count come from SQL over the same rows as the whole list. Money is summed in cents, so the figures are exact. The old page added peso amounts as decimals; every month of four years shows the same text as before.

## Decision 3: the CS worklist stays in the browser

The table's first rows are the records to submit and those awaiting approval. They come from other tables, CS changes them as it works, and there are few. The page keeps them and asks the server only for the verified sales that fall on its page, so the rows and their order are as before.

## Decision 4: the PDF still covers every sale

The CS "Download PDF" report is of all recorded sales. Changing what it covers is not part of this change, so it fetches the whole list when clicked, not on every visit.

## Decision 5: drop the unused saved-report download

The saved list was set into state nobody reads. It was fetched again after every automatic save, so the page downloaded 1.3 MB each time its figures changed. Removing the request changes nothing on screen, and saving goes on as before.

## Decision 6: keep every answer identical

These were compared with recordings made before the change:
- the whole list and the summaries, byte for byte;
- the new routes, against the old list's rows;
- the year figures, against the old page's code;
- both pages' screens and the CS PDF.
