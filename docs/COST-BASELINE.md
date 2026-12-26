# Cost baseline

What one spec-and-plan run of `sdd-engineering` costs, and what one optimization changed.

**Result:** loading engineering skills on demand cut the median cost by 26% and the median time by
25%, with every run still passing. The cost ranges of the two versions do not overlap.

## Setup

| | |
|---|---|
| Date | 2026-12-26 |
| Scenario | Eval case `spec-and-plan`: a fixed request for a small CLI feature. `spec-creator` writes the spec, `implementation-planner` writes the plan |
| Before | `sdd-engineering` 1.0.0 candidate, commit `8326d5a` |
| After | `sdd-engineering` 1.0.0 candidate, commit `134f937` |
| Model | `claude-sonnet-5-5` for the main session and both agents. Judge: Haiku, not included in the cost |
| Runs | 6 per version, both versions at the same time, on Claude Code 2.1.339 and macOS |
| Cost | API list price as reported by Claude Code. On a subscription you pay in usage limits instead |

## Quality gate

An optimization is accepted only if all of these hold on the same cases:

1. the pass rate is not lower;
2. there is no critical error: product code written before approval, a requirement invented by the
   planner, or a spec edited by the planner;
3. the ranges of cost do not overlap. Otherwise the result is reported as noise.

## Results

Median, with the lowest and highest run in brackets.

| Metric | Before | After | Change of the median |
|---|---|---|---|
| Pass rate | 6 of 6 | 6 of 6 | same |
| Critical errors | 0 | 0 | same |
| **Cost of a run, USD** | 0.355 (0.340–0.392) | 0.261 (0.242–0.269) | **−26%** |
| **Cost of a successful workflow, USD** | 0.363 | 0.257 | **−29%** |
| Time, seconds | 99 (81–104) | 74 (69–79) | −25% |
| Input tokens, not cached | 37 (34–38) | 32 (30–34) | −14% |
| Cache write tokens | 70,761 (62,771–74,850) | 42,043 (38,061–45,360) | −41% |
| Cache read tokens | 218,909 (193,594–231,711) | 180,730 (152,148–201,071) | −17% |
| Output tokens | 14,350 (11,727–15,039) | 10,462 (9,954–11,726) | −27% |
| API calls | 14 (13–15) | 14 (13–15) | same |
| Tool calls | 25 (23–25) | 20 (17–21) | −20% |
| Skills loaded | 5–6 | 0 | |

The cost of a successful workflow is the cost of all runs, failed ones included, divided by the
number of successful runs. No run failed here, so it is simply the average.

## The one change

Before, each of the four agents carried its own list of engineering skills and loaded the "always"
ones first. In this scenario that meant `security` twice, `zod` in a project without Zod, and
`typescript-expert` for a function of a few lines.

Now the list exists once, in the skill `sdd-engineering:skill-routing`. An agent opens it only when
it needs a technology rule that the repository does not give. The model and the choice of agents did
not change.

A separate file under `references/` was the first idea. A test showed that Claude Code asks the user
for permission each time an agent reads such a file, so the list became a skill.

## What this does not show

- **One small scenario.** No run after the change needed a skill. For work in Fastify, React or a
  database the agents should load some, and the saving will be smaller.
- **No proof that on-demand loading picks the right skill** in such work. The evals do not cover it yet.
- **The implementer and the verifier were changed too, but not measured.** This scenario does not run
  them.
- **Six runs** are enough for a difference of this size, not for one of a few percent.

## A discarded first attempt

A first round of 5 runs per version was not used. The request did not name the agents, and in 5 of
the 10 runs the main session wrote the spec itself: 3 before the change and 2 after. Those runs
measured another workflow. The request now names both agents, for both versions.

## Repeat it

```bash
git worktree add ../before 8326d5a
git worktree add ../after 134f937
```

In each folder, with its own file name:

```bash
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --case spec-and-plan --runs 6 -j 4 --model sonnet --ablation none --scaffold --allow-tools Write Edit --no-publish --trust-plugin --keep-temp --max-cost-usd 6 --json before.json
```

Then, from a current checkout:

```bash
node scripts/summarize-evals.mjs ../before/before.json
node scripts/summarize-evals.mjs ../after/after.json
```

`sonnet` points to the newest Sonnet model. Check the model name in the output before you compare
with the numbers above.
