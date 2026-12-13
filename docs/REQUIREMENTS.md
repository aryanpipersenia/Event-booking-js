# Requirements Specification: Event Ticket Booking System

## 1. Functional Requirements

### 1.1 Authentication & User Management
- **FR-AUTH-01:** Users can register with name, email, and password via `POST /api/auth/register`.
- **FR-AUTH-02:** Passwords must be securely hashed before persistence; duplicate email registration must be rejected with `409 Conflict`.
- **FR-AUTH-03:** Users can log in with email and password via `POST /api/auth/login` and receive a signed JWT access token plus safe user profile (`id`, `name`, `email`, `role`).
- **FR-AUTH-04:** Invalid credentials must return `401 Unauthorized` with a consistent error payload without leaking whether the email exists.
- **FR-AUTH-05:** Protected endpoints must require a valid `Authorization: Bearer <token>` header and reject missing, malformed, or expired tokens with `401 Unauthorized`.
- **FR-AUTH-06:** Admin-only endpoints must reject authenticated non-admin (`USER`) requests with `403 Forbidden`.

### 1.2 Event Management
- **FR-EVT-01:** Every event must store: `id` (unique), `eventCode` (unique), `name`, `venue`, `category` (e.g., `concert`, `conference`, `sports`, `theatre`), `dateTime` (ISO-8601 UTC), `ticketPrice` (`>= 0`), and `seatsAvailable` (integer `>= 0`).
- **FR-EVT-02:** `POST /api/events` (Admin only) creates a new event after validating all fields and enforcing unique `eventCode`.
- **FR-EVT-03:** `GET /api/events` (Protected) returns all upcoming events (`dateTime > now`), ordered chronologically by `dateTime` ascending.
- **FR-EVT-04:** `GET /api/events/search` (Protected) searches/filters upcoming events (or events matching filters—see scope note) by `name`, `venue`, `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).
- **FR-EVT-05:** `PUT /api/events/:id` (Admin only) updates an existing event's details, enforcing unique `eventCode` (excluding the event itself) and returning `404 Not Found` if the event does not exist.
- **FR-EVT-06:** `DELETE /api/events/:id` (Admin only) deletes an event by ID, returning `404 Not Found` if missing (and safeguarding referential integrity if bookings exist).
- **FR-EVT-07:** `POST /api/events/:id/add-seats` (Admin only) accepts `{ "seats": <positive integer> }` and atomically increases `seatsAvailable` by that amount.

### 1.3 Ticket Booking & Cancellation
- **FR-BKG-01:** `POST /api/events/:id/book` (Protected) accepts `{ "tickets": <integer >= 1> }`.
- **FR-BKG-02:** Booking must reject non-integer, zero, or negative ticket counts (`400 Bad Request`) without modifying `seatsAvailable`.
- **FR-BKG-03:** Booking must reject requests where `tickets > seatsAvailable` (`409 Conflict` or `400 Bad Request`) without modifying `seatsAvailable`.
- **FR-BKG-04:** Booking must reject events whose `dateTime` has already passed (`400 Bad Request` / `422 Unprocessable Entity`).
- **FR-BKG-05:** Successful booking atomically decrements `seatsAvailable` by `tickets` and persists a booking record containing: `id`, `userId`, `eventId`, `tickets`, `totalPrice` (`ticketPrice * tickets` at booking time), `bookedAt`, and `status = "confirmed"`.
- **FR-BKG-06:** `GET /api/bookings/me` (Protected) returns all bookings belonging to the authenticated user along with associated event summary details.
- **FR-BKG-07:** `POST /api/bookings/:id/cancel` (Protected) allows cancellation **only** if:
  - the authenticated user owns the booking (`403 Forbidden` otherwise),
  - the booking status is currently `"confirmed"` (cannot cancel twice -> `409 Conflict` / `400 Bad Request`),
  - the associated event has not yet started (`event.dateTime > now` -> otherwise `400 Bad Request`).
- **FR-BKG-08:** Successful cancellation atomically marks the booking status as `"cancelled"` and increments the event's `seatsAvailable` by `booking.tickets`.

### 1.4 Frontend SPA (React + Tailwind CSS)
- **FR-FE-01:** Registration and Login views with client-side validation, server error display, loading states, and JWT session persistence.
- **FR-FE-02:** Protected Dashboard / Homepage listing upcoming events with event code, name, venue, category, formatted date/time, ticket price, and seats available.
- **FR-FE-03:** Search and filter controls supporting name, venue, category, date range, and price range queries backed by `GET /api/events/search`.
- **FR-FE-04:** Event booking interaction ("Book" button + ticket quantity input/modal) that disables the "Book" button when `seatsAvailable === 0` (sold out) or `dateTime <= now` (already started), and refreshes event/seat counts after booking.
- **FR-FE-05:** "My Bookings" page displaying user's bookings (event info, ticket count, total price, booking timestamp, status badge) with a "Cancel" button enabled only for confirmed bookings of future events.
- **FR-FE-06:** Admin-only UI panel/routes (visible only to `ADMIN` users) for creating, updating, deleting events, and adding seats.

---

## 2. Non-Functional Requirements

- **NFR-01 (Persistence):** Must use a real persistent database stored on disk (not in-memory).
- **NFR-02 (Data Integrity & Concurrency):** Seat decrements and increments must execute inside atomic database transactions to prevent overselling under concurrent requests.
- **NFR-03 (Security):** Password hashing (`bcryptjs` or `argon2`), JWT signing via environment variable secret, input schema validation, parameterized database queries, CORS configuration, and no stack trace/internal leak in error responses.
- **NFR-04 (Code Quality):** Strict TypeScript, SOLID modular architecture (routes → controllers → services → repositories), small single-purpose functions, consistent error hierarchy.
- **NFR-05 (Testability & TDD):** Comprehensive unit, integration/API, and frontend component tests written test-first with high coverage.
- **NFR-06 (Reproducibility & CI):** Clean `.env.example`, deterministic setup instructions in `README.md`, automated GitHub Actions CI running lint, build, and tests.

---

## 3. Requirement Traceability Matrix

| Requirement | Implementation | Test Case | Status |
|---|---|---|---|
| FR-AUTH-01: User registration | `auth.controller.ts`, `auth.service.ts`, `auth.repository.ts` | `tests/integration/auth.test.ts` | Done |
| FR-AUTH-02: Password hashing & duplicate email check | `auth.service.ts`, `auth.repository.ts` | `tests/unit/authService.test.ts`, `tests/integration/auth.test.ts` | Done |
| FR-AUTH-03: User login & JWT issuance | `auth.controller.ts`, `auth.service.ts` | `tests/integration/auth.test.ts` | Done |
| FR-AUTH-04: Invalid credentials rejection (`401`) | `auth.service.ts` | `tests/unit/authService.test.ts`, `tests/integration/auth.test.ts` | Done |
| FR-AUTH-05: JWT authentication middleware | `middleware/authenticate.ts` | `tests/unit/authMiddleware.test.ts`, `tests/integration/auth.test.ts` | Done |
| FR-AUTH-06: Admin RBAC authorization middleware | `middleware/authenticate.ts` (`authorizeRole`) | `tests/unit/authMiddleware.test.ts`, `tests/integration/events.test.ts` | Done |
| FR-EVT-01: Event model & schema constraints | `prisma/schema.prisma`, `event.schemas.ts` | `tests/integration/events.test.ts` | Done |
| FR-EVT-02: Create event & unique eventCode (`POST /api/events`) | `event.controller.ts`, `event.service.ts`, `event.repository.ts` | `tests/unit/eventService.test.ts`, `tests/integration/events.test.ts` | Done |
| FR-EVT-03: List upcoming events (`GET /api/events`) | `event.service.ts`, `event.repository.ts` | `tests/integration/events.test.ts` | Done |
| FR-EVT-04: Search & filter events (`GET /api/events/search`) | `event.service.ts`, `event.repository.ts` | `tests/integration/eventSearch.test.ts` | Done |
| FR-EVT-05: Update event & unique code check (`PUT /api/events/:id`) | `event.service.ts`, `event.repository.ts` | `tests/unit/eventService.test.ts`, `tests/integration/events.test.ts` | Done |
| FR-EVT-06: Delete event (`DELETE /api/events/:id`) | `event.service.ts`, `event.repository.ts` | `tests/integration/events.test.ts` | Done |
| FR-EVT-07: Add seats atomically (`POST /api/events/:id/add-seats`) | `event.service.ts`, `event.repository.ts` | `tests/integration/events.test.ts` | Done |
| FR-BKG-01: Book tickets endpoint (`POST /api/events/:id/book`) | `booking.controller.ts`, `booking.service.ts` | `tests/integration/bookings.test.ts` | Done |
| FR-BKG-02: Whole number `>= 1` ticket validation | `booking.schemas.ts`, `booking.service.ts` | `tests/unit/bookingService.test.ts`, `tests/integration/bookings.test.ts` | Done |
| FR-BKG-03: Reject exceeding `seatsAvailable` without mutation | `booking.service.ts`, `booking.repository.ts` | `tests/unit/bookingService.test.ts`, `tests/integration/bookings.test.ts` | Done |
| FR-BKG-04: Reject booking past events | `booking.service.ts` (injected `Clock`) | `tests/unit/bookingService.test.ts`, `tests/integration/bookings.test.ts` | Done |
| FR-BKG-05: Transactional booking record & totalPrice snapshot | `booking.repository.ts` | `tests/integration/bookings.test.ts` | Done |
| FR-BKG-06: View user's bookings (`GET /api/bookings/me`) | `booking.service.ts`, `booking.repository.ts` | `tests/integration/bookings.test.ts` | Done |
| FR-BKG-07: Cancel booking ownership, timing, double-cancel rules | `booking.service.ts` | `tests/unit/bookingService.test.ts`, `tests/integration/bookings.test.ts` | Done |
| FR-BKG-08: Transactional cancellation & seat restoration | `booking.repository.ts` | `tests/integration/bookings.test.ts` | Done |
| FR-FE-01: Register & Login UI | `pages/RegisterPage.tsx`, `pages/LoginPage.tsx`, `context/AuthContext.tsx` | `tests/AuthForms.test.tsx` | Done |
| FR-FE-02: Upcoming Events Dashboard | `pages/EventsPage.tsx`, `components/EventCard.tsx` | `tests/EventsDashboard.test.tsx`, `tests/EventCard.test.tsx` | Done |
| FR-FE-03: Event Search & Filter UI | `components/EventSearchBar.tsx`, `pages/EventsPage.tsx` | `tests/EventsDashboard.test.tsx` | Done |
| FR-FE-04: Booking flow & disabled Book state | `components/BookTicketsModal.tsx`, `components/EventCard.tsx` | `tests/EventCard.test.tsx`, `tests/EventsDashboard.test.tsx` | Done |
| FR-FE-05: My Bookings & Cancel flow | `pages/MyBookingsPage.tsx` | `tests/MyBookingsPage.test.tsx` | Done |
| FR-FE-06: Admin Event & Seat Management UI | `pages/AdminEventsPage.tsx`, `components/EventFormModal.tsx`, `components/AddSeatsModal.tsx` | `tests/AdminEventsPage.test.tsx` | Done |

