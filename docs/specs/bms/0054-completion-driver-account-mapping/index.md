# 0054. Completion demo uses the assigned driver's account

**Date**: 2026-12-04
**Status**: Implemented and verified locally.
**Scope**: BMS Dispatch internal API and completion demo seeder.

## Summary

The completion demo seeder records the account linked to the confirmed trip assignment as the submitter of that trip's post-service form. It must not infer the submitter from the fixture-driver list in `people.json`, because Dispatch can assign a trip to another valid driver account already present in the local BMS environment.

Dispatch exposes this mapping through the service-key-protected `POST /internal/dispatch/assigned-driver-accounts` endpoint. It accepts up to 1,000 booking UUIDs and returns the account ID for each confirmed assignment that has a driver. The completion seeder batches its requests and uses the returned account as `submitted_by`.

If a completed demo booking has an assignment and job order but no linked driver account, the completion seed fails explicitly with `ASSIGNED_DRIVER_REQUIRED_FOR_COMPLETION`. It must not invent an account or write a null submitter.

## Acceptance criteria

- **AC-1 - Actual assignee:** For a confirmed assignment, the internal endpoint returns the user account linked to its assigned driver.
- **AC-2 - Protected and bounded request:** The endpoint requires the internal service key, accepts at most 1,000 UUIDs per request, and rejects malformed booking UUIDs.
- **AC-3 - Confirmed assignments only:** The endpoint does not return a driver mapping for a non-confirmed or missing assignment.
- **AC-4 - Post-service attribution:** The completion demo seeder writes the returned assigned-driver account as `submitted_by`.
- **AC-5 - Missing account is explicit:** A completed booking with an assignment and job order but no linked driver account fails the seed; the seeder does not substitute another actor or store a null submitter.
- **AC-6 - No account changes:** This mapping does not create or modify Auth accounts, crew accounts, or `people.json`.
- **AC-7 - Existing workflow unchanged:** Normal team-booking and post-service application behavior is unchanged; the endpoint is for internal service use.
