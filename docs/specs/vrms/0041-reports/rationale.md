# 0041. Reports: decision record

Back to the build spec: [index.md](index.md).

## Context

Scope rows 45 (reports module with filters and export) and 46 (ready made reports) ask for one place for every export, with filters, a preview, CSV and Excel that match the preview, large exports that don't time out, and every export logged, plus the reports management asks for (outsourced cost, mechanic workload, overdue tickets, repairs per vehicle as a start). Jira (WL-601 to 603) was not reachable while this was designed (the Atlassian sign in was pending), so the scope rows, the BRD and the UAT notes were the input.

The UAT admin script is the sharpest requirement. It opens "the Reports page", filters by date range, status, garage and priority, previews, exports CSV, Excel and PDF with the report type and date range in the file name, checks the scheduled Daily (Active, Overdue), Monthly (Closed) and Yearly reports, and finds the export in the audit log with user, report type and time. The staging notes flag FR-001 (daily active repairs), FR-002 (daily overdue) and FR-004 (yearly) as missing.

What exists today is one monthly cost table on Analytics, Reports, with a master CSV and PDF built in the browser (jsPDF). It ignores filters, isn't logged, and puts the cost masking on the browser. `src/lib/export.ts` is dead code. Spec 0039 (Proposed) plans its own Labour section on Analytics. Spec 0030 asks for due date, Overdue and on time versus late "shown in reports". Feature 23 asks for the verifier's name and time and a verifier filter.

Forces: a small team with two weeks to the final defense, Azure Container Apps ingress closing a request after 240 s, a volume of a few thousand tickets a year (the seed holds 200 or more realistic records), costs that some roles must never see, an append only audit log that already accepts rows with no ticket, and the house rule to build on what the backend already runs (Prisma `$queryRaw` analytics, `pdf-lib` job orders, the spec 0031 notification and email outbox, the leased jobs).

## Options considered

### Option 1: Grow Analytics, Reports in the browser

Keep the tab, add filters and more tables, fetch rows through existing list endpoints and build CSV, Excel (SheetJS) and PDF (jsPDF) in the browser.

**Pros**: no new backend module, and the tab already exists where testers look.
**Cons**: the file can drift from what the server would count; cost masking and row scope depend on browser code; a big result must load fully into the browser; export logging needs a second call that can be skipped; no subscriptions without a server anyway.

### Option 2: Server side report engine on its own page (chosen)

One definition per report on the server feeds the preview, the three writers and the subscription job. Its own sidebar page, with saved reports and subscriptions in two tables.

**Pros**: one query for screen and file, rights enforced once, streaming beats the ingress timeout, logging is in the same request, subscriptions reuse the definitions.
**Cons**: the largest build of the options (engine, writers, two tables, a job), plus one new dependency.

### Option 3: Server engine with background export jobs

Like option 2, but each export becomes a job that writes the file to Blob Storage and notifies when it is ready, as Fleetio does for very large exports.

**Pros**: no request time limit at all, and files can be downloaded again.
**Cons**: stored files need retention, signed links and storage rights (spec 0017 machinery), plus a status UI and polling. At our volume a streamed download finishes in seconds, so the job adds cost with no visible benefit.

### Option 4: Option 2 with a full report builder

Let people pick any table, join and calculated field.

**Pros**: the most flexible, like enterprise BI tools.
**Cons**: a query builder is a product of its own, hard to secure (row and cost rules on arbitrary joins) and to test. Column, filter and sort control on eight well chosen reports covers what management asked for.

## Rationale

The UAT and the scope row both require that the file equals the preview and that every export is logged. Only a server engine guarantees that, because the same definition produces both and the audit row is written in the request that streams the file. The same engine is what makes subscriptions cheap: a send is just a run of a definition as the subscriber. Streaming in keyset batches inside one `REPEATABLE READ` read only transaction keeps memory flat and the totals consistent, and finishes far inside the 240 s ingress limit at our volume, which is why option 3's job queue is not worth its storage and UI cost.

Its own page (chosen over the house rule's default of a view on an existing page) because Reports and Analytics do different jobs: Analytics is for looking at trends, and Reports is for lists, files and routines. Fleetio, Samsara and Shopmonkey separate them the same way (as of my knowledge). The Analytics tab goes away entirely, so nothing is duplicated.

Custom reports are scoped to columns (show, hide, reorder), filters and sort on the eight definitions, with saved and shared reports. That gives the Fleetio style "make it mine and share it" workflow without option 4's open ended builder. Rights stay enforceable because every column carries its own `requires` key. Sharing is one switch (private, or everyone with `reports.view`), not per role or per person. Roles change and custom roles appear, and a shared report already shows each viewer only what their rights allow, so finer targeting adds UI and edge cases without protecting anything. `reports.manage` lets an Admin tidy up shared reports without seeing private ones.

Smaller calls made here (pick, then the runner up):
- **Days in the shop from ticket intervals, not `vehicle_changes`.** Since spec 0029 a truck's status is VMMS's value and VRMS no longer writes ticket caused status rows, so the join the scope note suggested would undercount. Runner up: ask VMMS for status history, which is not needed for this.
- **Sent back count from `STATUS_CHANGE` audit rows (move M6).** `sentBackAt` only keeps the last one. Runner up: a new counter column, which is not worth a migration.
- **Subscriptions store filters (ready made) or follow the saved report (saved).** So a shared report's owner can fix it for every subscriber. Runner up: snapshot the filters at subscribe time, which goes stale silently.
- **Hard delete of saved reports and subscriptions**, with the subscribers notified first. Soft delete would leave ghost rows in unique name checks. Runner up: an archive flag.
- **Send hour as a setting** (`reports.subscription_hour`), following the rule that business values are settings, not constants. The export caps stay constants because they protect the server, not the business.
- **Unknown columns and filters are ignored, not refused.** Saved reports outlive code changes. Runner up: a 400, which would break old links and saved reports.
- **`OFFSET` paging for the preview, keyset for exports.** Page jumps need `OFFSET`, and the 100,000 row cap bounds its cost. Runner up: keyset only, which loses "go to page".
- **Excel through the `exceljs` streaming writer.** Typed cells, number formats and frozen headers, and it streams. Runner up: SheetJS, whose community build is distributed outside npm and doesn't stream writes.
- **PDF on the existing `pdf-lib`.** It reuses the job order's font and text cleaning. Runner up: `pdfmake`, which has tables built in but is a second PDF library.
