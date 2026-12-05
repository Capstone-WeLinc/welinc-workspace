# Why

- The three-status rule came in with commit dfd2581 (spec 0056), which only set out to hide Needs Reschedule bookings.
- Adding Completed to this one check is the smallest change; the same status list still guards job order distribution, where a Completed booking does not belong.
