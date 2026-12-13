# Engineering Decisions

Architecture Decision Records (ADRs) capturing the significant choices behind EventBook and the reasoning that drove them.

---

## ADR-001: Node.js + TypeScript + Express for the backend

**Context.** The assignment permits Node/TypeScript, Python, or Ruby. The user requested Node.js.

**Decision.** Use Node.js with strict TypeScript and Express.

**Rationale.** TypeScript gives compile-time safety across domain models, validation schemas, and API contracts. Express keeps the request pipeline explicit and easy to reason about. A layered `routes → controllers → services → repositories` split keeps concerns small and testable without the DI/decorator ceremony of a heavier framework.

---

## ADR-002: File-backed SQLite via Prisma

**Context.** A persistent (non-in-memory) relational/document database is required.

**Decision.** Use file-backed SQLite through Prisma ORM.

**Rationale.**
- Satisfies the "real, on-disk, persistent database" requirement; `:memory:` is never used at runtime.
- Zero external daemon — any reviewer can clone and run immediately.
- Full ACID transactions, unique constraints (`email`, `eventCode`), and foreign keys.
- A clean migration history (`prisma/migrations`).
- Portable: switching to PostgreSQL is a provider/datasource change, since repositories talk to Prisma, not raw SQL.

---

## ADR-003: Zod for request validation

**Context.** All endpoints need predictable, consistent `400` responses for malformed input.

**Decision.** Validate request bodies, params, and query strings with Zod schemas in a `validateRequest` middleware.

**Rationale.** Declarative schemas coerce and validate in one place, infer TypeScript types, and produce uniform error details that the central error handler formats. Validation runs before controllers, so services can trust their inputs.

---

## ADR-004: Consistent error contract via a central error handler

**Context.** Clients need machine-readable errors without leaking internals.

**Decision.** Throw typed `AppError` subclasses; a single Express error middleware maps them to `{ error: { code, message, details } }`.

**Rationale.** Centralising formatting removes duplication, guarantees HTTP status/`code` consistency, and ensures Prisma internals or stack traces are never returned to clients.

---

## ADR-005: Atomic, concurrency-safe seat accounting

**Context.** Two users can book the last seat simultaneously; naive read-then-write oversells.

**Decision.** Perform booking and cancellation inside `prisma.$transaction` using a **conditional `updateMany`** guard:
- Booking: `updateMany({ where: { id, seatsAvailable: { gte: tickets } }, data: { seatsAvailable: { decrement: tickets } } })`. If `count === 0`, abort with `409` and leave seats untouched.
- Cancellation: `updateMany({ where: { id, status: 'confirmed' }, data: { status: 'cancelled' } })`; only when `count === 1` do we increment seats.

**Rationale.** The database enforces the invariant atomically, so overselling and double-cancellation are impossible even under concurrent requests — independent of application-level locking.

---

## ADR-006: Injectable Clock for time-dependent rules

**Context.** "Upcoming events", "cannot book a past event", and "cancel only before start" all depend on the current time, which makes tests flaky and brittle if read directly from `new Date()`.

**Decision.** Services receive a `Clock` (`() => Date`), defaulting to `systemClock`.

**Rationale.** Tests inject a fixed clock to exercise boundaries deterministically with no `sleep` calls or global monkey-patching.

---

## ADR-007: Price snapshot on the booking record

**Context.** Admins can change an event's `ticketPrice` after bookings exist.

**Decision.** Persist `totalPrice = Number((event.ticketPrice * tickets).toFixed(2))` at booking time and never recompute from the live event price.

**Rationale.** Preserves the financial record of what the attendee actually agreed to pay, decoupled from later pricing changes.

---

## ADR-008: Admin accounts are seeded, not self-registered

**Context.** Admin endpoints exist, but public registration must not grant elevated privileges.

**Decision.** Public `POST /auth/register` always creates a `USER`. A documented seed script (`npm run seed`) provisions an admin (and a demo user + sample events).

**Rationale.** Prevents privilege escalation via open registration while still enabling reviewers/tests to obtain an admin account reproducibly.

---

## ADR-009: Deleting events with bookings is blocked

**Context.** `DELETE /events/:id` could orphan booking history.

**Decision.** Reject deletion (`409 Conflict`) when the event has existing bookings; allow deletion when it has none.

**Rationale.** Preserves booking/audit integrity. `GET /bookings/me` therefore always resolves its associated event.

---

## ADR-010: React 19 + Vite + Tailwind CSS v4 for the SPA

**Context.** The assignment mandates HTML5, CSS3, Tailwind CSS, and React.

**Decision.** React 19 SPA built with Vite and Tailwind CSS v4 (`@tailwindcss/vite`), routed with React Router.

**Rationale.** Matches the required stack exactly with fast tooling. Vite's dev proxy forwards `/api` to the backend so the SPA and API are same-origin in development, avoiding CORS friction. `tsc --noEmit` in the build script keeps the code strictly typed.

---

## ADR-011: JWT stored client-side and sent as a Bearer token

**Context.** The SPA needs to authenticate stateless API calls.

**Decision.** Persist the JWT in the browser and attach it as `Authorization: Bearer <token>` via a typed fetch client; `AuthContext` owns session state.

**Rationale.** Matches the stateless JWT model, keeps the API free of server-side session storage, and centralises auth handling in one context + client.
