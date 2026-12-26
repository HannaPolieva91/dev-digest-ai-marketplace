# SDD Engineering

Spec-driven development for Claude Code. A request becomes a spec, the spec becomes a plan, and the
plan becomes code that is checked against the spec. A person approves the spec and the plan.

## Install

```bash
claude plugin marketplace add HannaPolieva91/dev-digest-ai-marketplace --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project
```

`engineering-paved-path`, `research-tools` and `architecture-review` are installed with it. Start a
new session or run `/reload-plugins`, then check that nothing is missing:

```bash
claude plugin list --json
```

No entry should contain `dependency-unsatisfied`, `range-conflict` or `no-matching-tag`.

## Workflow

| Step | You say | What runs | Result |
|---|---|---|---|
| 1. Spec | "Write a spec for …" | `sdd-engineering:spec-creator` | Questions, or a draft spec |
| 2. Approve | Set `Status: approved` in the spec | you | |
| 3. Plan | "Make a plan from specs/….md" | `sdd-engineering:implementation-planner` | A plan with tasks, owned files and checks |
| 4. Approve | Set `Status: approved` in the plan | you | |
| 5. Build | `/sdd-engineering:run-plan docs/plans/….md` | `sdd-engineering:implementer`, your tests, `sdd-engineering:plan-verifier`, `architecture-review:architecture-reviewer` | Uncommitted changes and a report |
| 6. Look back | `/sdd-engineering:workflow-retro` | you decide when | Tokens, time and recommendations |

`/sdd-engineering:engineering-insights` records a lesson the code does not show.

Name the agent in your request, as in "use spec-creator to write a spec for …". Without the name
Claude sometimes writes a small spec itself instead of starting the agent.

`run-plan` and `workflow-retro` start only when you type them. Nothing in this plugin commits,
pushes or opens a pull request.

## Where files go

| File | Default | Override |
|---|---|---|
| Spec | `specs/<id>.md` | A path you give, or the `specs/` folder the repository already uses |
| Plan | `docs/plans/<spec-id>.md` | A path you give, or the `plans/` folder the repository already uses |
| Lessons | the notes file the repository already uses | If there is none, it asks before creating `INSIGHTS.md` |
| Retro ledger | `docs/retros/ledger.md` | Written only if you say yes |

A hook blocks `spec-creator` from writing outside a `specs/` folder and `implementation-planner`
from writing outside a `plans/` folder.

## Your project's rules and test commands

The agents read `CLAUDE.md` or `AGENTS.md` first, and those rules win over the skills in this
marketplace. Test commands come from there, then from the README, the CI configuration and the
package manifest.

If no test command is found, the plan says `No test command found` and `run-plan` asks you for a
command or for consent to continue with manual checks. It never reports tests as passed in that case.

## Privacy

`workflow-retro` reads your local Claude Code session journals and prints numbers and file names.
Nothing is sent anywhere. The plugin needs no credentials.

## Evals

Run them from the root of the marketplace repository, because the cases load all four plugins:

```bash
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --scaffold --allow-tools Write Edit Bash --no-publish --max-cost-usd 20
```

`run-plan-gates` needs Git inside the eval sandbox. Apple's `/usr/bin/git` does not start there, so on a
Mac without another Git this case fails at the preflight step.

## Owner and licence

Owner: [@HannaPolieva91](https://github.com/HannaPolieva91). MIT. The journal script is derived from
an MIT project; see
[THIRD_PARTY_NOTICES.md](https://github.com/HannaPolieva91/dev-digest-ai-marketplace/blob/main/THIRD_PARTY_NOTICES.md).
