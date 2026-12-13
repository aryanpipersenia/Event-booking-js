# EventBook — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built as a TDD kata for the Incubyte Software Craftsperson Apprentice assignment. It ships a RESTful API (Node.js + TypeScript + Express + Prisma + SQLite), a React + Tailwind CSS single-page app, and a GitHub Actions CI pipeline — all developed test-first with a Red → Green → Refactor rhythm.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
  - [1. Backend API](#1-backend-api)
  - [2. Frontend SPA](#2-frontend-spa)
- [Seeded Accounts](#seeded-accounts)
- [API Reference](#api-reference)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [My Work vs AI Work](#my-work-vs-ai-work)
- [My AI Usage](#my-ai-usage)
- [Documentation](#documentation)

---

## Overview

EventBook lets organisers publish upcoming events and lets attendees browse, search, book, and cancel tickets — with strict server-side business rules (no overselling, no booking past events, owner-only cancellations) enforced inside atomic database transactions.

The project deliberately favours a **small, explicit layered architecture** (`routes → controllers → services → repositories`) over heavy framework magic so that each responsibility is easy to read, test, and reason about.

---

## Features

### Authentication & Authorization
- Registration with server-side validation, password hashing (`bcryptjs`), and duplicate-email rejection (`409`).
- Login issuing a signed JWT plus a safe user profile (never exposes the password hash).
- JWT Bearer authentication middleware protecting all events/bookings endpoints.
- Role-based access control (`USER` vs `ADMIN`) for admin-only endpoints (`403` for non-admins).

### Event Management
- Admin-only create / update / delete events with unique `eventCode` enforcement.
- Public (protected) listing of **upcoming** events, ordered chronologically.
- Rich search & filtering by `name`, `venue`, `category`, date range, and price range.
- Atomic "add seats" endpoint.

### Ticket Booking & Cancellation
- Transactional booking with price snapshot (`totalPrice = ticketPrice × tickets`).
- Hard guards: whole-number tickets `>= 1`, `tickets <= seatsAvailable`, and no booking of past events — all validated **without mutating seats** on failure.
- Concurrency-safe seat decrement (`updateMany` guard inside `prisma.$transaction`) preventing overselling.
- "My Bookings" listing and owner-only cancellation with double-cancel protection and seat restoration.

### Frontend SPA
- Register / Login pages with client-side validation, API error surfacing, loading and disabled states.
- Dashboard of upcoming events with search & filter controls.
- Book tickets modal; the **Book** button is disabled when an event is sold out or has already started.
- "My Bookings" page with status badges and a **Cancel** action enabled only for confirmed future bookings.
- Admin-only management panel (create / edit / delete events, add seats).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend runtime | Node.js + TypeScript (strict) |
| Backend framework | Express.js |
| Database / ORM | SQLite (file-backed, persistent) + Prisma |
| Validation | Zod |
| Auth | `bcryptjs` + `jsonwebtoken` (JWT) |
| Backend testing | Vitest + Supertest |
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS v4 + React Router |
| Frontend testing | Vitest + React Testing Library + `@testing-library/user-event` |
| Code quality / CI | ESLint + Prettier + GitHub Actions |

---

## Repository Structure

```text
.
├── .github/workflows/ci.yml      # Lint + build + test on push / PR
├── backend/
│   ├── prisma/                   # schema.prisma, migrations, seed.ts
│   ├── src/
│   │   ├── config/               # env validation, clock provider, prisma client
│   │   ├── errors/               # AppError hierarchy
│   │   ├── middleware/           # authenticate, validateRequest, errorHandler
│   │   ├── modules/              # auth | events | bookings (routes→controller→service→repository)
│   │   ├── app.ts                # Express app factory (testable without a port)
│   │   └── server.ts             # process entry point
│   └── tests/                    # unit/ and integration/ suites
├── frontend/
│   └── src/
│       ├── api/                  # typed fetch client + auth/events/bookings modules
│       ├── components/           # Navbar, EventCard, modals, search bar
│       ├── context/              # AuthContext (token + user session)
│       ├── pages/                # Login, Register, Events, MyBookings, AdminEvents
│       └── tests/                # React Testing Library suites
├── docs/                         # analysis, requirements, plan, decisions, AI usage
├── prompts/                      # AI session archive (see prompts/README.md)
└── README.md
```

---

## Prerequisites

- **Node.js 20+** and npm
- No database server required — SQLite is file-backed and created on first migration.

---

## Getting Started

Run the backend and frontend in two separate terminals.

### 1. Backend API

```bash
cd backend
cp .env.example .env          # then edit JWT_SECRET if you wish
npm install
npx prisma generate
npx prisma migrate dev        # creates the SQLite database + schema
npm run seed                  # seeds an admin, a demo user, and sample events
npm run dev                   # http://localhost:4000
```

Health check: `GET http://localhost:4000/api/health` → `{ "status": "ok", "database": "connected" }`.

Useful scripts:

| Script | Purpose |
|---|---|
| `npm run dev` | Start the API with hot reload (`tsx watch`) |
| `npm run build` | Type-check and compile to `dist/` |
| `npm start` | Run the compiled server |
| `npm test` | Run the Vitest unit + integration suites |
| `npm run test:coverage` | Run tests with V8 coverage report |
| `npm run lint` | ESLint over `src` and `tests` |
| `npm run seed` | Seed admin/user accounts and sample events |

### 2. Frontend SPA

```bash
cd frontend
cp .env.example .env          # VITE_API_BASE_URL=/api (proxied to the backend)
npm install
npm run dev                   # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:4000`, so the SPA and API are same-origin during development.

| Script | Purpose |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check (`tsc --noEmit`) and produce a production build |
| `npm run preview` | Preview the production build |
| `npm test` | Run the Vitest component/page suites |
| `npm run lint` | ESLint over `src` and `tests` |

---

## Seeded Accounts

`npm run seed` provisions the following (values configurable via `backend/.env`):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@eventbook.local` | `Admin@12345` |
| User | `user@eventbook.local` | `User@12345` |

Public registration always creates a standard `USER` (preventing privilege escalation); admins are only created through the seed script.

---

## API Reference

Base URL: `/api`. Protected routes require `Authorization: Bearer <token>`.

| Method | Path | Access | Body / Query | Success | Notable errors |
|---|---|---|---|---|---|
| `POST` | `/auth/register` | Public | `{ name, email, password }` | `201` | `400`, `409` duplicate email |
| `POST` | `/auth/login` | Public | `{ email, password }` | `200` | `400`, `401` |
| `GET` | `/events` | Protected | — | `200` | `401` |
| `GET` | `/events/search` | Protected | `?name=&venue=&category=&startDate=&endDate=&minPrice=&maxPrice=` | `200` | `400` invalid range, `401` |
| `POST` | `/events` | Admin | `{ eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable }` | `201` | `400`, `401`, `403`, `409` |
| `PUT` | `/events/:id` | Admin | partial event fields | `200` | `400`, `401`, `403`, `404`, `409` |
| `DELETE` | `/events/:id` | Admin | — | `200` | `401`, `403`, `404`, `409` (has bookings) |
| `POST` | `/events/:id/add-seats` | Admin | `{ seats }` | `200` | `400`, `401`, `403`, `404` |
| `POST` | `/events/:id/book` | Protected | `{ tickets }` | `201` | `400` invalid/past, `401`, `404`, `409` insufficient |
| `GET` | `/bookings/me` | Protected | — | `200` | `401` |
| `POST` | `/bookings/:id/cancel` | Protected | — | `200` | `400` started, `401`, `403`, `404`, `409` |

Errors use a consistent shape:

```json
{
  "error": {
    "code": "INSUFFICIENT_SEATS",
    "message": "Not enough seats available for this event.",
    "details": []
  }
}
```

---

## Testing

Both workspaces use **Vitest**, and the suites are written test-first.

```bash
# Backend — 49 tests (unit + integration against a real SQLite test DB)
cd backend && npm test

# Frontend — 8 tests (component + page behaviour)
cd frontend && npm test
```

- **Backend unit tests** cover service business rules with an injected `Clock`, so time-boundary logic is deterministic.
- **Backend integration tests** exercise the real Express app via Supertest against a file-backed SQLite database, including concurrency and cancellation edge cases.
- **Frontend tests** drive components with React Testing Library and `user-event`, asserting validation, disabled states, and API integration boundaries.

See [docs/TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md) for the full strategy.

---

## Screenshots

Captured from the running application (authenticated as the seeded admin account).

### Sign in
![Sign in page](docs/screenshots/login.png)

### Register
![Register page](docs/screenshots/register.png)

### Upcoming events dashboard
![Upcoming events dashboard](docs/screenshots/events-dashboard.png)

### Search & filter
![Event search and filtering by category](docs/screenshots/events-search.png)

### Book tickets
![Book tickets modal](docs/screenshots/booking-modal.png)

### My bookings
![My bookings with confirmed and cancelled tickets](docs/screenshots/my-bookings.png)

### Admin panel
![Admin event management](docs/screenshots/admin-events.png)

---

## My Work vs AI Work

This project was built with AI assistance, but engineering ownership, decisions, and review stayed with me. The table below makes the split explicit.

| Workstream | My work (human author) | AI assistance |
|---|---|---|
| Requirements & scope | Defined features, business rules, and edge cases from the assignment | Drafted the analysis, requirements, and traceability matrix |
| Architecture & stack | Chose Node/TypeScript/Express/Prisma/SQLite + React/Tailwind; approved the layered design | Proposed the monorepo layout and module boundaries |
| Data model | Reviewed the schema, constraints, and the price-snapshot rule | Generated the Prisma schema, migrations, and seed script |
| Backend implementation | Reviewed business rules, transactions, and the error contract | Wrote first-pass services, controllers, and repositories |
| Backend tests | Directed coverage; reviewed assertions for meaning over volume | Authored the unit + integration suites (49 tests) |
| Frontend implementation | Approved UX flows, states, and accessibility | Generated pages, components, and the typed API client |
| Frontend tests | Reviewed interaction coverage | Authored the RTL component/page tests (8 tests) |
| CI / quality gates | Set the definition of done | Authored the GitHub Actions workflow |
| Documentation | Directed content and performed the final review | Drafted the README, testing strategy, and ADRs |
| Verification & QA | Ran the app, performed end-to-end smoke tests, and captured the screenshots | Flagged edge cases (concurrency, past-event, double-cancel) |

**Attribution at a glance**

| Signal | Value |
|---|---|
| Total commits | 16 |
| Commits crediting Codex as co-author | 6 (≈38%) |
| Commits authored without a Codex credit | 10 |
| Test-first (`test:` → `feat:`/`refactor:`) pairs | 5 |
| Backend tests / Frontend tests | 49 / 8 |

---

## My AI Usage

This project was built with AI assistance (**Trae AI**) while keeping engineering ownership human-driven. AI was used for:

- Drafting the initial documentation (assignment analysis, requirements, technical approach, plan).
- Scaffolding the layered backend/frontend structure and generating first-pass implementations from failing tests.
- Writing and refining tests, and reviewing transactions/concurrency handling.

**Guardrails applied:**

- Tests were written *before* implementation (Red → Green → Refactor) and reviewed for meaningful assertions rather than shallow coverage.
- All AI-assisted commits carry a `Co-authored-by:` trailer for transparency.
- Raw AI session prompts are archived unedited under [`prompts/`](prompts/), with only credentials/PII redacted.

A fuller account lives in [docs/AI_USAGE.md](docs/AI_USAGE.md).

---

## Documentation

- [docs/ASSIGNMENT_ANALYSIS.md](docs/ASSIGNMENT_ANALYSIS.md) — assignment breakdown, constraints, ambiguities
- [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) — functional/non-functional requirements + traceability matrix
- [docs/TECHNICAL_APPROACH.md](docs/TECHNICAL_APPROACH.md) — stack rationale, schema, API design, transactions
- [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) — milestone plan
- [docs/ENGINEERING_DECISIONS.md](docs/ENGINEERING_DECISIONS.md) — architecture decision records
- [docs/TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md) — testing approach
- [docs/AI_USAGE.md](docs/AI_USAGE.md) — how AI was used
