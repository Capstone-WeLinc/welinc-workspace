# Rationale

- **Filter and refuse.** The list keeps people from choosing a wrong truck; the server refuses the rest, so a stale form or a direct call can't save a mismatch.
- **No garage means every garage.** Some trucks have no garage in VMMMS. Hiding them would stop scheduling until VMMMS is fixed, so they stay selectable. Reconsider once VMMMS makes the garage required.
- **Borrowing is a choice, not the default.** Added 2026-12-21 at the user's request: a checkbox in the assign window plus a flag the server requires, so a wrong garage can't be saved by accident but a branch can lend a truck. Nothing is recorded beyond the assignment's garage and truck; borrowing is visible as a truck whose garage differs from the booking's.
- **Case and spaces ignored.** Garage names are matched trimmed and lower-cased, since the garage comes from VMMMS and the truck's garage from the same list.
- **Swap checks the booking's garage.** A swap keeps the booking's garage, so the new truck must belong to it.
