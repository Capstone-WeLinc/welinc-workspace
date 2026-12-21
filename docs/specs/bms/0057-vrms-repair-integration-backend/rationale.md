# Rationale · spec 0057

## Context

The contract and VRMS's side already exist, so the shapes were fixed. These are the choices BMS had to make.

## Decisions

**Server first, then screens.** The server side was built and checked first, so the screens had real routes to call.

**One shared repair dialog.** Booking, scheduling and truck pages show the same content, so it is written once.

**Affected trips are worked out on read, not stored.** A stored flag goes stale when a trip is reassigned or the expected date moves. Reading it costs one query.

**No expected date means 7 days.** VRMS often has no date when a ticket opens. Flagging nothing would hide the problem; flagging every future trip would be noise. Seven days matches the VMMMS availability rule already in BMS. To confirm with the team.

**The return day counts as affected.** The doc says "before `expectedReturnAt`", which is a time of day, so a trip on that date may start before the truck is back.

**Truck status details come from the newest open ticket, not the latest message.** When a retirement is declined, VRMS opens the new ticket before closing the old one. Copying the last message would clear the fields while the truck is still in repair.

**The expedite request row is its own outbox.** A second table would only repeat it.

**`SUITE_GATEWAY_INTERNAL_URL` is optional at startup.** A missing setting should not take scheduling down.
