# 0045. Audit log: one table, real filters

**Date**: 2026-12-08
**Status**: Accepted
**Amended**: 2026-12-12: AC-30 and AC-31, CSV or PDF export, and a garage filter on the page instead of the top bar picker (AC-15 and AC-26 read as changed there).

## Summary

The Audit log page becomes one table you can search and filter, with a panel beside it that explains the row you pick. Long runs of step ticks and photos fold into one row, so status and cost changes are easy to see. You can filter by person, kind of change, truck, field and reason, share the view as a link, and export it as CSV. The garage picker in the top bar (spec 0046) narrows it, as it does Repairs and History. The Deliveries tab gets the same look and shows which messages wait behind a failed one.

For building: four new read routes, a better deliveries list, one small migration (one index; the trigger fix ships first, on its own), and a rebuilt page in the web app. Audit rows themselves never change.

## Requirements

> **Note (2026-12-10)**: the locked board is now round 3, board A (`AuditLog-R3-A-FollowsPicker.html`), which brings the page up to garages for everyone (spec 0046) and the December style picks. What changed from round 2: the page follows the top bar garage picker, so Garage leaves More filters, the chips, the address and `choices.garages` (AC-9 to AC-11, new AC-26 to AC-29). The Truck cell shows the garage under All garages. The page stays an Admin tool: `audit.view` is one of the Admin only permissions (suite spec 0024), so there is no Chief view. A moved ticket's panel says the garage shown is today's (`movedFrom`). `PERSON_GARAGES_CHANGED` joins the wording, and the summaries for `GARAGE_CHANGE` and `MECHANIC_GARAGE_CHANGED` change. Dates are ISO everywhere, and the override and unlock pills use the red tint.

**User stories**:
- As an Admin, I want to find who changed what on a truck, and why, without scrolling through step ticks.
- As an Admin, I want to send someone a link or a file of exactly what I'm looking at.
- As an Admin, I want to see which messages to VMMS and BMS need me.

**Acceptance criteria**:

*Page*
- **AC-1**: `/audit-logs` follows the locked board (see Layout). From 768px up, only the table and the panel scroll, never the page. The header holds the title "Audit log" and two tabs, **Timeline** and **Deliveries**. Deliveries carries the failed count in red when it is above 0.
- **AC-2**: Timeline rows sit under day headings ("Today, 2026-12-08", "Yesterday, 2026-12-07", "Thu, 2026-12-03"), newest first, with the columns Time, Person, What changed, Truck and Reason. Under All garages the Truck cell is the plate and its garage ("NCV 3390  Marikina"); with one garage picked it is the plate and model. A row about no ticket leaves Truck empty. The first 50 rows load, and older ones load as you near the end.
- **AC-3**: Runs of busy rows show as one row, such as "9 steps ticked" or "3 photos added", in quiet text (Run rule). No filter ever cuts a run in half. The count beside Export counts the rows you see, so a run is 1.
- **AC-4**: "Status overridden" and "Ticket unlocked" show as red tint pills (the bad outcome tint in STYLE-2026-12, section 4), so they never look like the Pending status pill. A new status shows as its status pill. Money shows as `₱4,850.00`. In every cell, money, codes, plates and plain text sit on the same text baseline.

*Filters*
- **AC-5**: Search ("Plate, ticket or reason") matches the plate (with or without its space), the model, the ticket ID and the reason, ignoring case. It starts at 2 characters, 300 ms after typing stops.
- **AC-6**: Dates offers Today, Yesterday, Last 7 days (default), Last 30 days and Custom dates, all in Philippine time.
- **AC-7**: Person picks several people at once, each with their role. Below them, under "Not a person", System, VMMS and BMS are three separate choices. Two or more choices mean "any of these".
- **AC-8**: Change lists the categories from the backend's own list, each opening to its kinds of change. First comes **Worth checking** ("Overrides, unlocks and removals"). A partly picked category shows a dash in its box.
- **AC-9**: More filters holds Role, Truck, Ticket ID, Field changed and Reason (With or without, Has a reason, No reason given). Different filters combine with "and". There is no Garage filter on the page: the top bar picker is the garage (AC-26).
- **AC-10**: Each filter in use, other than search and dates, shows as a chip with a remove button, followed by **Clear all**. With none in use the chip row is gone. Clear all resets every filter, search and dates included.
- **AC-11**: The tab, filters and open row live in the address. A reload or a copied link opens the same view in the viewer's own garage pick, as Repairs does. The garage is not in the address. An old link with `garageId` is taken over by the picker when that garage is one of the viewer's, then dropped from the address (`takeLegacyGarage`). The link button copies the address and says "Link copied". `?view=deliveries` and its `status`, `target` and `kind` keep working.

*Panel*
- **AC-12**: Choosing a row docks a panel beside the table. It shows the person, role and email, the fields before and after (or the list of steps or photos with their times), the reason, who the change was about (About, on rows about a person), the time with seconds (`2026-12-08 11:26:28`), the source, the truck, its garage on its own line, and a ticket link. A "Garages changed" row adds **What it means** (Copy). The up and down buttons and arrow keys move between rows. Escape or the close button closes it.
- **AC-13**: **On this ticket** shows up to 5 rows around this one, and choosing one opens it. **Show only this** (Person or Source, Truck, Change) keeps the dates and replaces every other filter.
- **AC-14**: A link to a row inside a run opens the run. A link to a row that is missing, or hidden from the viewer, reads "This change isn’t available."

*Export and rights*
- **AC-15** (changed 2026-12-12, AC-30: CSV or PDF): Export downloads a CSV of everything matching the filters, with one line per stored event, so a run of 9 ticks gives 9 lines. It needs `audit.view` and `reports.export`; without the second the button is gone. Every attempt that passes those checks and the rate limit writes an "Audit log exported" row, failed ones included.
- **AC-16**: Without `ticket.costs.view`, cost rows and document rows are missing from the list, count, search, field filter, panel, On this ticket and file. The Costs category and the Cost field are not offered, and a typed address with them finds nothing. A delivery's payload leaves out its peso amount.
- **AC-17**: Reading needs `audit.view`. Retry and Dismiss need `integration.respond`, and without it they are not shown.

*Garages (spec 0046)*
- **AC-26** (replaced 2026-12-12, AC-31): The page follows the top bar garage picker (spec 0046 AC-11, AC-12). The list, count, export, choices and Deliveries all use the picked garage, and changing the pick closes the panel. Under All garages (or All my garages) everything in the viewer's scope shows.
- **AC-27**: With one garage picked, rows about no ticket are left out, except a "Garages changed" row that added or removed that garage. The end of the list adds "Only changes on Marikina tickets. Changes not about a ticket show under All garages." Nothing found adds "Only Pulilan is shown." and a **Show all garages** button that sets the picker back to its default. Deliveries left out with no ticket show only under All garages.
- **AC-28**: The page is for Admins: `audit.view` is Admin only (suite spec 0024), and Admins hold `garages.all`. As a safety net the server still scopes any caller without `garages.all` to their garages, with no rows about no ticket and 403 on Deliveries (spec 0046); the web draws no special view for it.
- **AC-29**: On a ticket that was moved, the panel's Garage line is today's garage with the note "Moved here from Pulilan on 2026-12-08 10:05. Rows on this ticket show today’s garage." It uses the newest move.

*Deliveries*
- **AC-18**: Messages sit under **Needs you** (failed), **Still sending** and **Done** (sent and dismissed), each newest first, with Created (`2026-12-08 13:40`), Truck, Message, Result and Last answer. The truck shows its plate and model when there is one, including messages about a referral or a register request.
- **AC-19**: A message held back by a failed one reads "Waiting" instead of "Sending", with "Behind a failed message".
- **AC-20**: A failed message can be retried from its row or its panel. Dismiss opens a reason box inside the panel (5 to 500 characters).

*States and phone*
- **AC-21**: Loading, empty, error, failed older page and failed filter choices each have their own state (Copy). A slow answer for earlier filters never replaces a newer one.
- **AC-22**: Below 768px each row is two lines (change and time, then plate and person), the filters open in a bottom sheet with a "Show 19 changes" button, and the panel fills the screen. The phone's back button closes the panel. Touch targets are at least 44px. There is no link or export button on the phone. The garage picker stays in the top bar.
- **AC-23**: Tabs, menus, rows and the panel work by keyboard. The open row is marked with `aria-current`. Colour is never the only sign of anything.

*Data safety*
- **AC-24**: `audit_logs` stays append only. Nothing here updates or deletes a row. Erasing a deleted person also works for audit rows about no ticket (today the trigger refuses it).
- **AC-25**: The three old `/vrms/repairs/audit-logs*` routes are removed once the new page is live. The ticket page's timeline (spec 0036) keeps working unchanged.

- **AC-30** (added 2026-12-12): **Export as CSV or PDF.** The Export menu offers CSV or PDF and, for each, "Only what's filtered" or "Everything in this date range", with the row count shown (the date range count comes from `GET /vrms/audit-log?limit=1`). `GET /vrms/audit-log/export?format=csv|pdf` (`AuditExportQueryDto`; `csv` is the default). The PDF reuses the report PDF builder (spec 0041 AC-21) with fewer columns, is built in full before it is sent, and holds at most 2,000 rows: more answers 422 `PDF_TOO_MANY_ROWS` and the button is off with "Narrow the filters: a PDF holds up to 2,000 rows." The CSV keeps the 100,000 row limit (`EXPORT_TOO_LARGE`). Both need `audit.view` and `reports.export`, write one "Audit log exported" row per attempt (AC-15), and keep the same rate limits and hidden rows rules. The page also gets a labelled **Copy link** button, and Deliveries a one line description.
- **AC-31** (added 2026-12-12): **Garage filter.** The page has its own garage filter in the header, for both tabs (Changes and Deliveries). It is in the address as `garageId`, and the list, count, export, choices and Deliveries all use it. The top bar garage picker is not shown on this page (nor on Analytics and Reports); a person without `ticket.view_all` sees their garage as read only text in the top bar. Under All garages (or All my garages) everything in the viewer's scope shows, and changing the filter closes the panel. The filter named "Change" is now **Type of change**, with a help line. The Truck, Field changed and Deliveries message filters become searchable once the list has more than 8 options.

## Decision

**Chosen option**: Option 2, new read routes with grouping and wording done on the server, then switch the page and remove the old routes.

The server decides which rows form a run and how each change reads. The table, the panel and the CSV all use that one answer.

**Implementation skills**: `nestjs-best-practices`, `prisma-client-api`, `shadcn`, `vercel-react-best-practices` (all in `.claude/skills/`).

## Rationale

See [rationale.md](rationale.md).

## Feature design

### Data model

No new tables or columns. One migration, `20261212000000_audit_log_reads` (use the next free timestamp if it is taken):

```sql
-- The Person filter and the people list
CREATE INDEX "audit_logs_actor_user_id_created_at_id_idx"
  ON "audit_logs" ("actor_user_id", "created_at" DESC, "id" DESC);
```

Add the matching `@@index([actorUserId, createdAt(sort: Desc), id(sort: Desc)])` to `AuditLog`.

`personGaragesEvent` (spec 0046) stores garage names only. It gains a third change, `personGarageIds`, with the garage ids joined by commas before and after, so AC-27 can match a row to a garage that is later renamed. It is never shown. Rows written before it match by the garage's current name.

The trigger fix ships on its own before this build, in migration `20261211100000_audit_erasure_no_ticket`, so the migration above holds only the index. The fix changes one line of `audit_logs_append_only()`:

```sql
AND NEW."repair_ticket_id" IS NOT DISTINCT FROM OLD."repair_ticket_id"
```

The old `=` is never true for two nulls, so erasing a person who exported a report or changed a home garage fails. The triggers stay on. There is no data change.

The existing indexes on `(created_at, id)`, `(repair_ticket_id, created_at)` and `repair_tickets(vehicle_id)` serve the rest. Don't add a text search index: the dates limit the rows first.

### Backend files

New folder `src/modules/vrms/audit-log/`, registered in `VrmsModule`:

| File | Holds |
|---|---|
| `audit-log.dto.ts` | the query DTO |
| `audit-log-sql.ts` | the filter, hidden row and run SQL (tagged `Prisma.sql` only, every value bound) |
| `audit-words.ts` | labels, summaries and field wording (pure) |
| `audit-log.service.ts` | list, detail, choices |
| `audit-log-export.service.ts` | the CSV |
| `audit-log.controller.ts` | the four routes at `vrms/audit-log`, with `choices` and `export` declared before `:id` |

`audit-events.ts` gains the action `AUDIT_EXPORTED` (category `REPORTS`), its builder, the `personGarageIds` change in `personGaragesEvent`, and:

```ts
export const WORTH_CHECKING: readonly AuditAction[] = ['STATUS_OVERRIDE', 'UNLOCK', 'ISSUE_REMOVED',
  'ATTACHMENT_REMOVED', 'STEP_REMOVED', 'TIME_REMOVED', 'DELIVERY_DISMISSED', 'RETIREMENT_REQUESTED'];
```

Add `AUDIT_EXPORTED` to `audit-coverage.spec.ts`. Don't reuse `REPORT_EXPORTED`: the Reports page offers those rows again under Recent exports.

### API

| Endpoint (all GET) | Inputs | Output | Errors |
|---|---|---|---|
| `/vrms/audit-log` | filters, `cursor`, `limit` (1 to 100, default 50) | `{ data: AuditRow[], nextCursor, total }`; `total` is null when a cursor is sent | 400 `BAD_PERIOD`, 400 |
| `/vrms/audit-log/:id` | none | `AuditRowDetail` | 404 `AUDIT_EVENT_NOT_FOUND` |
| `/vrms/audit-log/choices` | `garageId` | `AuditChoices` | |
| `/vrms/audit-log/export` | filters | the CSV file | 403, 422 `EXPORT_TOO_LARGE`, 429 `EXPORT_BUSY`, 429 `EXPORT_RATE_LIMITED` |
| `/vrms/deliveries` (existing) | as today, plus `garageId` | each item adds `truck` and `waitingBehind`; new order | as today |
| `/vrms/deliveries/:id` (existing) | none | the same two fields; payload masked (AC-16) | as today |

All need `audit.view`. Deliveries also need `garages.all`, as spec 0046 says. `garageId` comes from the top bar picker, not a page filter. Outside the caller's garages it matches nothing. Export also checks `holdsAll(ability, ['reports.export'])` in the handler, because `@RequirePermission` with two keys means "either one".

Don't run `npm run openapi` or edit `docs/openapi.json`.

**Filters** (the same names in the API and the page address):

| Name | Value | Rule |
|---|---|---|
| `from`, `to` | `YYYY-MM-DD`, required, `to` is exclusive | `resolvePeriod('custom', from, to, now)` from `reports/period.ts` |
| `q` | up to 100 characters | trimmed, ignored under 2 characters. `ILIKE` with `\`, `%` and `_` escaped, on the plate, `replace(plate, ' ', '')` against the text without spaces, `MAKE_MODEL`, `repair_number` and `note` |
| `people` | comma list, up to 50: user ids, `SYSTEM`, `VMMS`, `BMS` | any of them (Sources) |
| `change` | comma list, up to 80: a category, `WORTH_CHECKING`, or an action | expanded to one list of actions |
| `role` | a role code (`AUDIT_ROLE_RE`) | `actor_role` equals it: the role held when the change was made |
| `garageId` | uuid, from the picker | the ticket's garage today. Rows with no ticket drop out, except `PERSON_GARAGES_CHANGED` when `personGarageIds` (older rows: the names) holds the garage on one side only. On deliveries, the ticket's garage; rows with no ticket drop out |
| `vehicleId` | uuid | the ticket's truck; rows with no ticket drop out |
| `ticket` | up to 50 characters | part of `repair_number`, ignored under 2 characters |
| `field` | a key from Field groups | Field groups |
| `reason` | `yes`, `no` | `note` is filled, or null or blank |

A well formed value the server doesn't know (an old action, a garage that is gone) matches nothing. It is never ignored, so a bad link can't show everything. A badly formed value is 400.

**Sources**: a row is not a person when `actor_user_id` and `actor_email` are both null. Its source is then `VMMS` or `BMS` when `actor_name` says so, else `SYSTEM` (this includes the name `VRMS`).

**Field groups**: a row matches when `changes @> '[{"field": "<name>"}]'` for any name listed.

| `field` | Label | Names |
|---|---|---|
| `status` | Status | `repairStatus` |
| `cost` | Cost (any) | `partsCost`, `laborCost`, `outsourcedCost`, `shopFinalCost`, `totalCost`, `isLumpSum` |
| `due` | Due date | `dueAt` |
| `priority` | Priority | `priority` |
| `mechanic` | Mechanic | `mechanic`, only on `MECHANIC_ASSIGNED`, `MECHANIC_UNASSIGNED`, `TRANSFER_APPROVED` |
| `garage` | Garage | `garage`, `mechanicGarage`, `personGarages` |
| `issue` | Issue | `issue`, `description`, `system` |
| `guide` | Guide | `knowledgeEntry`, `knowledgeVersion` |

**Hidden rows**: `hiddenSql(canViewCosts)` is the SQL twin of `hiddenAuditEvents` and uses the same `DOCUMENT_KINDS`. Every query in this folder adds it, the count, detail, On this ticket and export included. One database test checks that both hide the same rows.

**Answer shapes**:

```ts
type Value = { kind: 'text' | 'status' | 'money' | 'code' | 'datetime'; value: string };
// status: the raw code; money: "4850.00"; datetime: ISO; text: already in words

type AuditRow = {
  id: string;            // for a run, its newest row
  type: string; at: string;
  title: string;         // "Costs updated", or "9 steps ticked" for a run
  actor: { source: 'PERSON' | 'SYSTEM' | 'VMMS' | 'BMS'; id: string | null; name: string; email: string | null; role: string | null };
  summary: { lead: string; tone: 'strong' | 'flag' | 'quiet'; before: Value | null; after: Value | null; more: number };
  count: number;         // 1, or the size of the run
  ticket: { id: string; repairNumber: string } | null;
  truck: { id: string; plate: string; model: string } | null;
  garage: { id: string; name: string } | null;
  note: string | null;
};
type AuditRowDetail = AuditRow & {
  fields: { label: string; before: Value | null; after: Value | null }[];
  items: { id: string; at: string; text: string }[];   // a run's rows, oldest first; else []
  nearby: { id: string; at: string; summary: AuditRow['summary'] }[];
  about: string | null;                          // whom a person row is about
  movedFrom: { garage: string; at: string } | null;   // the ticket's newest move
};
type AuditChoices = {
  people: { id: string; name: string; role: string | null }[];
  roles: string[];
  trucks: { id: string; plate: string; model: string }[];
  changes: { category: string; label: string; types: { type: string; label: string }[] }[];
  worthChecking: string[];
  fields: { key: string; label: string }[];
};
```

**Value sourcing**:

| Value | Source |
|---|---|
| `actor.name` | `actor_name`, else `actor_email`; "System", "VMMS" or "BMS" for a source |
| `actor.role` | `actor_role` on the row; null for a source. The web words it with `roleLabel` |
| `truck.model` | `MAKE_MODEL` from `report-definitions/ticket-sql.ts` |
| `garage` | the ticket's garage today, not at the time of the change |
| `about` | the `person` change on `PERSON_GARAGES_CHANGED`, the `mechanic` change on `MECHANIC_GARAGE_CHANGED`; else null |
| `movedFrom` | the ticket's newest `GARAGE_CHANGE` row with a before (never hidden, whatever the filters): `{ garage: before, at }`; null when the ticket never moved |
| `nearby` | the ticket's visible rows with runs folded: up to 2 newer, then older, up to 5 in all with this one; near an end, fill from the other side; `[]` when this is the only one |
| `choices.people` | the newest row per `actor_user_id` (`DISTINCT ON`), by name; "Deleted user" left out |
| `choices.roles` | distinct `actor_role`, without null and `SYSTEM` |
| `choices.trucks` | those with at least one ticket (in the picked garage, when there is one), by plate |
| `choices.people` with `garageId` | only people with a row in that garage's scope |
| `choices.changes` | `auditCatalog(canViewCosts)` with labels from `audit-words.ts` |
| `worthChecking`, `fields` | `WORTH_CHECKING`; Field groups without `cost` when costs are hidden |

### Run rule

A row is **busy** when its action is `STEP_CHECKED`, `STEP_UNCHECKED`, `STEP_ADDED`, `STEP_EDITED`, `STEP_MOVED` or `STEP_REMOVED`, or it is `ATTACHMENT_ADDED` with kind `VEHICLE_PHOTO` or `PROOF`.

Two busy rows are the **same** when they share the ticket, action, photo kind, `actor_user_id`, `actor_role`, note and Manila day. When `actor_user_id` is null, `actor_name` must match too.

A **run** is every same row with no row that isn't busy between them on that ticket. A mechanic who ticks, adds a photo and ticks again gives two rows, not three. Two mechanics on one ticket don't split each other's runs. A status move does split them. Runs are read from all stored rows, so filters and roles never change them.

The list returns only the newest row of each run:

```sql
-- a is the row; busy() and same() are Prisma.sql helpers
(a.repair_ticket_id IS NULL OR NOT busy(a) OR NOT EXISTS (
  SELECT 1 FROM audit_logs n
  WHERE n.repair_ticket_id = a.repair_ticket_id
    AND (n.created_at, n.id) > (a.created_at, a.id)
    AND same(n, a)
    AND NOT EXISTS (
      SELECT 1 FROM audit_logs b
      WHERE b.repair_ticket_id = a.repair_ticket_id
        AND (b.created_at, b.id) > (a.created_at, a.id)
        AND (b.created_at, b.id) < (n.created_at, n.id)
        AND NOT busy(b))))
```

- The page query adds the filters, the hidden rule and the cursor, then `ORDER BY a.created_at DESC, a.id DESC LIMIT limit + 1`. Reuse `encodeCursor` and `decodeCursor`.
- `total` is `count(*)` over the same conditions without the cursor.
- For the rows on the page, a lateral query counts each run: the same rows at or before it, and after the newest row that isn't busy before it.
- Detail takes any row id. For a row inside a run it finds the run's newest row and answers with that `id`.

### Wording (`audit-words.ts`)

**Category labels**: Status, Assignment, Edits, Costs, Files, Checklist, Guides (`KNOWLEDGE`), Reports.

**Titles**. Use a `Record<AuditAction, string>`, so a new action without a title doesn't compile. A stored action outside the list reads as `codeLabel(action)`.

| Category | Titles |
|---|---|
| Status | `CREATED` Ticket created · `STATUS_CHANGE` Status changed · `STATUS_OVERRIDE` Status overridden · `UNLOCK` Ticket unlocked · `LOCKED` Ticket locked again · `ISSUE_REVIEWED` Issue checked · `FIX_NOTE_CHECKED` Fix note checked · `REFERRAL_OPENED_TICKET` Opened from a VMMS referral · `REFERRAL_ADDED` VMMS referral added · `REFERRAL_REJECTED` VMMS referral sent back · `EXPEDITE_REQUESTED` Expedite requested · `EXPEDITE_ACCEPTED` Expedite accepted · `EXPEDITE_DECLINED` Expedite declined · `RETIREMENT_REQUESTED` Retirement requested · `RETIREMENT_APPROVED` Retirement approved · `RETIREMENT_DECLINED` Retirement declined · `OUTSOURCE_SENT` Sent to outside shop · `JOB_ORDER_CREATED` Job order printed · `OUTSOURCE_CLOSE_SUBMITTED` Shop job closed · `OUTSOURCE_APPROVED` Shop cost approved · `OUTSOURCE_RETURNED` Shop job returned · `OUTSOURCE_BROUGHT_BACK` Brought back in house · `DELIVERY_RETRIED` Message retried · `DELIVERY_DISMISSED` Message dismissed |
| Assignment | `MECHANIC_ASSIGNED` Mechanic assigned · `MECHANIC_UNASSIGNED` Mechanic removed · `MECHANIC_GARAGE_CHANGED` Home garage changed · `PERSON_GARAGES_CHANGED` Garages changed · `TRANSFER_REQUESTED` Handoff requested · `TRANSFER_APPROVED` Handoff approved · `TRANSFER_DECLINED` Handoff rejected · `TRANSFER_CANCELLED` Handoff closed |
| Edits, Costs | `TICKET_EDITED` Ticket edited · `ISSUE_ADDED` Issue added · `ISSUE_EDITED` Issue edited · `ISSUE_REMOVED` Issue removed · `GARAGE_CHANGE` Ticket garage changed · `COST_UPDATE` Costs updated |
| Files | `ATTACHMENT_ADDED` File added · `ATTACHMENT_REMOVED` File removed · `ATTACHMENT_MOVED` Photo moved |
| Checklist | `STEP_CHECKED` Step ticked · `STEP_UNCHECKED` Step unticked · `STEP_ADDED` Step added · `STEP_REMOVED` Step removed · `STEP_EDITED` Step reworded · `STEP_MOVED` Step moved · `TIME_AUTO_STOPPED` Clock stopped by itself · `TIME_STOPPED` Clock stopped · `TIME_CORRECTED` Time changed · `TIME_ADDED` Time added · `TIME_REMOVED` Time removed |
| Guides | `KNOWLEDGE_LINK` Guide changed · `KNOWLEDGE_UPDATED` Guide updated |
| Reports | `REPORT_EXPORTED` Report exported · `REPORT_SENT` Report sent · `SAVED_REPORT_CREATED` Report saved · `SAVED_REPORT_UPDATED` Saved report updated · `SAVED_REPORT_SHARED` Saved report shared · `SAVED_REPORT_UNSHARED` Saved report unshared · `SAVED_REPORT_DELETED` Saved report deleted · `AUDIT_EXPORTED` Audit log exported |

**Runs** use the count as title and lead, with tone `quiet`, even for one row: "9 steps ticked" ("1 step ticked"), and the same for unticked, added, removed, reworded and moved; "3 photos added". `STEP_REMOVED` is the one with tone `strong`, because a removal is worth checking.

**Summary** (the What changed cell). It reads: lead, then "before to after", then "+N more". With no before, only the after shows. A value that was cleared shows "None" as its after.

| Action | Lead | Before and after |
|---|---|---|
| `STATUS_CHANGE` | Status | `repairStatus` |
| `STATUS_OVERRIDE` (tone `flag`) | its title | `repairStatus` |
| `UNLOCK` (tone `flag`) | its title | none |
| `COST_UPDATE` | Parts cost, Labor cost, Outside shop, Shop’s final cost, Total cost or Pricing: the first changed, in this order | that field; `more` counts the other changed fields except `totalCost` |
| `TICKET_EDITED` | the first field's label | that field; `more` is the rest |
| `GARAGE_CHANGE` | Moved | `garage` ("Moved  Pulilan to Marikina") |
| `MECHANIC_GARAGE_CHANGED` | "Carl Santos’s home garage" | `mechanicGarage` |
| `PERSON_GARAGES_CHANGED` | "Carl Santos’s garages" | after only, as text: "Added Marikina", "Removed Pulilan" or "Added Marikina, removed Pulilan", from `personGarages` before and after |
| `TRANSFER_APPROVED`, `KNOWLEDGE_LINK` | its title | `mechanic`, `knowledgeEntry` |
| `KNOWLEDGE_UPDATED` | its title | `knowledgeVersion` |
| `MECHANIC_ASSIGNED`, `MECHANIC_UNASSIGNED` | its title | after: the first name; `more` is the other names |
| `TRANSFER_REQUESTED`, `TRANSFER_DECLINED`, `TRANSFER_CANCELLED` | its title | after: `requester` |
| `ISSUE_ADDED`, `ISSUE_REMOVED`, `ISSUE_EDITED` | its title | after: the issue text without its leading `[System] ` |
| `ISSUE_REVIEWED` | its title | after: Looks good, Not fixed or Cleared |
| `ATTACHMENT_ADDED` (documents), `ATTACHMENT_REMOVED` | its title | after: the file name without its label |
| `ATTACHMENT_MOVED` | its title | `kind`, as Before or After |
| `TIME_*` | its title | after: the mechanic |
| `REFERRAL_*`, `EXPEDITE_REQUESTED`, `JOB_ORDER_CREATED` | its title | after: the work order or job order number, as `code` |
| `OUTSOURCE_SENT` | its title | after: `shop` |
| `DELIVERY_*` | its title | after: "Repair event to VMMS" (the kind in words, then the target) |
| `REPORT_*`, `SAVED_REPORT_*` | its title | after: the saved report's name, else the report's title |
| all others | its title | none |

**Fields** (the panel and the CSV):

| Stored name | Label | Value |
|---|---|---|
| `repairStatus` | Status | `status` |
| `partsCost`, `laborCost`, `outsourcedCost`, `shopFinalCost`, `totalCost` | Parts, Labor, Outside shop, Shop’s final cost, Total | `money` |
| `isLumpSum` | Pricing | Lump sum, Itemized |
| `isUnlocked` | Ticket | Unlocked, Locked |
| `dueAt`, `startedAt`, `endedAt`, `sentAt`, `expectedAt`, `returnedAt`, `checkedAt` | Due date, Start, End, Sent, Expected back, Returned, Ticked | `datetime` |
| `priority`, `accountType`, `reviewMark`, `retirement`, `approvalRule`, `cancelCause`, `fixNoteChoice`, `frequency` | Priority, Account, Check, Retirement, Approval, Closed because, Choice, How often | `codeLabel`; a `reviewMark` of `GOOD` is Looks good |
| `mechanic`, `requester`, `suggestedMechanic`, `checkedBy` | Mechanic, Asked by, Suggested mechanic, Ticked by | text |
| `garage`, `mechanicGarage`, `personGarages` | Garage, Home garage, Garages | text |
| `issue`, `description`, `system`, `resolutionNote`, `fixNoteChecked` | Issue, Issue, System, What fixed it, What fixed it | text |
| `knowledgeEntry`, `knowledgeVersion` | Guide, Guide version | text |
| `referral`, `expedite`, `jobOrder`, `followUpTicket` | Referral, Job order, Job order, New ticket | `code`; a before of `WAITING` is dropped |
| `step`, `text`, `position` | Step, Step, Position | text |
| `attachment`, `kind` | File; Group, only on `ATTACHMENT_MOVED` | text |
| `delivery`, `report`, `savedReportName` | Message, Report, Saved report | text, in words as above |
| `driver`, `odometer`, `corporation`, `remarks`, `cancellationReason`, `transferReason`, `outsourceReason`, `shop`, `reviewNote` | Driver, Odometer, Corporation, Remarks, Cancel reason, Handoff reason, Reason sent, Shop, Note | text |
| `format`, `filters`, `columns`, `rows`, `fileName`, `outcome`, `period`, `recipients` | File type, Filters, Columns, Rows, File, Result, Dates, Sent to | text |
| `issueId`, `stepId`, `attachmentId`, `outsourcedJobId`, `savedReportId`, `personGarageIds`, `query`, `checked`, `person` and `mechanic` on the two garage rows (they show as About), and `kind` on other actions | never shown | |
| anything else | the name split into words ("Reference number") | text, cut to 200 characters |

`SAVED_REPORT_UPDATED` shows its changed name before and after. Its other changed fields read "Changed", because they hold stored JSON.

**Run items**: ticks use the `step` text; added and removed steps "3. Torque the bolts"; reworded "Old text to new text"; moved "Torque the bolts, step 5 to step 2"; photos the file name.

### Export

- Columns: Date, Time (with seconds), Person, Role, Email, Change, What changed, Plate, Model, Ticket, Garage, Reason. What changed joins the fields as "Status: In progress to Closed; …". Role uses `actorRoleName`. Dates are ISO, in Manila time. A stored step tick or photo uses its single title and its item text.
- Write it with `csvHeader` and `csvRows` from `reports/writers/csv.ts` (byte order mark, quoting, formula guard). Every column is type `text`.
- Follow `ReportExportService`: one read only `RepeatableRead` transaction, the count checked against `EXPORT_ROW_CAP` (100,000) before any byte goes out, batches of 1,000 by cursor, `drain`, and a cut response after a late failure. Export `drain` and `Aborted` from that file instead of copying them.
- Use `ReportThrottlerGuard` with 10 a minute, and at most 2 running exports per replica.
- The file is `audit-log-2026-12-02-to-2026-12-08.csv`, where the second date is the last included day. Send `Cache-Control: no-store`.
- The `AUDIT_EXPORTED` row is written outside that transaction, with `filters`, `rows`, `fileName` and `outcome`. `filters` names people by count ("3 people"), because an erasure can't find a name inside a longer text.

### Deliveries

- Order: failed, pending, then sent and dismissed, each `created_at DESC, id DESC`. The list cursor's part becomes `F`, `P` or `O`.
- `truck`: the ticket's vehicle, else the referral's, else the retirement request's, else the register request's. A register request with no vehicle yet gives `{ id: null, plate: plateNumber, model: '' }`.
- `waitingBehind` is true for a `PENDING` row when an older row (`seq`) with the same target and ticket is `FAILED`. It is also true when the row in `waits_for_id` is `FAILED`, or is itself held back that way. Work it out in one query for the rows on the page.
- `estimatedRepairCost` is removed from the payload without `ticket.costs.view`.
- The page keeps today's live refresh and its limit of 100 rows.
- The kind `REPEAT_REPAIR` reads "Recurring issue" (it is spec 0029's count alert, not a comeback).

### Web

Rebuild `src/features/audit-logs/`. Keep `lib/auditEvents.ts` and `AuditEventItem.tsx` for the ticket timeline, without the old chips and filter types.

| File | Holds |
|---|---|
| `pages/AuditLogsPage.tsx` | header, tabs, which panel is open |
| `lib/auditQuery.ts` (pure) | address to filters and back, dates, chips, picking in the Change menu |
| `hooks/useAuditLog.ts`, `useAuditRow.ts`, `useAuditChoices.ts`, `useAuditExport.ts` | data; the export follows `useReportExport` |
| `components/` | `AuditToolbar`, `PersonMenu`, `ChangeMenu`, `MoreFilters`, `AuditFilterSheet`, `AuditTable`, `AuditPanel`, `DeliveriesTable`, `DeliveryPanel`, `ValueText` |

**Address**: `view=deliveries`, `period` (`today`, `yesterday`, `7d` is the default and left out, `30d`, `custom` with `from` and `to`), the filter names above, and `row` (a change or a delivery). `change` holds a category code when the whole category is picked. Filter changes replace the history entry. Opening a row on a phone pushes one, so Back closes it. The page turns the period into `from` and `to`. The custom date picker shows the last included day.

**Layout**. The board is `/Users/sam/Documents/welinc-worktrees/design/audit-log/AuditLog-R3-A-FollowsPicker.html`, with shots in `shots-r3/` beside it (`#g=Marikina` picks a garage; its `#as=chief` view is not built, see AC-28). Round 2 (`AuditLog-R2.html`, `shots-r2/`) stays as history. If you can't open it, these values are enough. Use the app's existing tokens, `StatusBadge`, `BadgePill` and `PlateText`, never the board's hex codes.

- Page: `flex flex-col md:h-below-topbar`. Title and tabs share one line with a rule under it. The toolbar is one 40px row: search (264px, 220px below 1400px wide), Dates, Person, Change, More filters, then at the right the count, the link button and Export. The chip row (32px chips) sits under it.
- Timeline columns: 44px, 164px, 1fr, 196px, 1fr, gap 14px, rows 46px. Header row 40px. Day headings stick to the top. One line per cell, cut with an ellipsis and a tooltip.
- Below 1400px wide, under All garages, the columns are 40px, 160px, 1.25fr, 156px, 0.75fr, so the Truck cell keeps the plate and garage and Reason is shorter. With one garage picked the Truck column is 76px and shows the plate only.
- With the panel open (424px, 384px below 1400px), Reason and the model hide, the columns are 44px, 164px, 1fr, 76px, and What changed may wrap. Table and panel are equally tall.
- Deliveries columns: 128px, 206px, 200px, 92px, 1fr, 64px, rows 48px (Created holds the ISO date and time). With the panel open: 128px, 76px, 1fr, 92px.
- Table text is 13px (the main cell 500), pills 12px, money and codes IBM Plex Mono, plates plain text (STYLE-2026-12). On this ticket rows use a 122px time column (`2026-12-08 14:20`).
- The garage picker is the app's `GaragePicker` in the top bar; the page draws none of its own.
- From 768px to 1099px wide the panel covers the table as a right side sheet, because both don't fit.
- People get a round initials tile. System, VMMS and BMS get a square grey one.
- **Baseline**: lay each cell out with `inline-flex items-baseline`, with the long text part as `min-w-0 truncate`. Never put `align-middle` on money, codes or plates: that is why the board's pesos sit too low.
- The toolbar menus are `Popover` with `Command`. The Person and Change menus have a search box and stay open while you pick.
- The panel keeps its scroll only while the same row is open. On open, focus moves to its heading; on close, back to the row. Arrow keys do nothing while a menu is open or a field has focus.
- Show only this, Person is left out for an old row with no user id. A person missing from the choices shows in the chip as "Deleted user".
- Moving past the last loaded row loads the next page first. When the open row isn't in the loaded list, up and down are off.
- Choosing an On this ticket row that isn't in the list sets the truck filter and Last 30 days. If that row is older, it sets custom dates from its day to today.

### Copy

| Place | Text |
|---|---|
| Count | "41 changes", "1 change" |
| End of the list | Today, Yesterday, Last 7 days: "Older changes:" and the link "show the last 30 days". Otherwise "That is everything for these dates". With one garage picked, first "Only changes on Marikina tickets. Changes not about a ticket show under All garages." |
| Nothing found | "No changes match these filters". Today, Yesterday, Last 7 days: "Remove a filter above, or look further back." with **Search the last 30 days**. Otherwise "Remove a filter to see more." with **Clear all**. With one garage picked, the text starts "Only Pulilan is shown." and **Show all garages** follows |
| Error | "The audit log didn’t load", "Your filters are kept. Check your connection, then try again.", **Try again** |
| Older page failed | "Older changes didn’t load." **Try again** |
| Choices failed (in each menu) | "The choices didn’t load." **Try again** |
| No match in a menu | "No match" |
| Menu search boxes | "Find a person or role", "Find a kind of change" |
| Empty choices in More filters | Any role, All trucks, Any field, With or without; Ticket ID shows "REP-" |
| Chips | "Person Juan dela Cruz, Pedro Santos and 2 more", "Change Worth checking", "Role", "Truck", "Ticket", "Field", "Reason Given" or "Reason Not given" |
| Custom dates | "The start must be before the end." |
| Panel, new ticket | "New ticket, nothing to compare." |
| Panel, moved ticket | under Garage: "Moved here from Pulilan on 2026-12-08 10:05. Rows on this ticket show today’s garage." |
| Panel, Garages changed | **What it means**: "Nestor Pineda now handles Marikina tickets, as well as Pulilan. What they can do there comes from their role."; for a removal "… no longer handles Pulilan tickets."; with none left "… has no garage now, so no garage's tickets show for them." |
| Panel facts | About (rows about a person), Time, Source, Truck, Garage, Ticket |
| Panel, no fields on another change | "Nothing else was recorded." |
| Panel headings | Field, Before, After (fields with no before at all show as a plain list); an empty before is "None", an empty after is "Removed" |
| Source | "A person in VRMS", "VRMS, automatic", "VMMS", "BMS"; under a source's name "Automatic, no person" |
| Panel, row missing | "This change isn’t available." |
| Panel, failed to load | "This change didn’t load." **Try again** |
| Jump from On this ticket | toast "Showing this truck, last 30 days", or "Showing this truck since 2026-11-02" |
| Export | done: "Audit log exported". Failed: the server's message with **Retry** |
| Export too large, busy | "Narrow the filters: exports hold up to 100,000 rows.", "Other exports are running. Try again in a minute." |
| Phone filter sheet | "Filters", rows Date, Person ("Anyone") and Change ("All changes"), **Show 19 changes** |
| Delivery filters | Any result, All systems, All messages |
| Delivery results | Failed, Sending, Waiting, Sent, Dismissed |
| Deliveries empty, error | "No messages match these filters", "Remove a filter to see more."; with no filter "No messages yet"; "Deliveries didn’t load" with **Try again** |
| 100 messages shown | "Showing 100 messages. Use the filters to find others." |
| Last answer: 404 | "VMMS can’t receive this yet" |
| Last answer: 401, 403 | "VMMS didn’t let VRMS in" |
| Last answer: other 4xx | "VMMS refused this change" |
| Last answer: 5xx, timeout or no answer | "VMMS is not answering" (BMS the same way) |
| Last answer: email, phone | "The email didn’t go out", "The notification didn’t go out" |
| Last answer: sent, or not tried yet | empty |
| Failed, with a ticket | "Later VMMS messages for this ticket wait until this one is sent or dismissed." |
| Failed, no ticket | "It stays here until it is sent or dismissed." |
| Held back | "Waiting behind a failed message", "It goes out once the earlier one is sent or dismissed." |
| Still retrying (3 tries or more) | the last answer, then "VRMS keeps trying for up to 24 hours. Next try at 14:28." For 401 and 403 add "A grant is probably missing in the sign in service." |
| Delivery facts | Truck, Ticket (or Referral), Created, Last try, Tries ("1 since the retry by hand"), Answer, Dismissed; then "What it carried", closed at first |
| Actions | **Retry now** (**Retry** in the row), **Dismiss**; then "Why dismiss it?", **Keep it**, **Dismiss message** |
| Action results | "Sending again", "Message dismissed", "Say why, in at least 5 characters" |

### Security

- All four routes need `audit.view`. With `garages.all` it shows every ticket's changes, as today; without it, only the caller's garages and no rows about no ticket (spec 0046).
- Cost hiding happens in SQL, before counting and paging, so a hidden row can't be guessed from the count or the search.
- Free text people typed (reasons, remarks) shows as written, as today.
- Filter text is only ever a bound value. CSV cells pass the formula guard.

### Critical test scenarios

Unit tests run with jest. Database tests follow `flags.db.spec.ts` (a throwaway database from `AI_JOBS_DB_URL`).

- Words: every `AuditAction` has a title, every summary row above has a case ("Moved", and Added, Removed or both for garages), hidden names never appear, and an unknown action and field still read well. **AC-3**, **AC-4**, **AC-12**
- Runs (database): 9 ticks are one row with count 9; tick, photo, tick gives two rows; two mechanics give two runs; a status move splits a run; midnight in Manila splits a run; one checklist save of 40 changes gives at most 4 rows; documents never group; page 2 repeats and skips nothing. **AC-2**, **AC-3**
- Filters (database): plate without its space; `%` in the search is a plain character; two people plus BMS; `SYSTEM` leaves out VMMS and BMS; each field group; has a reason and none; an unknown change finds nothing; `garageId` keeps a `PERSON_GARAGES_CHANGED` row that adds or removes it (by id, and by name on an old row) and drops every other row with no ticket; a limited caller never gets a row with no ticket, even with no `garageId`; a garage outside the caller's finds nothing. **AC-5** to **AC-9**, **AC-26** to **AC-28**
- Costs (database): without the right, the list, total, `q` on a cost reason, `field=cost`, `change=COSTS`, detail (404), nearby and the file hold no cost or document row; `hiddenSql` and `hiddenAuditEvents` agree. **AC-16**
- Routes: no `audit.view` is 403 on all four; `audit.view` without `reports.export` is 403 on export; a delivery payload has no amount without the cost right. **AC-15** to **AC-17**
- Export: one line per stored row; a reason starting with `=` is guarded; one `AUDIT_EXPORTED` row for a good, a too large and an aborted export; no person's name in its `filters`. **AC-15**
- Deliveries: section order across pages; `waitingBehind` for the same line, for `waits_for_id`, and false behind a pending row; plates for a referral and a register request; `garageId` keeps only rows on that garage's tickets; no `garages.all` is 403. **AC-18**, **AC-19**, **AC-27**, **AC-28**
- Detail (database): `movedFrom` is the newest move after two moves, null on a ticket never moved, and set even when the move row is outside the filters; `about` on both garage rows. **AC-12**, **AC-29**
- Trigger (database): erasure rewrites a row with no ticket; a plain UPDATE, a DELETE and a TRUNCATE still fail. **AC-24**
- Web (Vitest, pure): address round trip, default left out, old delivery links, whole category and Worth checking in `change`, Manila dates, chip text, last answer wording, no garage in the address, an old `garageId` link taken over by the picker. **AC-6**, **AC-8**, **AC-10**, **AC-11**, **AC-21**

## Build plan

Facade first (the UI refresh rule): the page is built on a typed fixture in its own branch, which merges only once it runs on the real routes. No fixture ships. Each task ends with lint, build and its own tests green.

**Milestone 1: the page on a fixture** (welinc-web-vrms, not merged yet)
1. The answer types in `lib/api/auditApi.ts` and `deliveriesApi.ts`, one fixture, and `lib/auditQuery.ts` with its tests (no garage in the address). Satisfies **AC-6**, **AC-10**, **AC-11**.
2. Page shell, tabs, toolbar, menus, chips and the Timeline table with `ValueText`; the garage from `useGaragePicker`, and the Truck cell by pick. Satisfies **AC-1** to **AC-10**, **AC-26** to **AC-28**.
3. The change panel: fields, run items, About, the moved note, What it means, On this ticket, Show only this, keys. Satisfies **AC-12** to **AC-14**, **AC-23**, **AC-29**.
4. Deliveries table and panel. Satisfies **AC-18** to **AC-20**.
5. Every state, then the phone rows, filter sheet and full screen panel. Satisfies **AC-21**, **AC-22**.

**Milestone 2: the reads** (welinc-backend-vrms)

6. The index migration, and a database test of the trigger fix that already shipped. Satisfies **AC-24**.
7. `AUDIT_EXPORTED`, `WORTH_CHECKING`, `personGarageIds` and `audit-words.ts` with unit tests. Satisfies **AC-3**, **AC-4**, **AC-8**, **AC-27**.
8. `audit-log-sql.ts`, the DTO, and the list route with `total`, including the garage scope. Satisfies **AC-2**, **AC-3**, **AC-5** to **AC-9**, **AC-16**, **AC-17**, **AC-26** to **AC-28**.
9. The detail and choices routes, with `about` and `movedFrom`. Satisfies **AC-7**, **AC-8**, **AC-12** to **AC-14**, **AC-16**, **AC-29**.
10. The export. Satisfies **AC-15**, **AC-16**.
11. Deliveries: order, `truck`, `waitingBehind`, payload mask, `garageId`. Satisfies **AC-16**, **AC-18**, **AC-19**, **AC-27**.

**Milestone 3: connect** (welinc-web-vrms)

12. Swap the fixture for the routes, with late answer handling, older pages, live deliveries, export and the rights. Satisfies **AC-2**, **AC-15** to **AC-17**, **AC-20**, **AC-21**.
13. Delete `AuditTimeline`, `AuditFilters`, `useAuditEvents`, `DeliveriesView`, `DeliverySheet` and the old chip code. Check that the ticket timeline still works. Satisfies **AC-25**.

**Milestone 4: clean up** (welinc-backend-vrms, after the web is live)

14. Remove the three old routes, `findAuditActors`, and the query fields nothing uses. Keep `findAuditEvents` as a service method: the ticket timeline calls it. Satisfies **AC-25**.

## Migration plan

**Strategy**: strangler (new routes beside the old ones, then switch, then remove).
**Phases**: backend milestone 2, then web milestones 1 and 3 together, then backend milestone 4.
**Rollback**: until the last phase, revert the web and the old page works again. The migration can stay.
**Risks**: web before backend gives a page of errors, so keep the order. While the old web still runs, its Deliveries tab only sees a new order and two extra fields.

## Consequences

**Positive**:
- One question ("who changed this truck, and why") takes one search.
- The garage works the same here as on every other list. The page stays an Admin tool (suite spec 0024).
- The screen and the file can't word a change differently.
- Deleting a person's account data works again for people who exported reports.

**Negative / tradeoffs**:
- The file can have more lines than the count on screen, because runs are unfolded.
- Wording lives in two places for now: here on the server, and in `auditEvents.ts` for the ticket timeline.
- The garage shown is the ticket's garage today. A moved ticket's older rows show its new garage, so the panel says so (AC-29).
- A link doesn't carry the garage: the person who opens it sees their own pick.
- A very long custom date range counts more slowly, since every busy row checks its neighbours.

**Neutral**:
- The Timeline doesn't refresh by itself, as today. Deliveries does.
- Replaces spec 0021's filter chips on this page and spec 0029 AC-22's side sheet. The scope's `catalog` route becomes part of `choices`.

## Follow-up

- [ ] `/sync` after the build: the audit lines in the web and backend `AGENTS.md`.
- [ ] Move the ticket timeline to the server wording when it is next redesigned.
