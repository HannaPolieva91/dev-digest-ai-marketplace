// Summarises `claude plugin eval … --json <file>.json --keep-temp`: tokens, calls, cost, time, pass rate.
// Usage: node scripts/summarize-evals.mjs <result.json>... [--json]
// The traces are temporary files, so run it on the machine and in the session that ran the evals.
import { readFileSync } from 'node:fs';

const files = process.argv.slice(2).filter((arg) => arg !== '--json');
if (!files.length) throw new Error('Usage: node scripts/summarize-evals.mjs <result.json>... [--json]');

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

function readTrace(file) {
  const events = readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
  const calls = new Set();
  const tools = new Set();
  const skills = [];
  for (const { type, message } of events) {
    if (type !== 'assistant') continue;
    calls.add(message.id);
    for (const block of message.content) {
      if (block.type !== 'tool_use' || tools.has(block.id)) continue;
      tools.add(block.id);
      if (block.name === 'Skill') skills.push(block.input.skill);
    }
  }
  // The last result event holds the running total for the main session and its subagents.
  const usage = Object.values(events.findLast((event) => event.type === 'result')?.modelUsage ?? {});
  const sum = (key) => usage.reduce((total, model) => total + (model[key] ?? 0), 0);
  return {
    models: Object.keys(events.findLast((event) => event.type === 'result')?.modelUsage ?? {}),
    input: sum('inputTokens'), cacheWrite: sum('cacheCreationInputTokens'), cacheRead: sum('cacheReadInputTokens'),
    output: sum('outputTokens'), apiCalls: calls.size, toolCalls: tools.size, skills,
  };
}

const byCase = new Map();
for (const file of files) {
  for (const { name, arms } of JSON.parse(readFileSync(file, 'utf8')).cases) {
    for (const run of arms.with) {
      const runs = byCase.get(name) ?? [];
      runs.push({
        ...readTrace(run.tracePath), cost: run.costUsd - (run.judgeCostUsd ?? 0), seconds: run.durationSeconds,
        passed: run.passed, error: run.error, failed: run.graders.filter((g) => !g.passed).map((g) => g.name),
      });
      byCase.set(name, runs);
    }
  }
}

const summary = [...byCase].map(([name, runs]) => {
  const stat = (key) => {
    const values = runs.map((run) => run[key]);
    return { median: median(values), min: Math.min(...values), max: Math.max(...values) };
  };
  return {
    case: name, runs: runs.length, passed: runs.filter((run) => run.passed).length,
    models: [...new Set(runs.flatMap((run) => run.models))],
    ...Object.fromEntries(['input', 'cacheWrite', 'cacheRead', 'output', 'apiCalls', 'toolCalls', 'cost', 'seconds'].map((key) => [key, stat(key)])),
    // Failed runs cost money too, so their cost is spread over the successful ones.
    costPerSuccess: runs.reduce((total, run) => total + run.cost, 0) / runs.filter((run) => run.passed).length,
    skillsPerRun: runs.map((run) => run.skills),
    problems: runs.flatMap((run, i) => (run.passed ? [] : [`run ${i + 1}: ${run.error ?? run.failed.join(', ')}`])),
  };
});

if (process.argv.includes('--json')) console.log(JSON.stringify(summary, null, 2));
else {
  const show = ({ median: m, min, max }, digits = 0) => `${m.toFixed(digits)} (${min.toFixed(digits)}–${max.toFixed(digits)})`;
  for (const s of summary) {
    console.log(`\n${s.case}: ${s.passed}/${s.runs} passed · ${s.models.join(', ')}`);
    for (const key of ['input', 'cacheWrite', 'cacheRead', 'output', 'apiCalls', 'toolCalls', 'seconds']) console.log(`  ${key.padEnd(11)}${show(s[key])}`);
    console.log(`  ${'cost $'.padEnd(11)}${show(s.cost, 3)}\n  per success ${s.costPerSuccess.toFixed(3)}\n  skills     ${s.skillsPerRun.map((list) => list.length).join(', ')} per run`);
    for (const problem of s.problems) console.log(`  ✗ ${problem}`);
  }
}
