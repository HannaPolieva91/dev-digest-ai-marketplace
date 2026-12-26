---
name: run-plan
description: Runs an approved implementation plan end to end - implementers by wave, the repository's test gate, plan-verifier, then architecture-reviewer with a bounded fix loop. Manual only.
argument-hint: "<plan path> [notes, task ids]"
disable-model-invocation: true
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/scripts/collect-diff.mjs" *)
---

# Run an approved plan

You are the **coordinator**. You launch agents, run the checks and decide the next step. You do not
review code yourself. You write code only in single-agent mode.

Input: `$ARGUMENTS`. The plan path comes first, then optional notes or task ids. Notes never
override the plan or the spec: if they add behaviour, stop and ask whether to change the spec first.

```text
preflight → implement by wave → test gate → plan-verifier → architecture review ⇄ fix (≤ 3) → report
```

## 0. Preflight: stop on any failure

1. The plan exists and its status is `approved`. The spec it links is `approved` and has no open
   `[NEEDS CLARIFICATION]`.
2. `Execution:` is `multi-agent` or `single-agent`. If it is missing, ask.
3. `git status --short` and the branch. On the default branch, ask for a branch name. If there are
   uncommitted changes outside this plan, list them and ask whether to continue.
4. Take the test commands from the plan. If it says `No test command found`, look in
   `CLAUDE.md` / `AGENTS.md`, README, CI and the package manifest. Still none → tell the user, ask
   for a command or for consent to continue with manual checks, and never report tests as passed.

Tell the user in one block: plan, spec, mode, waves and test commands.

## 1. Implement

**multi-agent:** for each wave, launch `sdd-engineering:implementer` once per independent task, in
one message, and only when owned files are disjoint. A chain of dependent tasks goes to one
implementer. Prompt:

```text
Plan: <path> (approved). Tasks: <ids>, in this order.
Other tasks running now own: <files>. Do not touch them.
<notes that concern this task>
```

**single-agent:** do the tasks yourself in plan order under the same rules: owned files only, the
skills on the card, the card's checks after each task.

- `DONE` → continue. `DONE_WITH_CONCERNS` → note it; stop if it touches a contract.
- `NEEDS_CONTEXT` or `BLOCKED` → answer from the plan if it has the answer and relaunch once.
  Otherwise stop and ask the user.
- When a fact is missing, send one question to `research-tools:researcher`.

Do not re-read files the implementers changed. The gates do that.

## 2. Test gate: once per wave

Run the plan's commands for the touched packages. Keep the summary lines and the exit code of each.
On a failure, send the command and the first error to the implementer that owns the files, and
rerun that command. After two failed attempts stop and ask. Keep the last output verbatim.

## 3. Plan verification

Collect the change:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/collect-diff.mjs" --base <default branch>
```

Launch `sdd-engineering:plan-verifier` with the plan path, the changed files, the verbatim gate
output with exit codes, and the implementer reports as claims.

- `PASS` → next step.
- `INCOMPLETE` or `FAIL` → send each gap to its implementer, rerun the gate, and rerun the verifier
  for those IDs only. Still not `PASS` after one round → stop and ask.
- Rows that need a human do not block. List them in the report.

## 4. Architecture review and fixes: at most 3 rounds

Launch `architecture-review:architecture-reviewer` with the collected files, the diff text
(`git diff -U3 <mergeBase>`) and the output of the repository's architecture linter, if it has one.
Round 1 covers the whole diff. Later rounds cover only the files the fixes changed.

- `PASS` → report.
- `WARN` or `BLOCK` → send every **introduced** critical and major finding to its implementer, run
  the gate, start the next round. A fix that needs a contract change, a migration or a file outside
  the plan → stop and ask.
- Minor and pre-existing findings go to the report, not to a fix.
- The same finding twice, or round 3 still not `PASS` → stop and show what remains.

## 5. Report

```markdown
# run-plan — <plan> — DONE | STOPPED at <step>
| Stage | Result |
|---|---|
| Implementation | <tasks> |
| Test gate | <command → exit code, or "No test command found"> |
| Plan verification | <verdict, n met of m> |
| Architecture review | <verdict after n rounds> |
**Follow-ups:** <minor, pre-existing and human-only checks>
**Next:** review the diff, then commit. Optional: `/sdd-engineering:workflow-retro`.
```

## Rules

- Never commit, push or open a pull request.
- Never edit the spec or the plan. A needed change goes back to the user.
- Never start `workflow-retro` yourself.
- Summarise each agent's reply in one line. Do not paste it.
