# AI Usage

This document records **how AI assistance was used** while building EventBook, in the spirit of transparency expected by the assignment. Raw prompt history is archived unedited under [`../prompts/`](../prompts/).

## 1. Tooling

- **Assistant:** Trae AI (agentic coding assistant with a codebase-aware workspace).
- **Human owner:** the author, who directed the work, reviewed every change, and remains accountable for the final result.

## 2. Where AI helped

| Area | AI contribution | Human oversight |
|---|---|---|
| Documentation | Drafted assignment analysis, requirements, technical approach, and implementation plan. | Reviewed and adjusted scope; confirmed decisions on flagged ambiguities. |
| Scaffolding | Proposed the monorepo layout and the layered backend/frontend module structure. | Approved the architecture and directory conventions. |
| Tests (Red) | Authored failing unit/integration/component tests encoding each requirement. | Reviewed assertions for meaning vs. shallow coverage. |
| Implementation (Green) | Generated first-pass service/controller/repository and React components from the failing tests. | Reviewed logic, transactions, and edge cases; requested fixes. |
| Refactor | Suggested extractions (shared HTTP helpers, typed fetch client) and cleanup. | Verified behaviour stayed green after each refactor. |

## 3. Guardrails & working agreement

- **Test-first, always.** No production code was written before a failing test described the behaviour.
- **Human review gate.** Business rules — concurrency, price snapshots, ownership, past-event boundaries — were read and validated by the author, not accepted blind.
- **Explain, don't just emit.** Non-obvious decisions (atomic `updateMany` guards, injectable `Clock`) are documented in [ENGINEERING_DECISIONS.md](ENGINEERING_DECISIONS.md) so the reasoning is auditable.
- **Transparency in Git.** AI-assisted commits include a `Co-authored-by:` trailer.
- **No secrets.** Credentials/PII are redacted from the archived prompts; real `.env` files are gitignored.

## 4. Human judgement calls

The following were decided by the author (with AI input as advice), and are captured as ADRs:

- File-backed **SQLite** over Postgres/Mongo for zero-setup reproducibility.
- **Seed-script** admin provisioning instead of open admin registration.
- **Blocking** deletion of events that have bookings.
- **Price snapshot** semantics for bookings.
- Injectable **Clock** for deterministic time-boundary tests.

## 5. Prompt archive

Unedited AI session logs live in [`../prompts/`](../prompts/). See [`../prompts/README.md`](../prompts/README.md) for the archiving convention.

## 6. Limitations

AI can produce plausible-but-wrong code and overconfident tests. Every AI-authored artefact in this repository was therefore executed (`npm test`, `npm run lint`, `npm run build`) and read by the author before being accepted. Coverage numbers alone were not treated as proof of correctness.
