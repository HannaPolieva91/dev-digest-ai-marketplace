import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { ROOT, parseChangelog } from '../scripts/catalog.mjs';
import { checkRepository } from '../scripts/check-repo.mjs';

function withCopy(run) {
  const dir = mkdtempSync(path.join(tmpdir(), 'market-'));
  for (const name of ['.claude-plugin', 'plugins']) cpSync(path.join(ROOT, name), path.join(dir, name), { recursive: true });
  try { return run(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}
const edit = (dir, file, change) => {
  const target = path.join(dir, file);
  writeFileSync(target, change(readFileSync(target, 'utf8')));
};
const found = (dir, text) => assert.ok(checkRepository(dir).some((p) => p.includes(text)), `expected "${text}" in:\n${checkRepository(dir).join('\n')}`);

test('the repository follows its own rules', () => assert.deepEqual(checkRepository(), []));

test('each broken rule is reported', () => {
  const agent = 'plugins/architecture-review/agents/architecture-reviewer.md';
  const manifest = 'plugins/architecture-review/.claude-plugin/plugin.json';
  const append = (text) => (old) => `${old}\n${text}\n`;
  const cases = [
    [agent, append('Use `engineering-paved-path:nope`.'), 'engineering-paved-path:nope does not exist'],
    [agent, append('Ask `research-tools:researcher`.'), 'does not depend on research-tools'],
    [agent, append('Read ${CLAUDE_PLUGIN_ROOT}/missing.md'), 'missing.md does not exist'],
    [agent, append('[x](../../research-tools/README.md)'), 'link leaves the plugin'],
    [agent, append(['', 'Users', 'someone', 'code'].join('/')), 'absolute path'],
    [agent, append(`ghp_${'a1'.repeat(20)}`), 'GitHub token'],
    [manifest, (old) => old.replace('"1.0.0"', '"1.0.1"'), 'newest CHANGELOG.md entry'],
    [manifest, (old) => old.replace('^1.0.0', '*'), 'needs a range'],
    ['plugins/engineering-paved-path/.claude-plugin/plugin.json',
      (old) => JSON.stringify({ ...JSON.parse(old), dependencies: [{ name: 'architecture-review', version: '^1.0.0' }] }), 'dependency cycle'],
    ['.claude-plugin/marketplace.json', (old) => old.replace('"source"', '"version": "1.0.0", "source"'), 'repeats version'],
  ];
  for (const [file, change, message] of cases) withCopy((dir) => { edit(dir, file, change); found(dir, message); });
});

test('the changelog parser reads every section', () => {
  assert.deepEqual(parseChangelog('# C\n\n## 1.1.0 — 2026-02-01\n\nNew.\n\n## 1.0.0 — 2026-01-01\n\nFirst.\n').map((r) => [r.version, r.notes]),
    [['1.1.0', 'New.'], ['1.0.0', 'First.']]);
});

test('the index describes every plugin and keeps bodies next to it', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'index-'));
  execFileSync('node', [path.join(ROOT, 'scripts/build-index.mjs'), dir]);
  const { entries, marketplace } = JSON.parse(readFileSync(path.join(dir, 'index.json'), 'utf8'));
  const sdd = entries.find((e) => e.id === 'plugin:sdd-engineering');
  assert.equal(sdd.install, `/plugin install sdd-engineering@${marketplace.name}`);
  assert.equal(sdd.claudeCode, '>=2.1.110');
  assert.equal(sdd.dependencies.length, 3);
  for (const id of sdd.components) assert.ok(entries.some((e) => e.id === id), id);
  for (const entry of entries) assert.ok(readFileSync(path.join(dir, entry.body), 'utf8').length > 0, entry.id);
  rmSync(dir, { recursive: true, force: true });
});

test('sources pinned to a commit are read like local ones', () => withCopy((dir) => {
  edit(dir, '.claude-plugin/marketplace.json', (old) => {
    const manifest = JSON.parse(old);
    for (const plugin of manifest.plugins) {
      plugin.source = { source: 'git-subdir', url: 'https://example.com/r.git', path: `plugins/${plugin.name}`, sha: '0'.repeat(40) };
    }
    return JSON.stringify(manifest);
  });
  assert.deepEqual(checkRepository(dir), []);
}));
