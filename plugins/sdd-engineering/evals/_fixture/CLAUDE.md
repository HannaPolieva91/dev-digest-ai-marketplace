# tasklight

A small TypeScript library and CLI for a personal task list. No runtime dependencies.

- Test command: `node --test test/*.test.ts` (Node runs TypeScript directly; there is no build step).
- `src/tasks.ts` holds pure rules. It does no I/O and never reads the clock: callers pass `now`.
- `src/cli.ts` is the only file that reads the clock, arguments or the disk.
- Dates are ISO 8601 strings in UTC.
