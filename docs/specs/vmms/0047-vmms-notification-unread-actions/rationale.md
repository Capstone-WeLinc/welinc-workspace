> Historical decision record. The current contract is [Module 8](../0021-analytics-data-readiness-and-ai-evidence/index.md), based on VMMS repository behavior.

# Rationale

Decision record for [index.md](index.md).

## Context

VMMS inbox items can be marked read, individually or in bulk, but cannot be returned to unread state. VRMS supports this action in expanded notification groups. Reversible read state helps users restore an item to their actionable inbox without changing its content or recipient.

## Decision

Add a source-aware, authenticated `PATCH` action to the existing unified inbox. Keep the two underlying persistence tables and update only the caller's item. Return authoritative counts so the web bell remains accurate.

## Alternatives considered

- **Client-only unread state**: rejected because the inbox and badge must survive reloads and remain consistent with mobile.
- **Merge notification tables**: rejected; source-aware inbox routing already handles both sources without data migration.
