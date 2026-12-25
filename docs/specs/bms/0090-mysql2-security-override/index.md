# 0090: Require a fixed mysql2 in BMS services

**Status:** built locally (2026-12-25), not yet in a pull request.

Touches `welinc-backend-bms` (booking, completion, dispatch) and `welinc-backend-bms-analytics-ai`.

## Problem

Prisma 7 pulls in `mysql2` 3.24.4, which has a high severity advisory. CI's security check (`audit:ci`) fails, so every pull request in these services is red, including Dependabot's small updates.

## What it does

Each of the four services adds the override `"mysql2@<3.25.0": "^3.25.0"` to `package.json`, as VRMS did. Prisma stays on version 7. No code, API or database changes. BMS uses PostgreSQL, so `mysql2` is installed but not used.

## Acceptance criteria

1. Each service's lockfile resolves `mysql2` 3.25.0 or later.
2. `audit:ci`, `typecheck`, `lint:ci`, `build` and `test` pass in all four.

## Deploy notes

Rebuild the four service images. Remove the override once Prisma 7 asks for a fixed `mysql2` itself.

See [rationale.md](rationale.md) and [verify.md](verify.md).
