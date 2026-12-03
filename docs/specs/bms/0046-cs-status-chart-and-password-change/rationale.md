# 0046. CS status chart and password change: rationale

Decision record for [index.md](index.md). The index is the build contract.

## Context

On 2026-12-03 the head developer asked for two things: the password change that always answers 400, and the CS dashboard's "Today's Bookings" replaced by the booking status breakdown of the Monthly report. The user asked for the backend part of today's bookings to be removed too.

## Decision 1: fix the password change in BMS web

Auth is a shared service that BMS does not change. It asks for `confirmPassword`, so the page asks the user to type the new password twice and sends both.

## Decision 2: the last 12 months

The user chose the Monthly report's default period over the current month or all bookings, so CS and Admin see the same figures.

## Decision 3: booking counts the statuses

The Monthly report's route in analytics is Admin only and also returns revenue. Opening it to CS would show them money figures this chart doesn't need. Booking owns the statuses and already feeds this dashboard, so it counts them with the same period and rules. Locally both gave the same counts.

## Decision 4: keep the number, drop the list

The user chose to keep the "Bookings Today" box. It and "Past Date, Not Assigned" need today's bookings without a truck past their pickup time, which the page decides. So the server still sends today's rows, cut to date, status and pickup time, with no client details.

## Decision 5: replace the CS status breakdown with this week's bookings

The user supplied a seven-day line graph and asked for the CS dashboard to show bookings this week. Count by service date so each point answers how much work is scheduled for that day, rather than when a customer submitted the booking. Use the full Manila week, Monday through Sunday, so the chart has seven stable positions and can show planned bookings later in the week. Exclude cancelled bookings to match the dashboard's active booking trend. Return grouped daily counts from the booking service and fill missing dates with zeroes in the web app. Keep the Admin Monthly report's status breakdown and the existing `statuses` dashboard response intact; the new `week` response is additive.
