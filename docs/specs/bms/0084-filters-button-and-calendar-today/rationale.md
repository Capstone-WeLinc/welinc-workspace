# Rationale

- **One component.** Fifteen places had their own mix of dropdowns. A single panel keeps spacing, behavior and the Clear button the same everywhere.
- **Single choice, VMMMS look.** VMMMS ticks several statuses at once. BMS pages filter on one value (and the server filters on one value too), so the panel keeps single choice with the same checkbox look. Changing that would mean changing every page's query.
- **Native dropdown for long lists.** Garages, truck types, roles and actions are long, so they are plain selects inside the panel. A custom list would render outside the panel and fight its click-outside rule.
- **Date pickers inside the panel.** Their calendars open outside the panel, so the panel ignores clicks on them instead of closing.
- **Today removed.** The mini calendar and the arrows already move to any date, and the Today's bookings card shows today.
- **Old components deleted.** Nothing else used `StatusFilter`, `FilterChips` or `DateRangeFilter`.
