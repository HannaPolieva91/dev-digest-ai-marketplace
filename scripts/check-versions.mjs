// Fails when a plugin changed since <base> but its version did not go up.
// Eval cases are not shipped behaviour, so a change only in evals/ needs no release.
import { execFileSync } from 'node:child_process';
import { ROOT, loadMarketplace } from './catalog.mjs';

const base = process.argv[2];
if (!/^[0-9a-f]{7,40}$/.test(base ?? '')) throw new Error('Usage: node scripts/check-versions.mjs <base commit>');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const mergeBase = git('merge-base', base, 'HEAD').trim();
const parts = (version) => version.split('-')[0].split('.').map(Number);
const higher = (a, b) => {
  const [x, y] = [parts(a), parts(b)];
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] > y[i];
};

let failed = false;
for (const { entry, manifest } of loadMarketplace().plugins) {
  const folder = entry.source.replace(/^\.\//, '');
  const changed = git('diff', '--name-only', mergeBase, 'HEAD', '--', folder, `:(exclude)${folder}/evals`).trim();
  if (!changed) continue;
  let before;
  try {
    before = JSON.parse(git('show', `${mergeBase}:${folder}/.claude-plugin/plugin.json`)).version;
  } catch {
    continue; // a new plugin
  }
  if (!higher(manifest.version, before)) {
    failed = true;
    console.error(`✗ ${entry.name} changed but its version is still ${manifest.version} (was ${before})`);
  }
}
if (failed) process.exit(1);
console.log('✓ versions');
