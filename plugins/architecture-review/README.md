# Architecture Review

One read-only agent, `architecture-review:architecture-reviewer`. It answers one question about a
change: is the code in the right place, and does it respect the dependency rules of this repository?
It does not look for bugs or style problems.

## Install

```bash
claude plugin marketplace add HannaPolieva91/dev-digest-ai-marketplace --scope project
claude plugin install architecture-review@dev-digest-ai-marketplace --scope project
```

`engineering-paved-path` is installed with it.

## Where the rules come from

The agent reads, in this order: `CLAUDE.md` or `AGENTS.md`, architecture docs and ADRs, linter
configuration such as dependency-cruiser or eslint boundaries, and a list of accepted debt. If there
are none, it infers the common pattern and says so. An inferred rule never gives more than a minor
finding.

## Input and result

Give it the changed files and the diff text, and the output of your architecture linter if you have
one. It returns `BLOCK`, `WARN` or `PASS`. Findings that existed before the change are listed apart
and do not affect the verdict.

It has no shell, so it cannot collect the diff itself.
`/sdd-engineering:run-plan` does that for you.

## Owner and licence

Owner: [@HannaPolieva91](https://github.com/HannaPolieva91). MIT.
