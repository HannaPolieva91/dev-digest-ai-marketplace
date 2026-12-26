# Plan: task count
Status: approved
Spec: specs/task-count.md
Execution: multi-agent

## 1. Goal and non-goals
Add a `count` command. No filters, colours or JSON.

## 2. Assumptions and open questions
None.

## 3. Existing patterns to follow (file:line)
`openTasks` in `src/tasks.ts:10` is a pure rule; `src/cli.ts:10` selects the command.

## 4. Decision
A pure `countLine(tasks)` in `src/tasks.ts`, printed by the CLI.

## 5. Contracts
`countLine(tasks: Task[]): string` returns `<open> open of <total>`. Needs human approval: no.

## 6. Tasks
### T1 — count command
- Wave: 1
- Depends on: none
- Owned files: `src/tasks.ts`, `src/cli.ts`, `test/tasks.test.ts`
- Read-only context: `CLAUDE.md`
- Skills: engineering-paved-path:unit-testing — assert the returned text
- Requirements covered: AC-1, AC-2
- Acceptance criteria: `count` prints `1 open of 2` for one open task of two, and `0 open of 0` for an empty list
- Verification: `node --test test/*.test.ts` → all tests pass, including one per criterion
- Out of scope: `list` and `open`

## 7. Final verification and coverage
`node --test test/*.test.ts` (source: `CLAUDE.md`)
| Requirement | Task | How it is verified |
|---|---|---|
| AC-1 | T1 | unit test |
| AC-2 | T1 | unit test |
