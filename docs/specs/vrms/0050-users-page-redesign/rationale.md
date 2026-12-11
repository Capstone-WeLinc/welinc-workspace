# 0050. Rationale

## Context

The Users page (scope row 14, spec 0006, then suite specs 0013 and 0014, specs 0040 and 0046) lists every VRMS person from VRMS's directory copy, with status tiles, single value filters, a Work column from feature 57, and a person dialog that stacks the account link, the garage fields and the open tickets with a button per row. Staging users found it better than rounds 1 and 2 of the redesign, so round 3 kept its list and look, and round 4 reworked the dialog. Round 4 was accepted as the design, to be fine tuned once built.

The board needs facts the backend does not send today: how many of a mechanic's tickets are overdue, what each ticket is about (only the plate and number are sent), the truck and due date, when the current job started, when the last job was done, when an office person was last around, and when an account went inactive. The page is Admin only (`team.manage`), small (tens of people), and the defense is close, so the change should stay on the routes that exist and avoid shared repo work where it can.

## Options considered

### Option 1: rebuild on today's routes with additive fields, VRMS local activity (chosen)

Add optional fields to the three routes the page already calls, stamp "last active" and "status changed" inside VRMS, and save Reassign all one ticket at a time through the assignment route.

**Pros**: no new route, no shared repo change, old web builds keep working, each ticket move keeps its own stale check, audit row and notifications.
**Cons**: "last active" is VRMS only; Reassign all can end half done; a small write per person per 10 minutes.

### Option 2: one new "person summary" route

`GET /vrms/people/:id/summary` returning everything the dialog needs, including last sign in read from welinc-auth.

**Pros**: one call per dialog.
**Cons**: duplicates what the open tickets route already returns; still needs the welinc-auth data for sign in; more surface to keep in step.

### Option 3: last sign in from welinc-auth

welinc-auth already stores `User.lastSignedInAt` (shown on the portal's People page), but only behind the portal Admin routes with step up. VRMS would need a new directory route (service token) or the field on the directory feed.

**Pros**: the real suite sign in time, the same number the portal shows.
**Cons**: a shared repo change with its own suite spec and PR; on the feed it would churn a change per sign in, off the feed VRMS's copy goes stale, and a lookup per dialog adds a service call; it says nothing about whether the person used VRMS.

### Option 4: Reassign all as one all or nothing route

`POST /vrms/mechanics/:id/reassign` with every pick in one transaction.

**Pros**: never half done.
**Cons**: one stale ticket blocks every other move; duplicates the status moves, audit and notifications the assignment route already runs; more backend work for a page used a few times a month.

## Rationale

Option 1 reuses everything that already works and adds only what the board shows. The routes are Admin only and small, so a few extra selects cost nothing.

For last active, VRMS local is recommended: it is what a VRMS Admin actually wants to know (is this clerk using VRMS), it covers the phone app because the phone calls the same API, and it needs no shared repo change this close to the defense. Option 3 stays the upgrade path if the suite sign in is wanted later; the label would then change from "Last active" to "Last signed in".

For Reassign all, the one by one save matches how mature tools handle bulk moves (as of my knowledge, Linear and Jira bulk edits report per item results rather than failing the whole batch), and it keeps each move on the route that owns the rules. Fleet tools such as Fleetio and Shopmonkey reassign work orders one at a time with no bulk step, so a per ticket suggestion list is ahead of them; it fits VRMS because a sick day can leave a mechanic with 6 to 9 open tickets.

Suggesting free mechanics first (before the ticket's garage) was the accepted pick: on a sick day the aim is to get work started, and the reason line shows when a pick is from another garage, so the Admin can switch it.

## Decisions confirmed after the draft (2026-12-11)

- **Last active, not last signed in**: recorded inside VRMS (Option 1), labelled "Last active". The welinc-auth sign in time (Option 3) stays the upgrade path.
- **Reassign all saves one ticket at a time**, with a result per row and a retry for the failed ones (Option 1 over Option 4).
- **A ticket row in the dialog opens the ticket in a new tab**, so the list and the dialog stay where they were.
- **Work first rows only in the person dialog**, plate first when a ticket has no issue yet; the exception is written into `docs/context/vrms/design.md` (Naming a ticket).
- **Deleted wording**: "Deleted *date* · can be restored in the portal", since a deleted account can still be restored during the grace period (the board's "Removed for good" was wrong).
- **Last job done** counts only the person's own moves to For verification; scanning every assigned ticket's history costs more than it adds.
- **Cross check** by a second model ran on the draft; its fixes are folded into `index.md` (see the note at the top of Requirements).

## References

- Board: `design/users/Users-R4-Dialog.html`, `Users-R4-Compare.html`, and the Round 3 and Round 4 sections of `design/users/NOTES.md` in the team design folder.
- Code read (development, 2026-12-11): `welinc-web-vrms/src/features/user-management/`, `welinc-backend-vrms/src/modules/vrms/mechanic-work.service.ts`, `.../directory/people-copy.ts`, `.../is-late.ts`, `welinc-auth/prisma/schema.prisma` (`User.lastSignedInAt`, `Session`).
- Related specs: 0006 (user management refresh), 0022 (Chief mechanics view), 0039 (time log), 0040 (mechanic garage), 0046 (branches and garages), suite 0013 and 0014.
