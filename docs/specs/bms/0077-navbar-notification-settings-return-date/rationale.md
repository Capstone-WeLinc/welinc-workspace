# Rationale: spec 0077

## Sidebar
The request for the VMMMS "navigation bar" meant the sidebar. It was first read as the top bar; those changes were reverted on 2026-12-10. The drawer's menu button is the only thing added to the top bar.

## Notification settings
BMS staff notifications reach the bell only; there is no staff email or push.
- **Chosen:** per person bell choices plus browser pop-ups.
- **Rejected:** adding staff email (new sending path, much bigger).
- **Rejected:** pop-ups only (nothing to actually choose).

Muting filters on read, so nothing is lost and turning a category on restores it. Required categories are enforced on the server.

## Return date
Read from the list BMS already fetches. Copying it into the BMS truck profile would duplicate it and go stale, and the profile's date belongs to VRMS repairs. Using it to decide which bookings to flag would change statuses and customer emails, so it is left for a separate decision.

## Reason, Since and Remarks (2026-12-16)
The availability panel showed "-" for trucks under maintenance although VMMMS sent the values: only the return date had been wired. Fixed in the fleet provider, next to the return date, so every page reading the fleet list gets the same values. The fallback to BMS's stored value follows spec _root/0020.
