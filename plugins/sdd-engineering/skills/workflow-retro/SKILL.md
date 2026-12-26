---
name: workflow-retro
description: Retrospective for a finished multi-agent run - tokens, cache use, tool calls, duration, what was hard, what was wasted and what to change next time. Manual only.
argument-hint: "[session id | path to a session journal] [label]"
disable-model-invocation: true
allowed-tools: Bash(python3 "${CLAUDE_SKILL_DIR}/scripts/analyze_journals.py" *)
---

# Workflow retrospective

You look back at a run that already happened. You do not rerun it and you do not edit agents, skills
or product code. You recommend; applying a recommendation is a separate step the user approves.

This skill runs only when the user types it. Do not attach it to a hook or to the end of another
skill.

Input: `$ARGUMENTS`. With no session given, use the current one. If several runs are in scope, ask
which one.

## 1. Collect

```bash
python3 "${CLAUDE_SKILL_DIR}/scripts/analyze_journals.py" --project "${CLAUDE_PROJECT_DIR}" --session <id or "latest">
```

The script only reads. It counts the main session and every subagent, including nested ones, and
counts each API call once even though the journal repeats its usage on several lines. Options:

- `--json` for machine-readable output;
- `--prices prices.json` for a cost estimate, in the shape
  `{"<part of model id>": {"in": 0, "out": 0, "cache_read": 0, "cache_write": 0}}`, in USD per
  million tokens. Take the numbers from the provider's current price list. Without the file, cost
  is `n/a`.

If the journals are not found, say so, and build the retro from what this conversation shows. Write
`n/a` for a number you do not have. Never estimate one silently.

## 2. Analyse

- **Cost:** which agent used the most input, and why. A low cache share means the start of the
  prompt keeps changing.
- **Duplication:** the same file or skill loaded by several agents (`repeated reads` in the output).
- **Time:** the longest agent, and tasks that ran one after another although they were independent.
- **Rework:** questions, relaunches, failed gates, review rounds. Usually a gap in the brief.
- **Quality:** what a gate or the user caught late.

## 3. Report

```markdown
# Workflow retro — <label>
**Run:** <what ran> · <n> agents (<n> nested) · data: journals | conversation only
| Agent | Calls | Input | Cache read | Output | Tools | Duration |
**What worked:** …
**What was expensive or hard:** <finding — evidence>
**Recommendations:**
1. <agent, file or step> — <change> — <expected effect and how to check it>
```

At most five recommendations. Each names one target and a way to verify the effect.

Offer to append one row to `docs/retros/ledger.md`
(`| date | label | agents | input | output | duration | top recommendation |`). Write it only if the
user says yes. Journals can contain private text: quote numbers and file names, not message content.
