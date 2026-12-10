# 0023. Readable small text, readable dates, red "needs you" counts

**Date**: 2026-12-06
**Status**: Accepted
**Amends**: suite spec [0022](0022-style-refresh-plex.md) (*Type scale*, *Numbers, dates and money*, *Color use*) and through it [0016](0016-design-direction-refresh/index.md). Everything in 0022 not named here stays.
**Updated**: 2026-12-10, rule 5 added (day words for near dates in forms, from the VRMS New ticket board).
**Repos**: workspace (`design.md`, `docs/context/vrms/design.md`, `scripts/check-design-tokens.mjs` if a token value moves), `welinc-web-portal`, `welinc-web-vrms`
**Design source**: board `TEXT-SIZE` (today beside 13px and the darker grey) and the guide page boards `GUIDE-R4-Overview` and `GUIDE-R4-Usage` (readable dates, red sidebar counts), in `/Users/sam/Documents/welinc-worktrees/design/boards/`, picked on 2026-12-06.

## Summary

Three suite rules change after the knowledge base QA. The smallest text goes from 12px to 13px and the muted grey gets darker, because IBM Plex Sans has short lowercase letters and its 12px captions read too small. Dates on screen go back to words ("Nov 30, 2026") instead of ISO (`2026-11-30`), which stays for exports and file names. Counts that wait on you turn red instead of gold.

## Context

- **Small text.** 0022 set `text-caption` and `text-label` at 12px in `muted-foreground` `#5b6779`. Plex's x-height is lower than Inter's, so at 12px captions, table heads and meta lines read smaller than the same size did in Inter. The `TEXT-SIZE` board shows the same rows at 12px `#5b6779` (5.7:1 on white) and at 13px `#475569` (7.6:1).
- **Dates.** 0022 moved every date to `2026-10-14`. On the guide page QA the ISO form read as technical in headers and sentences ("Yearly check was due 2026-11-30"). Published design system guidance agrees: GitLab's Pajamas shows localized absolute dates in the UI, Atlassian prefers the medium form ("Dec 6, 2026") and warns against numeric dates in the UI, and keeps ISO for storage, sorting and import or export.
- **Counts.** 0022 made gold mean "needs you" (sidebar counts, the StatCard "Needs you" tag, waiting items). In review the gold bubble read as a warning colour, not as "act on this". Red count badges are the common pattern for "items waiting on you".

## Decision

1. **Nothing smaller than 13px for reading text.** `--text-caption` becomes 13px (line height 1.4, weight 500). `text-label` becomes 13 / 1.4 / 500. `--text-small` (13px) is unchanged, so caption and small merge in size and differ only in weight. Pills follow it too: 13px / 600 on their tint (height stays 24px). Chart ticks go to 13px. No exceptions.
2. **Darker muted grey.** `muted-foreground` becomes `#475569` (the value `muted-strong` has today). `muted-strong` becomes `#334155`. On the navy sidebar the muted white moves from `#aab0dc` to `#c3c8ea`.
3. **Readable dates on screen.** Dates people read show `Nov 30, 2026`; in tight table cells and lists, `Nov 30` when the year is the current year (Asia/Manila), else `Nov 30, 2025`. Times stay 24 hour (`Nov 30, 2026 10:25`). Day and month headings keep their words ("Today", "Mon, Oct 18", "October 2026"). ISO `2026-11-30` stays for CSV and other exports, file names and anything machine read. Time zone stays `Asia/Manila`.
4. **Red "needs you" counts.** The sidebar count bubble and its collapsed dot when hot, the StatCard "Needs you" tag, tab counts (Knowledge base Suggestions), repair view chip counts and the phone tab bar dot use solid `destructive` (`#b42318`) with white text. Gold stays for non-count marks only (the logo tile, "Unlocked", "Transfer requested", the meter's hot bar). 0022's line "Gold only means needs you" becomes "Red counts mean needs you; gold is a quiet accent, never a count".

5. **Day words for near dates in forms (amendment, 2026-12-10).** In forms, side panels and due lines, a date within six days of today (Asia/Manila) reads as day words with the time: `Today 17:40`, `Tomorrow 09:40`, `Yesterday 16:10`, `Sun, Dec 13 09:40`. Further dates use rule 3 (`Dec 24 09:40`, the year when not the current one). Tables and lists keep rule 3 (`Dec 13 10:25`) so a date column stays one length. Picked on the VRMS New ticket board (round 8): a due date read as "Tomorrow 09:40" is understood at a glance, and a column of dates still lines up.

## Rationale

Bumping the size and the grey fixes the readability problem without another font change, and keeps the Plex pick. Words for dates are what people say and what the published design systems recommend for interfaces; ISO keeps its real strengths (sorting, exports) where machines read it. Red makes a waiting count read as "act on this" at a glance.

## Rollout

1. Workspace: `design.md` (type scale rows for caption and label, the `muted-foreground` and `muted-strong` rows, sidebar muted white, the date rule, the colour use rule) and `docs/context/vrms/design.md` (hot counts). Mark 0022 amended by 0023.
2. Both apps' `src/index.css`: the token values above. `node scripts/check-design-tokens.mjs` passes.
3. VRMS `src/lib/utils/format.ts` and portal `src/lib/format.ts`: the date helpers return the readable form; export code keeps ISO through its own helper. Tests that pin `2026-10-14` strings change with them.
4. VRMS hot counts: already built on `feat/kb-library-qa` (commit `c93efa5`); the portal has no hot counts today.
5. Check one screen per app at 1440x900 after the change: pages that fit one screen still fit (13px may need a row trimmed).

## Consequences

- Small text is readable without zoom; contrast on muted text goes from 5.7:1 to 7.6:1.
- Pages get slightly less dense; one screen pages may need small trims.
- Dates read naturally in headers and sentences; table columns of dates no longer sort by eye, which the table's own sort covers.
- Tests and seeds that assert ISO strings on screen change.
