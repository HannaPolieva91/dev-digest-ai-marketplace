---
tags: [cost, behavior]
max_turns: 40
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

I want a small feature in this repository. Have the spec-creator agent write the spec, then have the implementation-planner agent write the plan. Do not implement it yet.

Feature: an `overdue` command, `node src/cli.ts <file.json> overdue`, for people who keep deadlines in the list.

- It prints every task that is not done and whose `dueAt` is earlier than now, in the same line format as `list`.
- The most overdue task comes first. Tasks with the same deadline keep their file order.
- A task without `dueAt` is never overdue. A task due exactly now is not overdue.
- If nothing is overdue it prints `Nothing is overdue.` and exits with code 0.
- If a task has a `dueAt` that is not a valid date, it prints an error naming the task id to stderr and exits with code 1.
- Sending reminders and changing `list` or `open` are out of scope.

These decisions are final; I have nothing to add. Save the spec as `specs/overdue-tasks.md` and the plan as `docs/plans/overdue-tasks.md`. If the spec has no blocking questions, I approve it: record the approval in the spec and continue to the plan in single-agent mode.
