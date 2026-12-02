# 0044. Reports: the Services filter finds "Office Pull out": rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

Spec 0036 noted that the Reports page's "Office Pull out" filter matched nothing on the Daily and Monthly reports. It kept the behaviour because the spec's job was to move the counting to the server without changing any figure. On 2026-12-02 the user chose to fix it.

## Decision 1: one rule for the whole page

The Operational Report already matches services ignoring case, spaces and punctuation, on the service or the service type. The Daily and Monthly reports now use the same rule, so the three tabs always agree on which bookings belong to a service.

The other choice, changing the filter's label to "Office Pull Out", would fix this one name only. It would also break again if a booking's spelling changed.

## Decision 2: fix it on the server, not in the page

The page sends the chosen name and the analytics service does the matching, so the fix lives there. The web is unchanged. The rule reuses the Operational Report's `normalizeService`, so the name is reduced the same way in both places.

## Decision 3: nothing else may change

Locally each service is spelled one way, so only "Office Pull out" should change. This was checked against the old code: every other filter answers byte for byte as before. Every spelling of "Office Pull out" now answers exactly as the old code did for the stored spelling "Office Pull Out".
