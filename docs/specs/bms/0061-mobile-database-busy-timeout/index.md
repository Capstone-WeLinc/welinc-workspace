# Mobile: wait when the phone database is busy

Status: merged

The driver app showed "database is locked" while it was loading after sign-in: saving weekly availability failed while a sync was writing.

## Behavior

- The app's main database connection waits up to 5 seconds for another write to finish before it reports an error.
- Nothing else changes: no schema change and no change to what is saved or sent.
