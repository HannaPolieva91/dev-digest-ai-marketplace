# Changelog

All notable changes to this plugin. Versions follow [SemVer](https://semver.org).

## 1.1.0 — 2026-12-26

- `spec-creator` does not finish a spec until every mandatory requirement has an acceptance criterion.
  A vague requirement gets a proposed value marked `[NEEDS CLARIFICATION]` instead of being left
  without a check.
- The reply shows how many mandatory requirements are covered.
- New eval: `spec-covers-every-must`.

## 1.0.0 — 2026-12-26

First release: spec, plan, implementation and verification agents, the `run-plan`, `workflow-retro` and `engineering-insights` skills, a write guard for the spec and plan agents, and behaviour evals.
