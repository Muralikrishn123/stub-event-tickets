# Test report

On 13 December 2026, **143 of 143 automated tests passed** locally at commit
[`b3b5b40`](https://github.com/Muralikrishn123/stub-event-tickets/commit/b3b5b400432260fe8e0f1045360b964ee93810e9).
The production build and [GitHub Actions CI](https://github.com/Muralikrishn123/stub-event-tickets/actions/runs/48858944410) also passed.

## Summary

| Suite | Runner | Files | Passed | Failed |
| --- | --- | ---: | ---: | ---: |
| Backend unit and integration | Jest, Supertest, MongoDB | 6 | 99 | 0 |
| Frontend components and helpers | Vitest, Testing Library, jsdom | 10 | 44 | 0 |
| **Total** | | **16** | **143** | **0** |

The local run used Node.js 26.13.1 on Windows. The backend tests connected to an isolated
MongoDB 8.0 instance through `MONGODB_TEST_URI`. CI uses Node.js 22 and mongodb-memory-server.

## Browser check

A separate Chrome run used the production frontend build, Express API and an isolated MongoDB database.
An admin created an event with one seat, changed the price to ₹50 and added a second seat.
At a 390 px viewport, a new customer registered, searched for the event, booked both tickets and
cancelled through My Bookings. The database showed a ₹100 total, cancelled status and two available
seats. The admin then deleted the event, leaving zero events in the test database.
This check is separate from the 143 automated tests.

## TDD history

The [history workflow run](https://github.com/Muralikrishn123/stub-event-tickets/actions/runs/48842923296)
passed through `ad1828b`. The 21 subsequent commits fall outside that run.

## Backend coverage (Jest)

| File | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All files** | **95.89** | **82.66** | **100** | **96.84** |
| src/domain/bookingRules.js | 100 | 100 | 100 | 100 |
| src/services/bookingService.js | 92.3 | 85 | 100 | 93.18 |
| src/services/eventService.js | 93.75 | 86.11 | 100 | 94.44 |
| src/services/authService.js | 84.61 | 70 | 100 | 87.5 |
| src/routes/* | 100 | 75 | 100 | 100 |
| src/models/* | 100 | 85.71 | 100 | 100 |
| src/middleware/auth.js | 100 | 100 | 100 | 100 |
| src/middleware/validate.js | 100 | 85.71 | 100 | 100 |
| src/middleware/errorHandler.js | 91.66 | 87.5 | 100 | 100 |

The uncovered lines are defensive branches that are hard to reach through the API: for example the duplicate-key
fallbacks that only fire when two requests race past the "already exists" check, and the compensation step that
returns seats if saving a booking fails.

## Frontend coverage (Vitest)

| Area | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All tested files** | **91.03** | **86.31** | **90.65** | **92.50** |
| components | 93.63 | 88.28 | 91.07 | 96.42 |
| context | 100 | 66.66 | 100 | 100 |
| hooks | 87.50 | 100 | 80 | 100 |
| lib | 83.87 | 83.33 | 95.23 | 82.35 |
| pages/MyBookingsPage.jsx | 87.87 | 86.36 | 80 | 86.66 |

Vitest measures the frontend files loaded by the test suite. Jest includes backend source files
except `src/server.js`.

## What the tests cover

**Booking rules (unit).** Ticket counts (0, negative, fractional, strings, null), more tickets than seats, sold out,
events that have started (including exactly now), price totals with decimals, and every cancellation rule.

**Seat invariant (property-based).** fast-check runs 500 random sequences of book / cancel / add-seats and checks that
seats never go negative and always equal starting seats + seats added − tickets in confirmed bookings.

**Auth (integration).** Register, duplicate and differently-cased emails, a client trying to register as admin,
validation errors, login with a wrong password vs an unknown email (same response), token checks on `/me`.

**Events (integration).** Admin-only create, update and delete; duplicate codes on create and update (case-insensitive);
seats not editable through update; validation of every field; upcoming-only listing in date order; search by name,
venue, category, date range and price range, combined filters, and regex characters treated literally.

**Bookings (integration).**
- booking reduces seats and stores a confirmed booking with the price paid
- price changes after booking don't change the booking
- invalid ticket counts leave seats unchanged
- sold out and "only N seats" errors
- no booking after the event starts
- **10 people booking 5 seats at the same time: exactly 5 succeed**
- **6 concurrent orders of 3 tickets for 10 seats: exactly 3 succeed, 1 seat left**
- add seats (admin only) reopens sold-out events
- My Bookings shows only my bookings, newest first, and survives event deletion
- only the owner can cancel, only once, only before the event
- **two cancels of the same booking at the same time: one succeeds and the seats come back once**

**Frontend.** Bookability (sold out / started), max tickets per order, price formatting, the event card's disabled
states, the booking sheet's stepper limits, live total and error display, the My Bookings cancel flow, the admin
event form's payloads (seats not sent on edit) and the calendar export.

## How to reproduce

Run these commands from the repository root. By default the backend downloads and starts a
temporary MongoDB server. To use a dedicated local test instance, set `MONGODB_TEST_URI` first.

```bash
npm --prefix backend install
npm --prefix backend run test:coverage
npm --prefix frontend install
npm --prefix frontend run test:coverage
npm --prefix frontend run build
```
