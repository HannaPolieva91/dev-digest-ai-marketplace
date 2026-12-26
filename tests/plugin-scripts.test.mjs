import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';

const sdd = path.resolve(import.meta.dirname, '../plugins/sdd-engineering');
let dir;
beforeEach(() => { dir = mkdtempSync(path.join(tmpdir(), 'sdd-')); });
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const guard = (agent_type, file_path) =>
  spawnSync('node', [path.join(sdd, 'hooks/guard-write.mjs')], {
    input: JSON.stringify({ agent_type, cwd: dir, tool_input: { file_path } }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
  }).status;

test('the guard keeps spec-creator inside specs/', () => {
  const agent = 'sdd-engineering:spec-creator';
  assert.equal(guard(agent, path.join(dir, 'specs/a.md')), 0);
  assert.equal(guard(agent, 'packages/api/specs/a.md'), 0);
  for (const file of ['src/a.ts', 'specs/a.ts', 'docs/plans/a.md', 'specs/../README.md', '../specs/a.md', '.claude/specs/a.md', '']) {
    assert.equal(guard(agent, file), 2, file);
  }
});

test('the guard keeps the planner inside plans/', () => {
  const agent = 'sdd-engineering:implementation-planner';
  assert.equal(guard(agent, 'docs/plans/a.md'), 0);
  assert.equal(guard(agent, 'specs/a.md'), 2);
});

test('the guard does not follow a symlink out of the project', () => {
  const outside = mkdtempSync(path.join(tmpdir(), 'outside-'));
  symlinkSync(outside, path.join(dir, 'specs'));
  assert.equal(guard('sdd-engineering:spec-creator', 'specs/a.md'), 2);
  rmSync(outside, { recursive: true, force: true });
});

test('the guard ignores the main session and other agents', () => {
  assert.equal(guard(undefined, 'src/a.ts'), 0);
  assert.equal(guard('sdd-engineering:implementer', 'src/a.ts'), 0);
  assert.equal(guard('constructor', 'src/a.ts'), 0);
});

test('the guard fails closed on unreadable input', () => {
  assert.equal(spawnSync('node', [path.join(sdd, 'hooks/guard-write.mjs')], { input: 'not json' }).status, 2);
});

test('collect-diff lists committed, uncommitted and untracked changes', () => {
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'ignore' });
  git('init', '-q', '-b', 'main'); git('config', 'user.email', 't@example.invalid'); git('config', 'user.name', 't');
  writeFileSync(path.join(dir, 'a.txt'), 'one\ntwo\n'); git('add', '.'); git('commit', '-qm', 'base'); git('switch', '-qc', 'work');
  writeFileSync(path.join(dir, 'b.txt'), 'x\n'); git('add', '.'); git('commit', '-qm', 'b');
  writeFileSync(path.join(dir, 'a.txt'), 'one\nTWO\n'); writeFileSync(path.join(dir, 'new file.txt'), '1\n2\n3\n');
  const script = path.join(sdd, 'skills/run-plan/scripts/collect-diff.mjs');
  const out = JSON.parse(execFileSync('node', [script, '--base', 'main'], { cwd: dir, encoding: 'utf8' }));
  assert.deepEqual(out.files.map((f) => [f.path, f.status, f.lines]), [
    ['a.txt', 'M', [[2, 2]]], ['b.txt', 'A', [[1, 1]]], ['new file.txt', 'A', [[1, 3]]],
  ]);
  assert.equal(spawnSync('node', [script, '--base', '--output=x'], { cwd: dir }).status, 2);
});

test('analyze_journals counts a repeated message once and includes nested agents', () => {
  const line = (id, output, extra = {}) => JSON.stringify({
    type: 'assistant', timestamp: '2026-01-15T10:00:00Z',
    message: { id, model: 'model-a', usage: { input_tokens: 10, output_tokens: output, cache_read_input_tokens: 100, cache_creation_input_tokens: 0 }, content: [], ...extra },
  });
  const tool = { content: [{ type: 'tool_use', id: 't1', name: 'Skill', input: { skill: 'p:s' } }] };
  writeFileSync(path.join(dir, 's1.jsonl'), [line('m1', 1), line('m1', 5, tool), line('m1', 5, tool), 'broken'].join('\n'));
  const sub = path.join(dir, 's1/subagents'); mkdirSync(sub, { recursive: true });
  writeFileSync(path.join(sub, 'agent-x.jsonl'), line('m2', 7, tool));
  writeFileSync(path.join(sub, 'agent-x.meta.json'), JSON.stringify({ agentType: 'p:child', spawnDepth: 2 }));
  writeFileSync(path.join(dir, 'prices.json'), JSON.stringify({ 'model-a': { in: 1, out: 10, cache_read: 0.1, cache_write: 1 } }));
  const out = JSON.parse(execFileSync('python3', [path.join(sdd, 'skills/workflow-retro/scripts/analyze_journals.py'),
    '--session', path.join(dir, 's1.jsonl'), '--prices', path.join(dir, 'prices.json'), '--json'], { encoding: 'utf8' }));
  assert.equal(out.total.output, 12);
  assert.equal(out.total.api_calls, 2);
  assert.equal(out.total.tool_calls, 2);
  assert.equal(out.total.nested, 1);
  assert.equal(out.total.cost_usd, 0.0002);
  assert.deepEqual(out.repeated_skills, { 'p:s': 2 });
});
