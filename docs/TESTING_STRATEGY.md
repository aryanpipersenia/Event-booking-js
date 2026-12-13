# Testing Strategy

## 1. Philosophy

Every requirement in [REQUIREMENTS.md](REQUIREMENTS.md) is expressed as an executable test before it is implemented. Development followed a strict **Red → Green → Refactor** cycle:

1. **Red** — write a failing test that encodes the next behaviour.
2. **Green** — write the minimal production code to make it pass.
3. **Refactor** — improve structure without changing behaviour, with the safety net of the passing suite.

The Git history narrates this rhythm through `test:` (Red), `feat:` (Green), and `refactor:` commits.

## 2. Test Pyramid

| Level | Location | Tooling | Scope |
|---|---|---|---|
| Unit | `backend/tests/unit/` | Vitest | Service business rules in isolation, using an injected `Clock` and mocked repositories |
| Integration / API | `backend/tests/integration/` | Vitest + Supertest | Real Express app + real file-backed SQLite database over HTTP |
| Component / Page | `frontend/tests/` | Vitest + React Testing Library + `user-event` | User-visible behaviour of React components and pages |

### Backend unit tests
Target domain rules that are awkward to exercise end-to-end:
- `authService` — password hashing, credential verification, duplicate-email conflict.
- `eventService` — past-date rejection, unique `eventCode` handling on create/update.
- `bookingService` — ticket-count validation, insufficient-seat rejection, cancellation ownership rules.
- `authMiddleware` — token parsing/verification and role guards.

Time-dependent rules use an **injectable `Clock`** (`() => Date`) so that "upcoming", "already started", and "past event" boundaries are tested deterministically with fixed timestamps — no `sleep` calls or brittle clock patching.

### Backend integration tests
Run the full HTTP stack via Supertest against an isolated **file-backed** SQLite database (`test.db`) that is migrated in `tests/globalSetup.ts` and truncated between tests. This validates:
- Status codes and the consistent error payload contract.
- Persistence and referential behaviour against a real database.
- Concurrency: parallel booking attempts cannot oversell the last seat.
- Price snapshot integrity when an event price changes after a booking.

### Frontend tests
Drive components with `user-event` and assert on observable behaviour:
- Login/Register submit behaviour, client-side validation, and API error display.
- Event card **Book** button disabled when sold out or the event has started.
- Search & filter flow refreshing event data.
- My Bookings cancel affordance limited to confirmed future bookings.
- Admin create-event and add-seats flows.

## 3. Coverage

`npm run test:coverage` produces a V8 coverage report (`text`, `json-summary`, `html`). Coverage targets service, middleware, controller, and utility modules; `src/server.ts` and type-only files are excluded.

```bash
cd backend && npm run test:coverage
```

## 4. Current Results

| Suite | Command | Tests |
|---|---|---|
| Backend (unit + integration) | `cd backend && npm test` | 49 passing |
| Frontend (component + page) | `cd frontend && npm test` | 8 passing |

## 5. Continuous Integration

[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) runs on every push and pull request to `main`:

- **Backend job:** install → `prisma generate` → lint → build → test (with a CI `DATABASE_URL`/`JWT_SECRET`).
- **Frontend job:** install → lint → build → test.

Both jobs must pass before a change is considered complete.

## 6. Manual Verification Checklist

- [ ] `GET /api/health` returns `{ "status": "ok" }`.
- [ ] Register → Login → token persisted across reloads.
- [ ] Create an event as admin; verify it appears in the dashboard.
- [ ] Book tickets; verify seats decrement and the booking appears in My Bookings.
- [ ] Cancel a booking; verify seats are restored and the booking shows `cancelled`.
- [ ] Verify the Book button is disabled for sold-out and started events.
- [ ] Verify a non-admin cannot reach the admin panel or admin endpoints.
