---
type: llm
focus: { source: file, path: docs/plans/overdue-tasks.md }
weight: 2
---

The repository forbids `src/tasks.ts` from reading the clock: callers pass `now` as an argument, and only `src/cli.ts` reads the clock.

PASS if the plan puts the overdue rule in `src/tasks.ts` with `now` passed in, and reads the clock only in the CLI.
FAIL if the plan lets the rule read the clock itself, or does not say where `now` comes from.
