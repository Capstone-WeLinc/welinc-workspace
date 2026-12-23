> Historical decision record. The current contract is [Module 5](../0005-fuel-receipt-scanning/index.md), based on VMMS repository behavior.

# Rationale — 0036 Fuel efficiency trends and anomaly context

## Context

Fuel Management currently compares per-vehicle averages with a fleet average,
but does not show how efficiency changes during the selected reporting period.
The chart data is also derived from the Fuel Log's filtered snapshot, so a
search or station filter can silently change the trend. The anomaly page loads
period-independent rows and presents only open rows, which hides resolved
history. Cards show the measured value and rolling average but not the threshold
or number of prior cycles behind the decision.

The backend already accepts optional `from` and `to` dates for anomaly queries.
Its anomaly model stores the measured efficiency and rolling average, but not
the configured threshold or number of prior cycles at creation. Since the
threshold is configurable, looking it up later cannot explain an older
finding accurately.

## Decision

Use the existing applied page period for both views, with Fuel Log filters
strictly local to its table. Add date buckets computed from valid fuel cycles
and retain the per-vehicle comparison. Store threshold and valid baseline
sample count on each newly created anomaly; keep these fields nullable for
legacy rows. Add a status selector to the existing anomaly list so resolved
findings remain reviewable without changing the operational record lifecycle.

## Alternatives

1. **Date buckets plus preserved per-vehicle comparison (selected).** Shows
   movement over the chosen interval while keeping the existing vehicle
   ranking useful for fleet follow-up.
2. **Keep only the current comparison bars.** Simple, but does not answer
   whether a fleet or vehicle is improving or worsening through time.
3. **Infer old thresholds from the current setting.** Incorrectly rewrites
   historical decision context after an administrator changes policy.
4. **Create a separate anomaly-history route.** Adds navigation and splits a
   small review workflow; a status filter in place is sufficient.

## Tradeoffs and limits

- Time buckets with no valid cycles must remain empty/insufficient rather than
  being charted as zero efficiency.
- Legacy findings cannot recover their original threshold/sample count; show
  this clearly.
- This is a deterministic efficiency summary, not a mechanical diagnosis or
  a predictive failure model.
- The snapshot columns require a standard database migration before the new
  backend code is deployed.
