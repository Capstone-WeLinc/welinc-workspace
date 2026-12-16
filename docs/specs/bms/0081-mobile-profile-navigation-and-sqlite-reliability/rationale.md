# Rationale: spec 0081

## Context

Availability was a primary mobile destination even though it belongs with the user's account information. File a Leave was combined with the Availability screen, making the two features harder to find as separate Profile actions. Both changes must preserve existing Driver and Helper behavior and keep the signed-in user's data isolated.

During mobile validation, local job-order, availability, and notification operations also collided while writing to SQLite. A configured development API address was stale after the computer's network address changed; Expo tunnel mode did not provide a local host that the app could use to replace it automatically.

## Decisions

- **Profile is the access point:** Keep Availability out of the bottom navigation and group it with File a Leave under BMS Information. This preserves the small set of primary destinations and makes account-related BMS actions discoverable.
- **Separate destinations, shared implementation:** Availability and File a Leave remain distinct rows and views. Reuse the existing availability component, state, per-user storage, API calls, and leave workflow rather than adding duplicate feature logic.
- **Keep Profile selected:** Handle these destinations inside Profile instead of changing the app's active tab. The screen back control returns to the Profile summary.
- **Preserve role-aware information:** Keep Driver-only details conditional to Drivers and expose Availability and File a Leave to both Driver and Helper accounts.
- **Retain textual leave states:** Keep the existing status wording alongside the semantic status colors so color is not the only indicator.
- **Serialize exclusive transactions and availability writes:** Expo exclusive transactions run on separate SQLite connections. A shared queue prevents the app's exclusive transactions and availability mutations from competing for the database lock.
- **Order initial loads:** Load job orders, availability, then notifications. Delay automatic refresh listeners until this initial user-data load has settled, avoiding competing startup sync work.
- **Respect development network modes:** Prefer Expo's current local host over a stale configured local address when Expo exposes one. A tunnel URL is not the API host; tunnel development still needs a reachable gateway address configured locally. Keep hosted API and Android emulator behavior intact.
- **No backend or schema work:** Existing endpoints, status workflow, user authorization, and SQLite schema remain unchanged.
