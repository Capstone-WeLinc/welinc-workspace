# VRMS design rules

VRMS specific design rules for `welinc-web-vrms`, on top of the suite design direction in the root [design.md](../../../design.md). Where the two disagree for a VRMS screen, this file wins. Token values live in `welinc-web-vrms/src/index.css`.

## Who it is for

Mechanics work from a phone on the garage floor; Admin and office staff work on laptops. Mechanic screens are designed at 375px wide first, Admin screens at 1280px first. On phones the sidebar becomes a bottom tab bar for mechanics and a sheet menu for Admin.

## Hot counts

The suite's red "needs you" mark (solid `destructive`, white text) goes only on these counts (never on a count of 0):

| Count | Hot for |
|---|---|
| Tickets waiting for sign off (`FOR_VERIFICATION`) | Admin, Chief mechanic |
| Tickets sent back to me | Mechanic |
| Fix library suggestions to review | Roles that can edit the fix library |

## Ticket status colors

Every status pill follows the suite Soft square shape (`BadgePill`, suite spec 0022): flat tint, no ring, no dot. Since the list redesign (2026-12-12) each of the nine ticket statuses has its own hue, so a row's stage reads at a glance; text is AA on its tint. The five original tokens keep their names and also color the other record types (vehicle, account and entry statuses).

| Ticket status | Tokens | Background / text |
|---|---|---|
| Open | `status-open-bg` / `-fg` | `#f1f3f6` / `#334155` |
| Assigned | `status-assigned-bg` / `-fg` | `#e2f3f5` / `#0e5761` |
| In progress | `status-in-progress-bg` / `-fg` | `#eceefa` / `#1a1f6e` |
| On hold | `status-on-hold-bg` / `-fg` | `#fcecf3` / `#9d1c5a` |
| Outsourced | `status-outsourced-bg` / `-fg` | `#f2ece5` / `#6b4423` |
| Pending approval | `status-pending-bg` / `-fg` | `#fdf0d5` / `#8a3b0c` |
| For verification | `status-for-verification-bg` / `-fg` (the one allowed extra hue: it marks "needs Admin") | `#f1edfd` / `#5b21b6` |
| Closed | `status-completed-bg` / `-fg` | `#e3f5ec` / `#05603a` |
| Cancelled | `status-cancelled-bg` / `-fg` (also any unknown value) | `#f1f3f6` / `#475569` |

`--warning-text` aliases `--status-pending-fg`, and the `--status-*` chart aliases follow the text colors. "Came back" (a ticket linked as a repeat of an earlier fix, `RecurringIssueChip`) is a flag pill beside the status in `error-bg` / `error`, not a ticket status.

**Charts that show statuses** (the dashboard pipeline, the analytics status breakdown) color each status with its group's text color (`--status-pending`, `--status-in-progress`, `--status-for-verification`, `--status-completed`, `--status-cancelled`), so a status looks the same in a pill and in a chart (the charts keep the five group colors: Open, Assigned, On hold and Outsourced have no chart color of their own). `chart-1` to `chart-5` are only for series that are not statuses (spend, counts, garages).

## Priority badges

Priority reads as plain words (amended 2026-12-12), so it never looks like a status: only Critical is a pill, solid `destructive` with `destructive-foreground`. High is `foreground` text in semibold; Medium and Low are `muted-foreground`. A priority alone on a page says "High priority"; in a column or beside a label it says "High". A priority picker is a suite `ChoiceChip`, with the priority color shown only as a small dot beside the label.

## Plates

`PlateText` (`src/components/shared/PlateText.tsx`) shows a truck's plate as plain text: the sans at 13px, 600, tracking 0.01em, `tabular-nums`, `foreground`, `translate="no"`, uppercased in code (no CSS transform). No border, box or background; make and model sit beside it in `muted-foreground` ("NCV 3390  Isuzu Elf NKR"). Used wherever a truck is named: list rows, phone cards, the ticket title, the dashboard lists and the vehicle picker. `PlateChip` is gone.

## Numbers

Mono is for money (always 2 decimals, `₱7,670.00`; chart axes and the one headline number may round) and ticket or job codes (`REP-…`, `JO-…`) only. Dates, times, counts, percentages and versions are the sans with `tabular-nums`. Dates show `Nov 30, 2026` (`Nov 30` in tight cells in the current year) and `10:25` in Asia/Manila time; ISO stays for exports and file names (suite spec 0023).

## Naming a ticket

People name a truck by its plate ("the Isuzu with NDG 5821"), not by its ticket ID. So the plate leads and the ID is metadata.

- **Order:** plate, then make and model, then the status pill. The ticket ID (`REP-20261030-5EBC`, in mono) goes on a smaller `muted-foreground` line below, with the garage.
- **Ticket title** on the detail page: the plate and the main issue; the ID sits alone under the title (the garage shows in Details, not the header).
- **IDs never break mid ID.** Use `whitespace-nowrap` on the ID, and let the line wrap before it.
- **One exception, the Users page person dialog (spec 0050):** its open ticket rows lead with the work (the first issue), then plate, make and model and the ID on the muted line below, because the dialog answers "what is this person doing". A ticket with no issue yet falls back to plate first. Every other ticket list keeps the plate first.

## List rows

- **Desktop table** (amended 2026-12-12): one line per ticket, columns Issue, Priority, Truck, Mechanic, the view's own columns, Garage when shown, Status, Due. The issue leads and takes the free width (it cuts off at one line), because it is what you decide on. Status sits right before Due and never beside Priority. The ticket ID is not a column (search finds it, the row menu copies it). Sortable headers show a quiet up and down chevron, an arrow on the sorted one.
- **Phone card:** line 1 plate and status pill, line 2 the issue (2 lines max), line 3 priority (plain words), mechanic and due date in `text-caption` `muted-foreground`, ID last. The card is a `divider` row inside the list, not a card inside a card.
- **Filters on phones:** search stays visible; the other filters fold into one "Filters" button with a count of active filters, so the first ticket shows in the first screen.

## Detail page order on phones

Below 768px, a ticket reads top to bottom in the order you decide: issues and what fixed them, then costs, then people, then details and activity. The primary action lives only in the fixed bottom bar on phones; the same button is not repeated in a card above it.

## Inside ticket cards

- Repeated items (issues on a ticket, cost lines, checklist steps) follow the suite rule: `divider` lines or a small heading, never a bordered box per item.
- Cancel ticket beside Verify and close follows the suite rule for destructive actions: in the `⋮` menu or a `destructive` button, never two filled buttons side by side.

## Tooling

- Confirm prompts go through the shared `confirm()` helper (an alert dialog centered at every size).
- `warning-text` stays a VRMS token beside the suite table.
