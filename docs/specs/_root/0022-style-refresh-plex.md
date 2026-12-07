# 0022. Style refresh: IBM Plex Sans, Soft square pills, plain text plates

**Date**: 2026-12-06
**Status**: Accepted, amended by [0023](0023-readable-small-text-dates-red-counts.md) (*Type scale*, *Numbers, dates and money*, *Color use*)
**Amends**: suite spec [0016](0016-design-direction-refresh/index.md) (*Typography*, *Status pills*, *Shape and surfaces*, PlateChip, StatCard). Everything in 0016 not named here stays.
**Repos**: workspace (`design.md`, `docs/context/vrms/design.md`, `scripts/check-design-tokens.mjs` if a token is added), `welinc-web-portal`, `welinc-web-vrms`
**Design source**: `/Users/sam/Documents/welinc-worktrees/design/STYLE-2026-12.md` (the style sheet) and its reference board `boards/GUIDE-R2-A-HeaderBand.dc.html`, picked on 2026-12-06. The sheet is the source of every value below; where this spec and the sheet disagree, this spec wins.

## Summary

The guide page round settled a calmer look for the suite: IBM Plex Sans instead of Inter, flat square cornered status pills without a ring, truck plates as plain text instead of a boxed chip, sentence case labels, and cards with a thin border instead of a shadow. This spec turns those picks into suite rules in `design.md` and ships them to both the portal and VRMS in one sweep, so no page shows two styles. It also makes dates and money consistent: dates show `2026-10-14` and `10:25` in Manila time (only day headings keep words like "Today"), and every amount shows centavos (`₱7,670.00`). Mono is now only for money and ticket or job codes.

## Context

Spec 0016 gave the suite its "Control room" look in November. Since then every VRMS page has been redesigned on boards, and the redesign rounds kept running into the same frictions: Inter and Plex Mono side by side made tables look busy, every number in mono read like code, the uppercase tracked labels shouted over the data, the ringed round pills competed with the content, and the boxed plate chip added a frame to every row. The picks of 2026-12-06 (font round 2, the pill board, the plate board and guide board A) answered each of these.

The picks only exist on the boards. The live portal and VRMS still use Inter, `rounded-full` ringed pills in `badge.tsx`, `PlateChip` in 14 VRMS files, an 11px uppercase `text-label`, `shadow-card` with a drop shadow and 14px card corners. VRMS also prints dates as "Oct 22, 2026" and money as whole pesos through its shared helpers, which already break 0016's own number rule.

`design.md` and both apps' `src/index.css` are shared suite files: the portal follows the same rules, and `scripts/check-design-tokens.mjs` fails CI when a color token differs between `design.md` and either app. Teammates are building the knowledge base pages right now; the sooner the tokens land, the less they rework. The integration defense is on 2026-12-11.

## Options considered

### Option 1: One sweep, both apps

Change `design.md`, both `index.css` files, the fonts, `badge.tsx` and every `PlateChip` use at once, in the portal and VRMS together.

**Pros**:
- Both apps look the same before the integration defense; no page mixes styles.
- Pages being redesigned build straight on the final tokens.

**Cons**:
- About a day of work, touching many files in two repos at once; a visual mistake shows everywhere.

### Option 2: Tokens now, plates per page

Change the global tokens now, but replace `PlateChip` only as each page gets its redesign.

**Pros**:
- Less work up front.

**Cons**:
- Plates look different from page to page until the last redesign lands.

### Option 3: Only with each redesign

Apply the style page by page as redesigns ship.

**Pros**:
- No big sweep.

**Cons**:
- Old and new styles sit side by side for days; the font and the pill shape are global tokens and can't really be split per page.

## Decision

**Chosen option**: Option 1: One sweep, both apps.

The style sheet's picks become the suite standard in `design.md`, and one migration (one branch per repo) applies them to the portal and VRMS together.

**Implementation skills**: `tailwind-4-docs` (Tailwind v4 `@theme` and `@utility`, `.claude/skills/tailwind-4-docs/`) · `shadcn` (`badge.tsx` variants, `.claude/skills/shadcn/`)

## Rationale

The font, the pill shape, the label style and the card edge all live in tokens and utilities that every page reads, so they change everywhere the moment `index.css` changes; staging them per page is not really possible, only the plate swap is. Doing the plate swap in the same sweep costs little (one small component, 14 call sites) and avoids two plate styles on screen during the defense week. Because the portal shares `design.md` and the token checker, changing one app without the other would fail CI or leave the suite inconsistent, so both go together.

Dates and money ride along because they share the same helpers (`src/lib/utils/format.ts` in VRMS), so the fix is a few functions, not a page sweep. Dates get the ISO form everywhere because it sorts and lines up by eye and reads the same in a table and a sentence; only day and month headings keep friendly words ("Today", "Mon, Oct 18") because a timeline heading reads better that way. VRMS takes the portal's Asia/Manila zone so a date never depends on the viewer's machine. Amounts show centavos so a ticket total matches its parts and labor lines; chart axes and the single headline number may round, where readability matters more than the last centavo.

## Standard definition

### Fonts
- **UI font: IBM Plex Sans**, weights 400, 500, 600, 700, self hosted with `@fontsource/ibm-plex-sans` (latin and latin-ext subsets, the peso sign is in latin-ext), `font-display: swap`. `--font-sans: 'IBM Plex Sans', system-ui, sans-serif`. In both apps: delete `src/fonts.css` (the hand written Inter `@font-face`) and its import in `main.tsx`, add the Plex Sans imports (`latin-400.css` to `latin-700.css` and the same four for `latin-ext`) beside the Plex Mono ones in `main.tsx`, and remove `@fontsource-variable/inter` from `package.json`. Plex Sans has no 800: every `font-extrabold` and every 800 weight token (`text-hero`, `text-tile-code`, the `NotFound` and `SceneBand` display text) becomes 700.
- **Mono: IBM Plex Mono** 500 and 600 (unchanged package), used for **money and ticket or job codes only** (`REP-20250804-7KQ2`, `JO-…`). Everything else that was mono (plates, dates, times, counts, percentages, versions, step numbers, StatCard and headline numbers, sidebar counts) moves to the sans with `tabular-nums`.

### Type scale (replaces 0016's table rows named here; others unchanged)
| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `text-title` | 24 / 1.2 at every width, tracking -0.02em | 600 | Page or object title. No subtitle under it on work pages; settings pages may keep one. |
| `text-heading` | 16 / 1.3 | 600 | Section and card headings ("Steps", "Typical parts") |
| `text-subheading` | 16 / 1.3 | 600 | Kept as an alias of `text-heading` for now (see Follow-up) |
| `text-small` | 13 / 1.4 | 400 (500 for the main cell) | Dense table text |
| `text-label` | 12 / 1.4, sentence case, no tracking | 500, `muted-foreground` | Table heads, form labels, stat captions, sidebar section labels (in the sidebar's muted white there) |
| `text-stat` (new) | 30 / 1 | 600, sans, `tabular-nums` | StatCard numbers |
| `text-headline` (new) | 36 / 1, tracking -0.025em | 600, sans, `tabular-nums` | The one headline number on a page (for example 78%) |
| `text-group` | 16 / 1.4 | 600 | Unchanged (group headers inside a card) |
| `text-display` | 32 / 1.15 | 700 | Kept for the portal brand surfaces only (`SceneBand`, `NotFound`); no work page uses it |
- Exact token edits in both `index.css` files: `text-title` utility (drop the 28px responsive branch, weight 600, letter spacing -0.02em), `--text-heading` and `--text-subheading` (16 / 1.3 / 600), `--text-small` line height 1.4, `text-label` utility (12 / 1.4 / 500, no `text-transform`, no letter spacing, color `muted-foreground`), new `--text-stat` and `--text-headline` theme values with their weights and tracking. `--text-body`, `--text-caption` (500) and `--text-group` stay. Pills reach 600 through the badge class, not the token.
- Who uses which number size: `StatCard`, `KpiCard` (`shared/KpiCard.tsx`), `ChartPrimitives` and the `ChiefDashboard` numbers move from `font-mono text-display` to `text-stat`; `text-headline` is only for a page's one headline number (the guide page's fixed first time rate, the Analytics pick). StatCard keeps `hover:shadow-pop` (it lifts on hover over the edge only card).
- Weights: 600 for titles, headings and buttons; 500 for labels, captions and row names; 400 body.
- **Sentence case everywhere**, headings and buttons included ("Compare with current"). No uppercase text and no wide letter spacing on work pages: remove the `uppercase` class, `tracking-wide`, `tracking-wider` and `tracking-widest` (16 `uppercase` uses in each app), the `text-transform: uppercase` rules in the legacy CSS blocks (`welinc-web-vrms/src/index.css` around lines 401, 595, 934, 1044), and inline uppercase table heads (`ReportsTab.tsx`, `VehiclesTab.tsx`). `tracking-tight` and the tracking built into `text-title` and `text-headline` stay. The keyboard shortcut hints in `dropdown-menu.tsx` and `command.tsx` keep `tracking-widest` (they show key names).
- **Nothing smaller than 12px**: chart ticks (`analytics/utils.ts` `axisTick`, `IssueFrequencyChart.tsx`) go from 11 to 12 and get `fontVariantNumeric: 'tabular-nums'`; inline rem font sizes (`AiInsightsTab.tsx`, `OverviewTab.tsx`) become type tokens. Chart numbers in `font-mono` move to the sans with `tabular-nums`.
- Drop a label when the value explains itself.

### Status pills: Soft square
- Shape: radius 6px through a new radius token `--radius-pill: 6px` in `@theme` beside the other `--radius-*` values (`rounded-pill`, so the arbitrary value ban holds), height 24px (`h-6 px-2`, replacing `py-0.5`), `text-caption` at 600, line height 1.3, `whitespace-nowrap`.
- A flat tint with colored text. **No ring, no border, no dot, no icon.** Every `ring-1 ring-current/20 ring-inset` and `border-transparent` leaves **both** `badge.tsx` (both apps) and VRMS's `BadgePill.tsx`, which adds its own ring today.
- `badge.tsx` variants (identical in both apps): `default`, `secondary`, `success`, `warning` and `destructive` become Soft square tints (`info-bg`/`primary`, the neutral pill tint/`muted-strong`, `success-bg`/`success`, `warning-bg`/`warning`, `error-bg`/`error`). `outline` keeps its 1px `border` (it marks a chip, not a status); `ghost` and `link` are unchanged. `[&>svg]:size-3` stays for the few non status badges with an icon; status and priority pills never pass one.
- Every other pill shaped chip follows the same shape: the gold "Needs you" tag in `stat-card.tsx` (both apps, from `rounded-full` to `rounded-pill`), `FromVmmsChip`, `TruckRemovedChip`, `MechanicProblemBadge`, `DeliveryStatusBadge` and `RecurringIssueChip` in VRMS, and the portal's people badges (`pages/admin/people/Badges.tsx`), which are rebuilt on `badge.tsx` variants in sentence case (no `uppercase`, no `tracking-wide`, no border only variant: pending deletion uses `warning`, Temporary uses `secondary`). `RoleChip` stays as it is (`rounded-md`, a role, not a status).
- Each system still owns its status colors. VRMS's values, set on the existing tokens `--status-<group>-bg` and `--status-<group>-fg` in `welinc-web-vrms/src/index.css` and listed in `docs/context/vrms/design.md` (not in the suite color table, so the checker does not read them):

| Group | Tokens | Background | Text |
|---|---|---|---|
| Waiting | `--status-pending-bg` / `-fg` | `#fdf0d5` | `#8a3b0c` |
| Working | `--status-in-progress-bg` / `-fg` | `#eceefa` | `#1a1f6e` |
| Needs sign off | `--status-for-verification-bg` / `-fg` | `#f1edfd` | `#5b21b6` |
| Finished | `--status-completed-bg` / `-fg` | `#e3f5ec` | `#05603a` |
| Stopped | `--status-cancelled-bg` / `-fg` | `#f1f3f6` | `#475569` |

  `--warning-text` aliases `--status-pending-fg`, and the `--status-*` chart aliases follow the text colors, so warning text and status charts shift with these values. That is intended: a status looks the same in a pill, a chart and a warning.
- **"Came back"** is the repeat repair flag from VRMS spec 0044 (a ticket linked as a repeat of an earlier fix; today's `RecurringIssueChip`). It uses the existing `error-bg` and `error` tokens, no new token. It is a flag pill beside the status, not a ticket status.
- Priority (`priorityStyles.ts`): **Critical** solid `destructive` (`#b42318`) with `destructive-foreground`; **High** a new token `priority-high-bg` `#faefc8` with `highlight-foreground` (`#0f1445`) text; **Medium and Low** a new token `pill-neutral-bg` `#f1f3f6` with `muted-strong` text. `pill-neutral-bg` is also the `secondary` badge and Stopped tint. Both new tokens are suite color tokens (rows in `design.md`'s color table and in both `index.css` files); components never write the hex (the raw color lint holds).
- The portal has no status color table of its own: its people badges use the shared `badge.tsx` tints above.
- Filters never use the pill shape: search, dropdowns (with custom dates) and at most one segmented control of 2 to 4 options.

### Plates: plain text
- **`PlateChip` is removed** from VRMS (14 files) and from `design.md`. The portal shows no plates today, so it has nothing to swap. A new `PlateText` component (`welinc-web-vrms/src/components/shared/PlateText.tsx`) renders the plate as plain text: the sans at 13px, 600, tracking 0.01em, `tabular-nums`, `foreground`, `translate="no"` (kept from the old chip). It renders `plate.toUpperCase()` so lowercase input still reads as a plate, with no CSS transform. No border, no box, no background. Make and model sit beside it in `muted-foreground` ("NCV 3390  Isuzu Elf NKR"). `TeamSection.tsx`'s `uppercase font-mono` plate also moves to `PlateText`.
- `rounded-sm` is no longer reserved.

### Numbers, dates and money
- **Money**: always 2 decimals (`₱7,670.00`), in Plex Mono 500 (13px in tables). The only exceptions are chart axes and the one headline number, which may round (`₱1.2M` on an axis, `₱84,310` as a headline).
- **Dates**: tables, detail fields, pills, tooltips, sentences and CSV exports show `2026-10-14`; times are 24 hour `10:25`; together `2026-10-14 10:25` ("returned 2026-10-22", due "2026-11-04 15:00"). Only day and month headings keep words: "Today", "Yesterday", "Mon, Oct 18" (plus the year outside the current year), "October 2026". Relative words ("2 days late", "3 h ago") may sit beside a date, never replace it in a table; when `formatRelativeTime` falls back to a date, it shows `2026-10-14`.
- **Time zone**: VRMS shows every date and time in `Asia/Manila`, as the portal already does (`welinc-web-portal/src/lib/format.ts`: `en-CA` for the date, `en-GB` with `hourCycle: 'h23'` for the time). `dayKey` and `monthKey` (grouping) use the same zone, so a ticket closed at 23:30 Manila time groups under that day on any machine.
- **Money**: in `src/lib/utils/format.ts`, `formatPeso` returns 2 decimals (`₱7,670.00`); `formatPesoExact` folds into it (its 19 callers repoint, then it is deleted); a new `formatPesoCompact` returns whole pesos or a short form (`₱84,310`, `₱1.2M`) and is used only by chart axes and the headline number. Each of `formatPeso`'s 24 callers that is an axis or a headline moves to `formatPesoCompact`.
- **Dates in code**: `formatShortDate` returns `2026-10-14`, `formatClockTime` `10:25`, `formatDateTime` and `formatDate` `2026-10-14 10:25`; `due.ts` (`dueDate`, `dueDateTime`) follows them. `formatDayHeading` and `formatMonthHeading` keep their wording (in Manila time). Other code that formats dates itself moves to these helpers: `knowledge-base/lib/entryFormat.ts`, `activityFormat.ts`, `photoCaption.ts`, `expedite.ts`, `audit-logs/lib/auditEvents.ts`, `analytics/utils.ts`, `analytics/export.ts` (CSV), the `SessionToast` files in both apps, `VehiclesSection` and `ReferralSheet`. Tests that pin the old strings change with them: `due.test.ts`, `expedite.test.ts`, `photoCaption.test.ts`, `photoUpload.test.ts`, `auditEvents.test.ts` and both apps' `SessionToast` tests.

### Surfaces
- `background` (page canvas) becomes `#f6f7f9`.
- Cards: white, a 1px `#e7eaf0` edge, **12px radius (`rounded-xl`)**, **no drop shadow**. The `shadow-card` utility keeps its name and becomes the edge only: `--shadow-card: 0 0 0 1px var(--card-edge)` inside `@theme inline` (so the `var()` resolves at runtime), with a new color token `card-edge` `#e7eaf0` (a row in `design.md`'s color table, so the checker reads it). On the portal's navy sign in (`signin-dark`), `card-edge` is `rgba(255, 255, 255, 0.12)`. The `border border-transparent` under it stays for Windows high contrast. The legacy `.card` class in `welinc-web-vrms/src/index.css` uses the same edge and no `--card-shadow`. Cards and tables move from `rounded-2xl` to `rounded-xl` (29 sites in VRMS, 18 in the portal); dialogs and sheets stay `rounded-3xl`.
- Fewer boxes: one card per real object; related side lists share one card with 1px `divider` lines; filters sit on the page background, not in a card.
- Pages fit one laptop screen (1440x900) with no page scroll where the page allows; panels side by side have equal heights.

### Color use (confirms 0016, now written as rules)
- Navy for primary buttons, links, the active tab underline and the current item. Gold only means "needs you" (sidebar counts, waiting items), never a chart line or decoration. Status tints only on pills and status charts; other charts use navy shades. Safety notes are one `warning-bg` line with a red shield icon and "More". The orange and blue livery colors appear only on drawn vehicles. One headline stat per page, breakdowns behind a tab or "details".

### Canonical pattern
```tsx
// badge.tsx base and one status variant
"inline-flex h-6 w-fit shrink-0 items-center rounded-pill px-2 text-caption leading-[1.3] font-semibold whitespace-nowrap"
pending: "bg-status-pending-bg text-status-pending-fg" // no ring, no dot

// a truck in a row
<PlateText plate="NCV 3390" /> <span className="text-muted-foreground">Isuzu Elf NKR</span>

// money and a date in a table cell
<td className="font-mono">{formatPeso(7670)}</td>          // ₱7,670.00
<td className="tabular-nums">{formatShortDate(closedAt)}</td> // 2026-10-14
```

### Replaces
- Inter (`@fontsource-variable/inter`) as the UI font.
- Mono for plates, dates, counts and stat numbers.
- `rounded-full` ringed pills (`ring-1 ring-current/20 ring-inset`).
- `PlateChip` and every boxed plate.
- Uppercase tracked `text-label` and any other `uppercase` text.
- `shadow-card` with a drop shadow; 14px cards.
- "Oct 22, 2026", "10:42 AM" and whole peso amounts in tables and fields.
- 28px 700 page titles; 32px mono StatCard numbers.

### Enforcement
- `scripts/check-design-tokens.mjs` (CI) checks the color token table, including the new `card-edge`, `priority-high-bg`, `pill-neutral-bg` and the changed `background`, against both `index.css` files. It reads color rows only; the font, radius and type tokens are checked by review.
- Each app's lint (`SWEEP_CLASSES` in `eslint.config.js`): add the classes `uppercase`, `tracking-wide`, `tracking-wider` and `tracking-widest` (with the two shortcut hint files allowed), and reword the old size message for the new scale. This catches class names only; CSS rules, inline styles and `toUpperCase()` are covered by the sweep and by review.
- `badge.tsx` and `BadgePill.tsx` carry no ring classes, and status and priority colors live only in their variants and `priorityStyles.ts`.
- `PlateChip.tsx` is deleted, so a stale import fails the build.
- Review convention for the rest (sentence case, mono only for money and codes, one headline stat, nothing under 12px).

### Rollout
A single migration, one branch per repo (`feat/style-refresh-plex`), from `development`:
1. Workspace: update `design.md` (Typography, numbers, radius map, shadows, PlateChip removed, the color use rules) and `docs/context/vrms/design.md` (status and priority colors, plate section rewritten for `PlateText`, the `font-mono` mentions of plates and IDs). Mark spec 0016 amended by 0022.
2. Both apps: fonts (`fonts.css` deleted, Plex Sans imports, Inter removed), `--font-sans`, the exact type token edits, `--radius-pill`, `card-edge` (plus its `signin-dark` value), `priority-high-bg`, `pill-neutral-bg`, `background`, `shadow-card`, the legacy `.card`, and the lint list. `design.md` and both `index.css` files change in the same pull request set so the token checker stays green.
3. Both apps: `badge.tsx`, `BadgePill.tsx`, `priorityStyles.ts` and the other pill shaped chips (listed under Status pills) to Soft square; VRMS status and priority colors; the portal's people badges rebuilt on `badge.tsx`.
4. VRMS: `PlateText` replaces `PlateChip` in all 14 files and `TeamSection.tsx` (the portal shows no plates).
5. Both apps: remove `uppercase` and tracking classes; move non money, non code `font-mono` uses to `tabular-nums` (about 53 uses in 36 VRMS files, 31 in 22 portal files); cards and tables to `rounded-xl`; StatCard to `text-stat`.
6. VRMS: the date, time zone and money helpers (`format.ts`, `due.ts`), the other date formatting files and pinned tests listed under Numbers, `formatPesoCompact` on chart axes and headline numbers; chart ticks to 12px.
7. Checks: `node scripts/check-design-tokens.mjs`, lint, typecheck and `build:local` in both apps; one Playwright pass over the portal launcher, sign in and Suite management, and VRMS dashboard, ticket list, ticket page and knowledge base (snapshot first, a screenshot only where the look must be judged).

The two app branches merge together (portal first, then VRMS) so staging never shows one app restyled and the other not.

### Exceptions
- **Portal brand surfaces** (the sign in `AuthSplit`, the launcher `LauncherTiles`, `LauncherFrame` and `LaunchCover`, `SceneBand`, `NotFound`) are exempt from the no uppercase, no tracking and mono only for money rules: their eyebrows ("Step 1 of 3", "EST. 2018"), tile codes and taglines keep their uppercase, tracking and mono as on their locked boards. They switch to Plex Sans, and their 800 weights become 700. `text-hero`, `text-tile-code` and `text-tile-name` keep their sizes and tracking. The portal's work pages (Suite management: `ActivityList`, `PeopleFilter`, people badges) follow the full standard.
- Ticket and job codes and money stay mono.
- `welinc-mobile-vrms_vmms` (the phone app) is not part of this sweep; it follows its own phone design rules.
- VMMS and BMS web apps are not touched (their groups own them).

## Consequences

**Positive**:
- One calmer, consistent look across the portal and VRMS for the defense, matching the locked boards.
- Tables read faster: one font, aligned numbers, ISO dates that sort by eye, totals that match their lines.
- Future pages start from the final tokens; no second restyle.

**Negative / tradeoffs**:
- A wide diff in two repos at once; a mistake in a token shows on every page until fixed.
- `text-heading` and `text-subheading` become the same size for now, which leaves a redundant token until the follow up folds them.
- Tests and seeds that assert "Oct 22, 2026" or whole peso strings must be updated.
- The phone app keeps its current style for now, so web and phone differ slightly in pills and plates.

**Neutral**:
- `rounded-sm` is free again; nothing uses it after the sweep.
- The checker learns one new token (`card-edge`).

## Follow-up

- [ ] Fold `text-subheading` into `text-heading` (rename the uses, then ban `text-subheading` in lint).
- [ ] Decide whether the phone app adopts Plex, Soft square pills and plain text plates (its own spec).
- [ ] A suite scope row for this sweep in `docs/scope/_root/` (the lead adds it).
