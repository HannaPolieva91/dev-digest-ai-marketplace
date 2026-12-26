---
name: unit-testing
description: Rules for hermetic unit tests in TypeScript (Vitest or Jest). Use when writing, fixing or reviewing a *.test.ts file. Covers a fixed clock, cleanup after every test, mocks only at I/O boundaries, fake LLM providers, no snapshots of dynamic output, and an expected-behaviour comment before each assertion. Not for component tests (react-testing-library), integration tests against a real database, or browser flows.
---

# Unit testing

The repository's own testing guide, `CLAUDE.md` and existing tests win over this skill. Use its
runner, folder layout and fakes; examples here use Vitest, and Jest has the same calls under `jest`.

## 1. Fixed clock

- Code that reads the time or uses timers: `vi.useFakeTimers()` and
  `vi.setSystemTime(new Date('2026-01-15T10:00:00Z'))`. Use a literal UTC instant.
- Advance time explicitly (`vi.advanceTimersByTime(ms)`), never with a real wait.
- Expected dates are literals, not recomputed with the code's own logic.
- If the code accepts a clock or `now` argument, pass a fixed value instead.

## 2. Cleanup after every test

Undo in `afterEach` whatever a test changed: `vi.useRealTimers()`, `vi.restoreAllMocks()`,
`vi.unstubAllGlobals()`, `vi.unstubAllEnvs()`, temp directories, servers and processes. Build
fixtures in a factory or `beforeEach`; do not share mutable state. No `.only`, `.skip`, raised
timeouts or retries to make a test pass.

## 3. Mock only I/O boundaries

- Boundaries: network, LLM, git, the file system outside a temp directory, secrets, email.
- Use the repository's existing fakes, wired through its dependency injection.
- Do not mock your own services or helpers. If the code cannot be tested without that, report it.
- A real temp directory beats a mocked `fs`.
- Assert the outcome. Assert a mock call only when the call itself is the contract.

## 4. LLMs only through a fake

No unit test reaches a real model or needs an API key. Fixtures are small, hand-written and valid
against the request schema. Cover invalid output, refusal and timeout with a fake that returns or
throws them.

## 5. No snapshots of dynamic output

No snapshots of times, IDs, random values, costs, paths or model text. Assert the fields that
matter. Never update a snapshot only to get green.

## 6. Say what must hold

Put a comment with the expected behaviour above each assertion, written from the requirement:

```ts
// Expected: only the item inside the date range is returned.
expect(result.map((r) => r.id)).toEqual(['b']);
```

If the value could only come from the implementation, mark it: `// Expected (characterization): …`.

## Before finishing

- [ ] Clock fixed and restored; every stub, spy and temp directory undone.
- [ ] Only I/O boundaries mocked; outcomes asserted.
- [ ] Each test has a code change that would make it fail.
- [ ] The tests were run, and the result is reported as it was.
