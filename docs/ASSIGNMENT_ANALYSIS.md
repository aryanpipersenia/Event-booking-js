# Assignment Analysis: Event Ticket Booking System

## 1. Assignment Context & Evaluation Purpose

- **Role:** Software Craftsperson Apprentice at Incubyte
- **Assignment Title:** TDD Kata: Event Ticket Booking System
- **Primary Objective:** Design, build, and test a full-stack Event Ticket Booking System that demonstrates engineering craftsmanship across RESTful API design, persistent relational/document database management, modern React + Tailwind frontend development, strict Test-Driven Development (TDD), clean architecture, Git discipline, and transparent AI-assisted workflows.

---

## 2. Alignment with Incubyte Job Description & Core Values

From the provided **Software Craftsperson Apprentice Job Description** and **TDD Kata Specification**, evaluators will specifically examine:

1. **Test-Driven Development (TDD) Discipline:**
   - Tests written *before* implementation following **Red → Green → Refactor**.
   - Visible Git commit history narrating the TDD progression (`test:` / Red, `feat:` / Green, `refactor:` / Refactor).
   - High, meaningful test coverage across domain logic, validation, API endpoints, database persistence, and frontend components.
2. **Software Craftsmanship & Clean Code:**
   - SOLID principles, separation of concerns, small focused functions, explicit error handling, no duplicated logic, and self-explanatory naming.
3. **Full-Stack Ownership & DevOps Mindset:**
   - Working backend + database + frontend SPA + CI pipeline (GitHub Actions) + reproducible local setup.
4. **Transparent AI Usage & Co-Authorship:**
   - AI co-author trailers (`Co-authored-by: ...`) on AI-assisted commits.
   - Dedicated `"My AI Usage"` section in `README.md` plus `docs/AI_USAGE.md`.
   - Unedited AI prompt/chat logs in `prompts/` at the repository root (with only credentials/PII/local paths redacted if needed).
5. **Fresh, Original Submission:**
   - Brand-new Git repository initialized after receiving this assignment, delivered via public GitHub repository or verified `.bundle` file.

---

## 3. Scope Breakdown

### 3.1 Mandatory Requirements

1. **Backend RESTful API**
   - Stack chosen from permitted options: **Node.js / TypeScript (Express or NestJS)**, Python (Django/FastAPI), or Ruby (Rails).
   - User-requested stack: **Node.js** (with TypeScript + Express).
   - **Persistent Database** (PostgreSQL, MongoDB, or SQLite — **in-memory databases are explicitly not sufficient**).
   - **Authentication & Authorization:**
     - `POST /api/auth/register` and `POST /api/auth/login`.
     - Token-based authentication (JWT) protecting Events and Bookings endpoints.
     - Role differentiation (`ADMIN` vs standard `USER`) for admin-only endpoints.
   - **Events Endpoints (Protected):**
     - `POST /api/events` (Admin only)
     - `GET /api/events` (Upcoming events)
     - `GET /api/events/search` (Filter by name, venue, category, date range, price range)
     - `PUT /api/events/:id` (Admin only)
     - `DELETE /api/events/:id` (Admin only)
   - **Bookings Endpoints (Protected):**
     - `POST /api/events/:id/book` (Body: `{ "tickets": N }`, decrements `seatsAvailable`)
     - `POST /api/events/:id/add-seats` (Body: `{ "seats": N }`, Admin only)
     - `GET /api/bookings/me` (Logged-in user's bookings)
     - `POST /api/bookings/:id/cancel` (Owner only)
   - **Event Data Model:** Unique ID, event code, name, venue, category (e.g., concert, conference, sports, theatre), date and time, ticket price, seats available.
   - **Business Rules:**
     - Unique event code on create and update.
     - Ticket count must be a whole number `>= 1` and `<= seatsAvailable`; invalid requests must fail cleanly without mutating seats.
     - Past events cannot be booked.
     - Booking record stores user, event, ticket count, total price (`ticketPriceAtBooking * tickets`), booking timestamp, and status (`confirmed` | `cancelled`).
     - Cancellation restricted to booking owner and only before event start; marks booking `cancelled`, returns tickets to `seatsAvailable`, and prevents double cancellation.

2. **Frontend SPA**
   - Must use **HTML5, CSS3, Tailwind CSS, and React**.
   - Registration and Login forms.
   - Dashboard / Homepage showing all upcoming events.
   - Search and filter UI (name, venue, category, date range, price range).
   - "Book" action per event allowing ticket quantity selection; **disabled when sold out (`seatsAvailable === 0`) or event has already started**.
   - "My Bookings" page displaying user's bookings with a "Cancel" button on cancellable bookings.
   - Admin UI/forms to create, update, delete events, and add seats.
   - Responsive, visually clean, accessible UX.

3. **Process, Documentation & Deliverables**
   - Git repository with frequent, descriptive TDD commits and AI co-authorship trailers.
   - `README.md` (overview, setup for backend & frontend, screenshots, `"My AI Usage"` section).
   - Test report showing test suite results.
   - `prompts/` directory containing raw AI session history.
   - Required engineering documentation under `docs/`.

### 3.2 Optional / Value-Add Items

- Live cloud deployment (Vercel / Netlify / Render / Heroku / AWS) — optional brownie points.
- GitHub Actions CI workflow (install, build, lint, test).

---

## 4. Constraints, Edge Cases & Failure Scenarios

### 4.1 Hard Constraints
- **No in-memory database** for application persistence (e.g., no plain JS arrays/Maps, no SQLite `:memory:` for runtime).
- **Exact frontend stack:** React + Tailwind CSS + HTML5 + CSS3.
- **Exact API routes & semantics:** Must match every specified path, HTTP method, and payload key (`tickets`, `seats`).
- **Fresh Git history:** First commit dated after assignment receipt; clear Red-Green-Refactor evidence.
- **Unedited `prompts/` logs:** Must not summarize or rewrite raw AI conversation logs.

### 4.2 Critical Edge Cases
1. **Concurrency / Race Condition on Booking:** Two users simultaneously booking the last remaining seats must not oversell (`seatsAvailable < 0`). Requires atomic conditional updates inside a database transaction.
2. **Updating Event with Unchanged Event Code:** `PUT /api/events/:id` keeping the event's own `eventCode` must succeed; changing it to another event's `eventCode` must fail with `409 Conflict`.
3. **Price Snapshot Integrity:** If an Admin updates `ticketPrice` after a booking is made, existing booking records must retain `ticketPriceAtBooking * tickets` (`totalPrice`), not dynamically recompute from the new price.
4. **Past Event Boundary:**
   - Booking an event whose `dateTime <= now` must be rejected (`400` / `422`).
   - Cancelling a booking when `event.dateTime <= now` must be rejected.
   - `GET /api/events` must return *upcoming* events (`dateTime > now`), not past events.
   - Creating an event with a past `dateTime` or negative `ticketPrice` / negative `seatsAvailable` should be validated and rejected cleanly.
5. **Non-Integer or Malformed Counts:** `tickets: 1.5`, `tickets: 0`, `tickets: -2`, `tickets: "abc"`, `seats: 0`, `seats: -10` must all fail validation (`400 Bad Request`) without mutating seats.
6. **Deleting an Event with Existing Bookings:** Foreign key integrity must be handled explicitly (either disallow deletion with `409 Conflict` when active bookings exist, or define clean referential behavior—flagged below under ambiguities).
7. **Double Cancellation:** Calling `POST /api/bookings/:id/cancel` twice on the same booking must reject the second call (`400` / `409`) and never double-credit `seatsAvailable`.
8. **Express Route Ordering:** `GET /api/events/search` must be registered before parameterized `GET /api/events/:id` (if `:id` route exists) so `"search"` is never treated as an ID.
9. **Date Range & Price Range Filtering:** Partial filters (only `minPrice`, only `maxPrice`, only `startDate`, only `endDate`), invalid ranges (`minPrice > maxPrice`), and case-insensitive substring matching for `name` / `venue` / `category`.
10. **Timezone Handling:** Dates stored and compared consistently in UTC ISO-8601 format (`Z`) while displayed cleanly in the user's local timezone on the frontend.

---

## 5. Identified Ambiguities (To Confirm Before Implementation)

1. **Database Engine Choice (Node.js):**
   - Assignment allows PostgreSQL, MongoDB, or SQLite (non-in-memory).
   - **Recommendation:** File-backed **SQLite** (e.g., `./data/booking.db` via Prisma + SQLite or `better-sqlite3` with SQL migrations) because it satisfies the relational database emphasis in the JD, supports ACID transactions for race-free seat booking, is genuinely persistent on disk (not in-memory), and runs out-of-the-box on any reviewer's machine without requiring a separate PostgreSQL server or Docker. (We can also support `DATABASE_URL` cleanly via Prisma/driver if PostgreSQL is ever desired.)
2. **Admin Account Creation / Provisioning:**
   - How should an Admin user obtain the `ADMIN` role?
   - **Recommendation:** Public `POST /api/auth/register` always creates a standard `USER` (preventing privilege escalation), while an explicit seed script (`npm run seed`) creates a documented Admin account (plus optional demo upcoming events) for local evaluation and testing, and/or environment-configured admin seeding.
3. **Deleting an Event with Existing Bookings (`DELETE /api/events/:id`):**
   - Should deleting an event that already has confirmed bookings be blocked (`409 Conflict`) to preserve booking history, or allowed (and what happens to `GET /api/bookings/me`)?
   - **Recommendation:** Reject deleting an event that has existing bookings (or confirmed bookings) with a clear `409 Conflict` error to preserve financial/booking audit integrity, while allowing deletion of events with no bookings.
4. **Updating `seatsAvailable` via `PUT /api/events/:id` vs `POST /api/events/:id/add-seats`:**
   - Can `PUT /api/events/:id` update general metadata (`name`, `venue`, `category`, `dateTime`, `ticketPrice`, `eventCode`, and optionally `seatsAvailable >= 0`), while `POST /api/events/:id/add-seats` specifically increments `seatsAvailable` atomically?
   - **Recommendation:** Support updating event details via `PUT /api/events/:id` (validating non-negative seats if provided) and atomic seat increment via `POST /api/events/:id/add-seats`.
5. **Creating Past Events:**
   - Should `POST /api/events` reject events scheduled in the past?
   - **Recommendation:** Yes, reject creating an event with `dateTime <= now` (`400 Bad Request`). (In tests, past-event booking/cancellation behavior can still be tested deterministically using injected clock/time providers or controlled DB timestamps.)
6. **GitHub Repository Setup:**
   - Do you already have a blank GitHub repository created to connect as `origin`, or should we initialize the local Git repo first and push once you share the remote URL?

