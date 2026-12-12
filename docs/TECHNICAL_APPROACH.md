# Technical Approach: Event Ticket Booking System

## 1. Technology Stack Selection & Rationale

The assignment permits Node.js/TypeScript (Express/NestJS), Python (Django/FastAPI), or Ruby (Rails) for the backend, requires a persistent database (PostgreSQL, MongoDB, or SQLite; no in-memory DB), and mandates **HTML5, CSS3, Tailwind CSS, and React** for the frontend.

Per your request to build in **Node.js**, here is the selected stack:

| Layer | Choice | Justification |
|---|---|---|
| **Backend Runtime & Language** | **Node.js (TypeScript)** | Explicitly permitted by the assignment; TypeScript provides compile-time safety across domain models, validation schemas, and API contracts without heavy framework boilerplate. |
| **Backend Framework** | **Express.js** | Lightweight, explicit routing and middleware pipeline ideal for clean layered architecture (`routes -> controllers -> services -> repositories`) without NestJS's heavy decorator/DI boilerplate. |
| **Database & Persistence** | **SQLite (file-backed) via Prisma ORM** | Satisfies the relational DB emphasis and persistent non-in-memory DB requirement. Zero external daemon setup ensures any reviewer can run the app and tests immediately. Supports ACID transactions, unique constraints (`email`, `eventCode`), foreign keys, and clean migration history (`prisma/migrations`). Easily portable to PostgreSQL by changing `provider`. |
| **Validation** | **Zod** | Concise, declarative runtime request validation with inferred TypeScript types and predictable 400 error formatting. |
| **Auth & Security** | **`bcryptjs` + `jsonwebtoken` (JWT)** | Standard password hashing and stateless Bearer token authentication with role claims (`USER`, `ADMIN`). |
| **Backend Testing** | **Vitest + Supertest** | Fast TypeScript-native test runner with clean assertion/mocking ergonomics and real HTTP integration testing via Supertest against an isolated file-backed test SQLite database. |
| **Frontend** | **React 18 + TypeScript + Vite + Tailwind CSS** | Strictly matches the required React + Tailwind CSS + HTML5 + CSS3 stack with fast build/dev tooling and React Router for clean SPA navigation. |
| **Frontend Testing** | **Vitest + React Testing Library + `@testing-library/user-event`** | Tests real user behavior, form validation, disabled button states, loading/error states, and API integration boundaries. |
| **Code Quality & CI** | **ESLint + Prettier + GitHub Actions** | Automated linting, type-checking, building, and test execution on every push and pull request. |

---

## 2. Repository & Project Structure

A clean monorepo layout inside a fresh Git repository (`backend/` and `frontend/`):

```text
event-ticket-booking-system/
├── .github/workflows/ci.yml
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/          # env validation, clock provider, prisma client
│   │   ├── errors/          # AppError hierarchy (ValidationError, AuthError, ConflictError, NotFoundError)
│   │   ├── middleware/      # authenticate, authorizeRole, validateRequest, errorHandler
│   │   ├── modules/
│   │   │   ├── auth/        # routes, controller, service, repository, schemas
│   │   │   ├── events/      # routes, controller, service, repository, schemas
│   │   │   └── bookings/    # routes, controller, service, repository, schemas
│   │   ├── app.ts           # Express app factory (testable without binding port)
│   │   └── server.ts        # Process entry point
│   ├── tests/
│   │   ├── unit/            # Service & domain rule tests
│   │   └── integration/     # Supertest API + real SQLite DB tests
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Typed fetch client + auth/event/booking API modules
│   │   ├── components/      # Reusable UI components (Navbar, EventCard, SearchBar, Modals, Badges)
│   │   ├── context/         # AuthContext (token & user state)
│   │   ├── pages/           # LoginPage, RegisterPage, EventsPage, MyBookingsPage, AdminEventsPage
│   │   ├── types/           # Shared frontend API types
│   │   └── App.tsx
│   ├── tests/               # React Testing Library component & page tests
│   └── package.json
├── docs/                    # Architecture, requirements, plan, testing, AI usage, decisions
├── prompts/                 # Unedited AI chat transcripts (per assignment deliverable)
└── README.md
```

---

## 3. Database Schema Design

### `User`
- `id` (String UUID / CUID, PK)
- `name` (String)
- `email` (String, `@unique`)
- `passwordHash` (String)
- `role` (String: `"USER"` | `"ADMIN"`, default `"USER"`)
- `createdAt` (DateTime)

### `Event`
- `id` (String UUID / CUID, PK)
- `eventCode` (String, `@unique`)
- `name` (String)
- `venue` (String)
- `category` (String — e.g. `concert`, `conference`, `sports`, `theatre`)
- `dateTime` (DateTime — stored in UTC)
- `ticketPrice` (Float / Decimal-safe integer cents or numeric — stored as positive number rounded to 2 decimals)
- `seatsAvailable` (Int, `>= 0`)
- `createdAt` (DateTime)
- `updatedAt` (DateTime)

### `Booking`
- `id` (String UUID / CUID, PK)
- `userId` (String, FK -> `User.id`)
- `eventId` (String, FK -> `Event.id`)
- `tickets` (Int, `>= 1`)
- `totalPrice` (Float — snapshot of `event.ticketPrice * tickets` at booking time)
- `status` (String: `"confirmed"` | `"cancelled"`, default `"confirmed"`)
- `bookedAt` (DateTime)
- `updatedAt` (DateTime)

---

## 4. API Design & Error Handling

### 4.1 Endpoints

| Method | Path | Access | Request Body / Query | Success | Key Error Cases |
|---|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | `{ name, email, password }` | `201` | `400` validation, `409` duplicate email |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | `200` | `400` validation, `401` invalid credentials |
| `POST` | `/api/events` | Admin | `{ eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable }` | `201` | `400` validation/past date, `401`, `403`, `409` duplicate `eventCode` |
| `GET` | `/api/events` | Protected | — | `200` | `401` unauthenticated |
| `GET` | `/api/events/search` | Protected | `?name=&venue=&category=&startDate=&endDate=&minPrice=&maxPrice=` | `200` | `400` invalid range, `401` |
| `PUT` | `/api/events/:id` | Admin | Partial/full event fields | `200` | `400`, `401`, `403`, `404`, `409` duplicate `eventCode` |
| `DELETE` | `/api/events/:id` | Admin | — | `200` / `204` | `401`, `403`, `404`, `409` event has bookings |
| `POST` | `/api/events/:id/book` | Protected | `{ tickets }` | `201` | `400` invalid count / past event, `401`, `404`, `409` insufficient seats |
| `POST` | `/api/events/:id/add-seats` | Admin | `{ seats }` | `200` | `400` invalid seats, `401`, `403`, `404` |
| `GET` | `/api/bookings/me` | Protected | — | `200` | `401` |
| `POST` | `/api/bookings/:id/cancel` | Protected | — | `200` | `400` event started, `401`, `403` not owner, `404`, `409` already cancelled |

### 4.2 Concurrency & Transaction Strategy

To prevent overselling or double cancellation under concurrent requests:
- **Booking (`POST /api/events/:id/book`):** Executed inside `prisma.$transaction`. First checks event existence and `event.dateTime > now()`, then performs an atomic conditional update (`updateMany` where `id = eventId` AND `seatsAvailable >= tickets`, decrementing `seatsAvailable` by `tickets`). If `count === 0`, the transaction aborts with `409 Conflict` (`Insufficient seats available`) and `seatsAvailable` remains untouched. Otherwise, creates the `Booking` record with `totalPrice = Number((event.ticketPrice * tickets).toFixed(2))`.
- **Cancellation (`POST /api/bookings/:id/cancel`):** Executed inside `prisma.$transaction`. Verifies booking exists (`404`), `booking.userId === currentUser.id` (`403`), `booking.event.dateTime > now()` (`400`), and atomically updates the booking using `updateMany` where `id = bookingId` AND `status = "confirmed"` -> `"cancelled"`. Only if `count === 1` does it increment `event.seatsAvailable` by `booking.tickets`. This guarantees a booking can never be cancelled twice even under concurrent calls.

### 4.3 Consistent Error Contract
All errors flow through a centralized Express error middleware returning:
```json
{
  "error": {
    "code": "INSUFFICIENT_SEATS",
    "message": "Not enough seats available for this event.",
    "details": []
  }
}
```
Internal errors never expose stack traces or Prisma internals to clients.

---

## 5. TDD & Clock Abstraction

Because business rules depend on current time (`No past events`, `Cancel only before event starts`, `Upcoming events`), services accept an injectable `Clock` interface (`() => Date`, defaulting to `() => new Date()`). This keeps time-boundary unit tests 100% deterministic without flaky `sleep` calls or brittle global monkey-patching.

