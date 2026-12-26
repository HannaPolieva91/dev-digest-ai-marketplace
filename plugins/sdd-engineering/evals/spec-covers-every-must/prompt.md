---
tags: [behavior]
max_turns: 25
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

Ask the spec-creator agent for a spec and save it as `specs/snooze.md`. I am leaving now and cannot answer questions today, so write the draft with what you have.

Feature: `node src/cli.ts <file.json> snooze <id> <days>` moves the deadline of one task.

Mandatory:
- It adds the given number of whole days to the task's `dueAt` and saves the file.
- It must never damage the task file.
- It must stay fast when the list is big.
- The message after a snooze must be friendly.
- A task without a deadline must be handled sensibly.
- The change must be easy to take back.

Nice to have: accept `1w` for a week.
