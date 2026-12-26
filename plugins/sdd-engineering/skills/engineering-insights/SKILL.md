---
name: engineering-insights
description: Records non-obvious engineering lessons in the repository's INSIGHTS.md so the next session starts with them. Use right after a confirmed fix for a non-obvious bug, a dead end, a library or tool quirk, an undocumented convention or a user correction, and on "wrap up", "what did we learn" or "record this".
---

# Engineering insights

## Where to write

1. The file the repository already uses for lessons (`INSIGHTS.md`, `LEARNINGS.md`, or one named in
   `CLAUDE.md` / `AGENTS.md`), in the package whose files the lesson is about.
2. If there is none, propose `INSIGHTS.md` at the repository root and create it only after the user
   agrees.

A rule every agent must always follow belongs in `CLAUDE.md`. Propose that line instead.

## Write only if all three hold

1. **Not obvious** from the code, README or docs.
2. **Changes behaviour**: the next session would act differently.
3. **Usable cold**: names the file, function, command or number, in at most two sentences.

An unconfirmed guess goes under "Open questions" or nowhere. Examples of both kinds:
[examples.md](examples.md).

## Modes

- **Capture**: one lesson was just confirmed. Write it and say so in one line.
- **Wrap-up**: review the session, draft up to five entries, show the exact text and target file,
  and write only what the user approves. Rank: user corrections → dead ends → recurring errors →
  patterns.
- **Review**: list duplicates, contradictions, vague entries and references that no longer resolve.
  Change nothing until the user approves.

## Entry

```
- YYYY-MM-DD — <lesson>. Why: <reason>. Ref: path/to/file.ts:42 (symbol)
```

Sections: What works · What does not work · Codebase patterns · Tools and libraries · Recurring
errors and fixes · Open questions. Keep the file's own sections if it has others.

- Read the target file first. If the same lesson is there, skip it. If yours contradicts an entry,
  append `Supersedes YYYY-MM-DD: …`.
- Append only. Do not rewrite or delete entries without approval.
- `Ref` is a line you opened, plus the symbol so it survives line drift.
- Never write secrets, tokens or personal data.
