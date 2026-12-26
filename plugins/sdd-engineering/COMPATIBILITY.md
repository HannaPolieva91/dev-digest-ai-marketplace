# Compatibility

| Requirement | Value |
|---|---|
| Claude Code | `>=2.1.110` |
| Tested on | Claude Code 2.1.339, macOS |
| Runtime on your machine | Git, Node.js 20 or newer (write guard, diff collector), Python 3.9 or newer (`workflow-retro` only) |
| Depends on | `engineering-paved-path` `^1.0.0`, `research-tools` `^1.0.0`, `architecture-review` `^1.0.0` |

## Features that need a newer Claude Code

| Feature | Minimum | Needed for |
|---|---|---|
| `claude plugin eval` | 2.1.269 | Running `evals/`. Contributors only; using the plugin does not need it |
| `--plugin-dir` with a folder of plugins | 2.1.265 | Loading all four plugins with one flag during development |
| `claude plugin update` installing a newly added dependency | 2.1.319 | Only if a later release adds a dependency. On older versions run `claude plugin install` again |

A release that needs one of these at run time must raise the minimum in the first table and say so
in the changelog.

## Without Node.js or Python

- No Node.js: the write guard fails closed, so `spec-creator` and `implementation-planner` cannot
  write files, and `run-plan` cannot collect the diff.
- No Python: only `workflow-retro` is affected. It falls back to what the conversation shows.
