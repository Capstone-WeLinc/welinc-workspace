# Rationale

## Context

VRMS already has first time help (spec vrms/0054). The team asked for the same in BMS. "Guide note" is not a VRMS term; the closest things are VRMS's Getting started dialog and its About this page tips. The requester chose both (2026-12-21), for Admin, Operations and Customer Service pages.

## Options considered

1. **Tips only, remembered in the browser.** No backend, smallest change. But it forgets on another computer or after clearing the browser, and it is not "the same approach as VRMS".
2. **Tips plus Getting started, stored per person in the backend (chosen).** Same behaviour as VRMS and it follows the person. Costs one small table and two routes.
3. **A tour library with highlights.** More guidance, but VRMS deliberately avoided it (calm UI), and it adds a dependency.

## Decisions

- **Booking service holds the table.** It already stores each person's notification settings (0077), so per person web settings stay in one place. The gateway sends `/help` there.
- **Role instead of permission keys.** VRMS picks steps by permission keys. BMS has three fixed web roles, so steps and tip wording are picked by role.
- **The page is found from the address.** The page header reads the pathname to know which tip applies, so no page needed an edit and a new page only needs a line in `helpContent.ts`.
- **Ids are a fixed list on both sides.** The server refuses unknown ids so the table stays small (at most 11 steps and 12 tips). The two lists have to be kept equal by hand: each repo is built alone in CI, so no test can compare them. Change both together.
- **Failure stays quiet.** A broken help call must never get in the way of booking work.
- **Required helpers shows 1.** Scheduling already treats a missing count as 1; showing 0 in the details window contradicted it. The fix is in how the window reads the number, so nothing in the database changes and a truck that really needs more is unaffected.
