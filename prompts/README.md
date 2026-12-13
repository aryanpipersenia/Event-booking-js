# AI Session Archive

This directory holds the **raw, unedited AI prompt/chat logs** that were used to build EventBook, as required by the assignment ("Unedited `prompts/` logs — must not summarize or rewrite raw AI conversation logs").

## Convention

- One file per session, named `session-<NN>-<short-topic>.md` (or `.txt`).
- Paste the transcript **verbatim** — do not summarize, rewrite, or reorder.
- Redact only what is necessary: credentials, tokens, PII, and local absolute paths. Redactions should be marked, e.g. `[REDACTED: API key]`.
- Add a short header at the top of each file with the date, tool/assistant, and the goal of the session.

## Suggested header template

```markdown
# Session <NN> — <topic>
- Date: YYYY-MM-DD
- Assistant: <tool/model>
- Goal: <one-line objective>
- Outcome: <what was produced>

---

<verbatim transcript>
```

## Sessions

| File | Topic |
|---|---|
| _Add exported transcripts here_ | _…_ |

> **Note for the author:** export your real session transcripts from the AI tooling and drop them in this folder following the convention above. They are intentionally not generated automatically so that the logs remain genuine and unedited.
