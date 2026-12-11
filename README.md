# Stub: event ticket booking, one paper ticket at a time

![CI](https://github.com/Muralikrishn123/stub-event-tickets/actions/workflows/ci.yml/badge.svg)

Stub is a full-stack event ticket booking system built for the **Incubyte Software Craftsperson TDD kata**.
Users browse concerts, conferences, matches and plays, book seats, and keep their tickets in a wallet.
Admins run the "box office": they create, edit and delete events and add seats.

Every event is drawn as a **paper ticket stub** with its own **animated artwork**: light beams and an equalizer for
concerts, a floodlit pitch for sports, swaying curtains for theatre, a pulsing network for conferences. Booking
**prints** a ticket with a QR code, and cancelling **tears** it in half.

**Live demo:** **[stub-event-tickets.vercel.app](https://stub-event-tickets.vercel.app)** (frontend on Vercel) ·
API at [stub-api-8tp5.onrender.com](https://stub-api-8tp5.onrender.com/api/health) (Render) · database on MongoDB Atlas.
Register any account to browse and book. The API runs on Render's free plan and sleeps when idle, so the first request
can take about 50 seconds.

![Events dashboard](screenshots/events.png)

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [How the important parts work](#how-the-important-parts-work)
- [Run it locally](#run-it-locally)
- [Tests](#tests)
- [API reference](#api-reference)
- [Screenshots](#screenshots)
- [What I'd add next](#what-id-add-next)
- [My AI Usage](#my-ai-usage)

## Features

**Users**
- Register and sign in (JWT). Passwords are hashed with bcrypt.
- A **featured banner** headlines the event selling fastest, with a countdown that ticks every second and a demand
  badge worked out from real seat numbers ("Only 6 left · 99% sold").
- Browse upcoming events, soonest first, as full-width tickets with artwork, a countdown and a seats-sold gauge.
  Tickets tilt toward the mouse with a glossy shine.
- Search by name and filter by venue, category, date range and price range. <kbd>Ctrl</kbd>+<kbd>K</kbd> jumps to search.
- Book 1 to 10 tickets with a stepper and a live receipt. The ticket prints out of a slot, with a QR code and an **Add to calendar** (.ics) button.
- The Book button turns into a **Sold out** or **Doors closed** stamp when an event is full or has started.
- **My Bookings** lists every booking. Confirmed tickets for events that haven't started can be cancelled: confirm, and the ticket tears off and is stamped **VOID**.

**Admins**
- **Box office** dashboard: upcoming events, tickets sold and how full the house is.
- Create and edit events in a pop-up form, with an optional **poster image URL** (https only, previewed in the form);
  events without a poster use the generated artwork. Delete events, and add seats to any event, which also reopens
  sold-out events. Stats count up when the page loads.

**Business rules** (all enforced on the server and covered by tests)
- Event codes are unique (case-insensitive). Creating or updating an event with a code in use returns `409 DUPLICATE_EVENT_CODE`.
- Tickets must be a whole number, at least 1, and no more than the seats available. Invalid requests change nothing.
- Events that have started cannot be booked.
- Each booking stores the user, the event, the tickets, the total price (price at booking time × tickets), the booking time and a status (`confirmed` or `cancelled`).
- Only the person who made a booking can cancel it, only before the event starts, and only once. Cancelling returns the seats.

## Tech stack

| Layer | Choice |
| --- | --- |
| Backend | Node.js, Express 5, Mongoose (MongoDB), Zod validation, JWT + bcrypt |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, qrcode.react |
| Tests | Jest + Supertest + mongodb-memory-server (real `mongod`) + fast-check; Vitest + Testing Library |
| CI | GitHub Actions: backend tests with coverage, frontend tests and build |

```
backend/
  src/
    domain/bookingRules.js   business rules as plain functions (no Express, no MongoDB)
    services/                auth, events, bookings: database work + rules
    routes/                  HTTP layer: validation, auth guards, status codes
    models/                  Mongoose schemas (User, Event, Booking)
    middleware/              JWT auth, admin guard, Zod validation, error handler
    validation/              request schemas (Zod)
  tests/
    unit/                    rule tests + property-based seat invariant test
    integration/             API tests against a real MongoDB
  scripts/seed.js            creates the admin account and sample events
frontend/
  src/
    components/              EventStub, BookingSheet, TicketStub, FilterBar, EventForm …
    pages/                   Events, My Bookings, Box office, Login/Register
    lib/                     bookability rules, formatting, category themes, .ics export
```

## How the important parts work

**1. The business rules live in one place.** `backend/src/domain/bookingRules.js` holds the rules as small pure
functions: `assertValidTicketCount`, `assertEventBookable`, `calculateTotal` and `assertCancellable`. They are unit tested
without a database. The services call them; the routes never decide business questions.

**2. No overselling, even under concurrency.** Seats are never "read, subtract, save". A booking takes seats with one
atomic MongoDB update whose filter carries the condition:

```js
Event.findOneAndUpdate(
  { _id, seatsAvailable: { $gte: tickets }, startsAt: { $gt: now } },
  { $inc: { seatsAvailable: -tickets } },
  { new: true },
);
```

If two people race for the last seats, MongoDB applies the update only while the filter still matches, so the loser
gets `null` and a clear `409`. Cancelling works the same way: the status flips from `confirmed` to `cancelled` in one
conditional update, so a double click can't return the seats twice. Integration tests fire 10 concurrent bookings at
5 seats and 2 concurrent cancels at one booking to prove it.

**3. A property-based test guards the seat count.** `bookingRules.property.test.js` uses fast-check to generate 500
random sequences of book / cancel / add-seats operations and checks that seats never go negative and always equal
*starting seats + seats added − tickets in confirmed bookings*.

**4. Price and event details are captured at booking time.** A booking stores the unit price paid and a snapshot of
the event, so later price changes don't affect it and a ticket still makes sense if the event is deleted.

**5. Seats change through one door.** `PUT /api/events/:id` can't change seats. Seats change only by booking,
cancelling or `add-seats`, so the count always adds up.

**6. Admins are not self-service.** Registration always creates a `user`, even if the request says otherwise.
The admin account comes from `npm run seed`, using `ADMIN_*` in `.env`.

## Run it locally

**You need:** Node.js 20 or later and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
git clone https://github.com/Muralikrishn123/stub-event-tickets.git
cd stub-event-tickets

# Backend
cd backend
cp .env.example .env          # then set MONGODB_URI and JWT_SECRET
npm install
npm run seed                  # creates the admin account and 8 sample events
npm run dev                   # API on http://localhost:4000

# Frontend (in a second terminal)
cd frontend
npm install
npm run dev                   # app on http://localhost:5173 (proxies /api to :4000)
```

Sign in as the admin from `.env` (default `admin@stub.dev` / `Admin@12345`) to see the box office, or register a new
user account. On Windows, use `copy .env.example .env` instead of `cp`.

## Tests

```bash
cd backend && npm test            # unit + integration tests (starts a real throwaway MongoDB)
cd backend && npm run test:coverage
cd frontend && npm test
```

The backend integration tests use **mongodb-memory-server**, which downloads and runs a real `mongod` binary on first
run. Nothing is mocked or kept in memory by the app itself. GitHub Actions runs both suites on every push.

**Latest results: 99 backend tests and 44 frontend tests pass; backend line coverage is about 95%.**
See **[docs/TEST_REPORT.md](docs/TEST_REPORT.md)** for the full report and what each suite covers.

### How this was built (TDD)

The commit history follows red → green → refactor. Each feature starts with a `test: … (red)` commit containing failing
tests, followed by a `feat: … (green)` commit that makes them pass, and `refactor:` commits where the code was improved
with the tests still green. Run `git log --oneline --reverse` to read it in order.

## API reference

All endpoints except register and login need `Authorization: Bearer <token>`. Errors always look like
`{ "error": { "code": "NOT_ENOUGH_SEATS", "message": "Only 3 seats are available" } }`.

| Method | Path | Who | Notes |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | anyone | `{ name, email, password }` → `{ token, user }` |
| POST | `/api/auth/login` | anyone | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | user | current user |
| GET | `/api/events` | user | upcoming events, soonest first |
| GET | `/api/events/search` | user | `q, venue, category, from, to, minPrice, maxPrice` |
| POST | `/api/events` | admin | `{ code, name, venue, category, startsAt, price, seatsAvailable }` |
| PUT | `/api/events/:id` | admin | any of the fields above except seats |
| DELETE | `/api/events/:id` | admin | `204` |
| POST | `/api/events/:id/book` | user | `{ "tickets": 2 }` → `201 { booking }` |
| POST | `/api/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| GET | `/api/bookings/me` | user | my bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner | only before the event starts, only once |

Categories: `concert`, `conference`, `sports`, `theatre`.

## Screenshots

| | |
| --- | --- |
| ![Sign in](screenshots/login.png) | ![Booking sheet](screenshots/booking.png) |
| ![Printed ticket](screenshots/ticket-printed.png) | ![My Bookings](screenshots/my-tickets.png) |
| ![Box office](screenshots/box-office.png) | ![Editing an event](screenshots/admin-edit.png) |
| ![Mobile](screenshots/mobile.png) | |

## Deployment

| Part | Where | Config |
| --- | --- | --- |
| Frontend | Vercel, root directory `frontend`, env `VITE_API_URL` | `frontend/vercel.json` (SPA routing) |
| API | Render free web service | `render.yaml` (Blueprint); runs `npm run seed` then `npm start` |
| Database | MongoDB Atlas (M0 free cluster) | connection string in Render's `MONGODB_URI` |

Secrets (`MONGODB_URI`, `ADMIN_PASSWORD`) live only in the Render dashboard; `JWT_SECRET` is generated by Render.
`CLIENT_ORIGIN` restricts CORS to the Vercel domain.

## Known issue: MongoDB driver advisory

`npm audit` reports advisories in the MongoDB Node.js driver (v6) that Mongoose 8 uses. The fix is the v7 driver,
which needs Mongoose 9. I tried that upgrade: the app worked against MongoDB Atlas, but the integration tests could not
connect to a standalone test server ("Missing required sub-document 'driver' in the client metadata document"), so I
rolled back to Mongoose 8 rather than ship code whose tests could not run. Zod was upgraded to v4, which fixed its
advisory. Moving to Mongoose 9 once that incompatibility is resolved is the first item below.

## What I'd add next

- **Mongoose 9 / MongoDB driver 7** to clear the driver advisory above.

- **Payments:** a checkout step (for example Razorpay in test mode) before a booking is confirmed, with an automatic
  refund when a booking is cancelled. Bookings would get a `pending` status until payment succeeds, and seats held for
  a pending booking would be released after a timeout.
- **Event photos from a media library:** today admins paste a poster URL; a proper upload with image resizing would be
  better.
- **Seat selection:** a seat map for venues with numbered seats, instead of a ticket count only.
- **Admin booking view:** a list of bookings per event for the box office, with exports.
- **Rate limiting and refresh tokens** on the auth endpoints.

## My AI Usage

### Tools I used

- **Claude (Anthropic), in the claude.ai app.** My main tool. It wrote most of the code, the tests and this README
  under my direction, and made the commits.
- **ChatGPT.** Used at the start to understand the assessment requirements.

The full, unedited conversations are linked in the [`prompts/`](prompts/) folder:
[Claude session](https://claude.ai/share/77917cd4-73c9-46b0-8836-2b9be09e9077) and
[ChatGPT session](https://chatgpt.com/share/6b1c4ef9-6bec-83ee-8b4b-0360340b6a87). Every commit Claude helped with has a
`Co-authored-by: Claude <AI@users.noreply.github.com>` trailer.

### How I used them

- I asked ChatGPT to explain the assessment and suggest a plan, then asked Claude to check that explanation against
  the PDF. Claude found rules ChatGPT had missed (no cancelling after an event starts, unique event codes on update,
  price at booking time).
- I chose the stack (MERN, because it's what I know) and the "Stub" ticket theme from options Claude proposed.
- Claude worked test-first: for each feature it wrote failing tests, committed them, then wrote the code to make them
  pass. The backend integration tests run on GitHub Actions against a real MongoDB.
- Claude made the design decisions explained above (atomic seat updates, the domain-rules layer, event snapshots,
  seats only through add-seats), and I reviewed them.

### My reflection

**What I learned about TDD.** I learned that writing tests before code helps me understand requirements better and
catch bugs early. The Red-Green-Refactor cycle made my development more structured and gave me confidence in my code.

**Where AI helped, and where I stepped in.** AI helped me with test cases, debugging, and improving code structure.
However, I had to verify its suggestions, especially around booking logic, seat availability, and edge cases.

**What I would do differently.** I would spend more time planning the architecture and identifying edge cases before
implementation. I would also write more integration tests earlier.

**How AI changed my workflow.** AI helped me save time on repetitive tasks and explore solutions faster. It allowed me
to focus more on logic and design, while I still reviewed and validated everything myself.
