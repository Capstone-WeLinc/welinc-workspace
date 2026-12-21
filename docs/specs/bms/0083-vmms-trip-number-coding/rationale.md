# 0083: Decisions

## A switch, off by default

**Context:** the contract says to block when eligibility cannot be verified, and when this was built the VMMMS endpoint was not in VMMMS's `development` code.
**Options:** block straight away (stops all assignments); build behind a switch.
**Decision:** a switch, like the other VMMMS flows.

## Finding Makati

**Context:** BMS stores two addresses and gets a driving time; it keeps no list of roads on the route.
**Options:** match "Makati" in the addresses (simple, misses pass-through routes); test the route line against Makati's boundary (accurate, needs boundary data).
**Decision:** match the addresses for now. To be agreed with VMMMS before switching on.

## Open question for VMMMS

As of VMMMS PR #95, a trip with `routeIncludesMakati` is restricted 07:00 to 19:00 for every plate on a working weekday, not only for that day's coded plates. To be confirmed before the switch is turned on outside local testing.

## The note disables the button

**Context:** the refusal first appeared as a browser popup after pressing Confirm.
**Decision (user request):** show it beside the Vehicle title and disable the button while the preview says restricted. Changing the truck or time asks again; the server's check on save still decides.
