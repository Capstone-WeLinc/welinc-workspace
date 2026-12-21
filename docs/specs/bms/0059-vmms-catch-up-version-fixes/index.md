# VMMMS catch-up accepts version 0 and trusts the fresh read

Status: merged

Fixes two faults in Flow A's daily catch-up ([guide](../../../integration/bms-vmms-integration.md#daily-catch-up)). BMS dispatch service only.

## Behavior

- A truck whose `availabilityVersion` is 0 (never changed in VMMMS) is valid. Negative, missing or non-integer versions are still refused.
- When the fresh read shows a different status (or plate), BMS takes it, whatever the version, and keeps its stored `eventVersion`.
- A row written after the read began is left alone, so a status message that arrives meanwhile is not undone.
- Route A2 is unchanged: only a higher version applies.
