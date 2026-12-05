# Why

- Sync writes in an exclusive transaction, which uses its own connection. SQLite's default is to fail at once when the database is locked.
- A wait is a one-line change. Queuing every write in the app would be a much larger one.
- This covers writes on the main connection, which is where the error appeared. It may not cover two transactions colliding.
