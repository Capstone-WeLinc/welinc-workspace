> Historical decision record. The current contract is [Module 3](../0008-maintenance-status-lifecycle/index.md), based on VMMS repository behavior.

# Rationale

An independent repair and a maintenance work order belong to separate systems and must remain separate records. The existing start guard protects queued work, but an already-running maintenance order can otherwise continue after VMMS receives a repair-opened event. The hold is additive state on the VMMS work order: it preserves progress, gives the mechanic a clear reason to stop, and requires an explicit resume after repair closure. The backend remains authoritative so offline or stale clients cannot submit work through the hold.
