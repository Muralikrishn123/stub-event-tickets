# Test report

Every push runs both suites on GitHub Actions (see the CI badge in the README and the
[Actions tab](https://github.com/Muralikrishn123/stub-event-tickets/actions)).
The coverage figures below are from the run on 11 Dec 2026. Later commits added tests (current totals: **93 backend,
26 frontend**, all passing in CI).

## Summary

| Suite | Runner | Files | Tests | Result |
| --- | --- | --- | --- | --- |
| Backend unit + integration | Jest, Supertest, real MongoDB (mongodb-memory-server) | 6 | 91 | ✅ all passed |
| Frontend components and helpers | Vitest, Testing Library, jsdom | 6 | 25 | ✅ all passed |

The backend integration tests start a real `mongod` process for each run. Nothing in the app is mocked or stored in
memory instead of the database.

## Tests at every commit

The **TDD history check** workflow (`.github/workflows/history.yml`) checks out every commit in order and runs both
suites, so the red → green pattern can be verified rather than taken on trust: each `(red)` commit fails because its
tests come before the code, and every other commit passes. The table is in that workflow's run summary on the
[Actions tab](https://github.com/Muralikrishn123/stub-event-tickets/actions/workflows/history.yml).

## Backend coverage (Jest)

| File | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All files** | **94.88** | **81.5** | **100** | **95.71** |
| src/domain/bookingRules.js | 100 | 100 | 100 | 100 |
| src/services/bookingService.js | 92.3 | 85 | 100 | 93.18 |
| src/services/eventService.js | 93.75 | 86.11 | 100 | 94.44 |
| src/services/authService.js | 84.61 | 70 | 100 | 87.5 |
| src/routes/* | 100 | 75 | 100 | 100 |
| src/models/* | 100 | 85.71 | 100 | 100 |
| src/middleware/auth.js | 100 | 100 | 100 | 100 |
| src/middleware/validate.js | 100 | 85.71 | 100 | 100 |
| src/middleware/errorHandler.js | 66.66 | 50 | 100 | 72.72 |

The uncovered lines are defensive branches that are hard to reach through the API: for example the duplicate-key
fallbacks that only fire when two requests race past the "already exists" check, and the compensation step that
returns seats if saving a booking fails. Later commits added tests for the error handler.

## Frontend coverage (Vitest)

| Area | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All tested files** | **82.89** | **88.49** | **78.18** | **84.09** |
| components (EventStub, BookingSheet, EventForm, SeatGauge, TicketStub) | 92.95 | 90.41 | 83.33 | 96.77 |
| pages/MyBookingsPage.jsx | 87.09 | 90 | 80 | 85.71 |

(Measured before `ics.test.js` was added, which covers the calendar export.)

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

```bash
cd backend && npm install && npm run test:coverage
cd frontend && npm install && npm run test:coverage
```
