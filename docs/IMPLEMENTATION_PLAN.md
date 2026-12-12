# Implementation Plan: Event Ticket Booking System

All work will follow strict **Test-Driven Development (Red → Green → Refactor)** with small, descriptive Git commits and AI co-authorship trailers (`Co-authored-by: ...`) on AI-assisted commits.

---

## Milestone 1: Fresh Git Repository, Workspace Bootstrap & Database Schema
- Initialize a brand-new Git repository inside the project root (`git init`) with proper `.gitignore`.
- Scaffold `backend/` (TypeScript, Express, Zod, Prisma + SQLite, Vitest, Supertest, ESLint/Prettier).
- Define `prisma/schema.prisma` (`User`, `Event`, `Booking`), generate initial migration, and create `prisma/seed.ts` for a default Admin user and sample upcoming events.
- Add health endpoint (`GET /api/health`) via Red-Green-Refactor to verify app + database connectivity.

## Milestone 2: Authentication & RBAC (TDD)
- **Red -> Green -> Refactor:**
  - `POST /api/auth/register`: input validation, password hashing, duplicate email -> `409`, safe user response (no `passwordHash`).
  - `POST /api/auth/login`: credential verification, JWT issuance, invalid credentials -> `401`.
  - Auth middleware (`authenticate`) and role guard (`authorizeRole('ADMIN')`): missing/invalid/expired tokens -> `401`, non-admin -> `403`.

## Milestone 3: Event Management & Search APIs (TDD)
- **Red -> Green -> Refactor:**
  - `POST /api/events` (Admin): field validation, future `dateTime` validation, unique `eventCode` enforcement (`409`).
  - `GET /api/events` (Protected): return upcoming events (`dateTime > now`) sorted chronologically.
  - `GET /api/events/search` (Protected): filter by `name`, `venue`, `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`), validating range bounds.
  - `PUT /api/events/:id` (Admin): update details, allow keeping own `eventCode`, reject colliding `eventCode` (`409`), `404` when missing.
  - `DELETE /api/events/:id` (Admin): delete event cleanly, handle missing (`404`) and referential integrity (`409` if bookings exist).
  - `POST /api/events/:id/add-seats` (Admin): positive integer validation, atomic seat increment.

## Milestone 4: Ticket Booking & Cancellation APIs (TDD)
- **Red -> Green -> Refactor:**
  - `POST /api/events/:id/book` (Protected): whole number `>= 1`, reject past events, reject insufficient seats without seat mutation, transactional seat decrement + booking record creation with price snapshot.
  - Concurrency test verifying parallel booking attempts cannot oversell seats.
  - `GET /api/bookings/me` (Protected): list authenticated user's bookings with event metadata.
  - `POST /api/bookings/:id/cancel` (Protected): owner-only enforcement (`403`), pre-event-start enforcement (`400`), prevent double cancellation (`409`), atomic status update + seat restoration.

## Milestone 5: Frontend SPA (React + Tailwind CSS) (TDD)
- Initialize `frontend/` (Vite + React + TypeScript + Tailwind CSS + React Router + Vitest + React Testing Library).
- **Red -> Green -> Refactor** for UI components and pages:
  - Auth state & Login / Register pages with validation and error feedback.
  - Upcoming Events Dashboard + Search & Filter bar (`name`, `venue`, `category`, date range, price range).
  - Event Card & Book Tickets flow (disabled "Book" button when sold out or event already started).
  - My Bookings page with booking status badges and conditional "Cancel" button.
  - Admin Dashboard/Controls (visible to `ADMIN` users) for Create/Edit/Delete Event and Add Seats.

## Milestone 6: Documentation, CI, Verification & Final Review
- Configure GitHub Actions workflow (`.github/workflows/ci.yml`) for backend + frontend lint, build, and automated tests.
- Capture live application screenshots and test report output.
- Complete remaining documentation: `README.md` (with mandatory `"My AI Usage"` section & screenshots), `docs/TESTING_STRATEGY.md`, `docs/ENGINEERING_DECISIONS.md`, `docs/AI_USAGE.md`, and update traceability matrix in `docs/REQUIREMENTS.md`.
- Run final end-to-end verification, conduct the Section 13 Interviewer Engineering Review, fix any high-priority issues, and verify clean Git history + `prompts/` archive.

