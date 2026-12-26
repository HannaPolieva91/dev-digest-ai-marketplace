#!/usr/bin/env node
// Lists what changed since the merge-base, including uncommitted and untracked files.
// Usage: node collect-diff.mjs [--base <ref>]. Prints JSON. Never writes to the repository.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const env = { ...process.env, GIT_OPTIONAL_LOCKS: '0' };
const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', env, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
const tryGit = (...args) => {
  try {
    return git(...args).trim();
  } catch {
    return null;
  }
};
const fail = (error) => {
  console.log(JSON.stringify({ error }));
  process.exit(2);
};

const argv = process.argv.slice(2);
const at = argv.indexOf('--base');
const wanted = at === -1 ? null : argv[at + 1];
if (at !== -1 && (!wanted || !/^[\w./@^~][\w./@^~-]*$/.test(wanted))) fail('invalid --base value');

const root = tryGit('rev-parse', '--show-toplevel');
if (!root) fail('not a git repository');
process.chdir(root);

const originHead = tryGit('symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD');
const candidates = wanted ? [wanted] : [originHead, 'origin/main', 'main', 'origin/master', 'master'].filter(Boolean);
const base = candidates.find((ref) => tryGit('rev-parse', '--verify', '--quiet', `${ref}^{commit}`));
if (!base) fail(`no base found (tried ${candidates.join(', ')}); pass --base <ref>`);
const mergeBase = tryGit('merge-base', base, 'HEAD');
if (!mergeBase) fail(`no merge-base between ${base} and HEAD`);

const files = [];
const names = git('diff', '--name-status', '-z', '-M', mergeBase).split('\0').filter(Boolean);
for (let i = 0; i < names.length; ) {
  const status = names[i++][0];
  const oldPath = status === 'R' || status === 'C' ? names[i++] : undefined;
  files.push({ path: names[i++], status, ...(oldPath && { oldPath }) });
}
for (const file of files) file.lines = file.status === 'D' ? [] : changedRanges(file);
for (const p of git('ls-files', '-z', '--others', '--exclude-standard').split('\0').filter(Boolean)) {
  files.push({ path: p, status: 'A', untracked: true, lines: wholeFile(p) });
}

console.log(JSON.stringify({ base, mergeBase, branch: tryGit('branch', '--show-current') || null, files }, null, 2));

function changedRanges({ path: p, oldPath }) {
  const diff = tryGit('diff', '-U0', '--no-color', '--no-ext-diff', '-M', mergeBase, '--', ...(oldPath ? [oldPath, p] : [p])) ?? '';
  return [...diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)].map((m) => {
    const start = Number(m[1]);
    const count = m[2] === undefined ? 1 : Number(m[2]);
    return [start, count === 0 ? start : start + count - 1];
  });
}

function wholeFile(p) {
  try {
    const buffer = readFileSync(path.join(root, p));
    if (buffer.length === 0 || buffer.includes(0)) return [];
    return [[1, buffer.toString('utf8').replace(/\n$/, '').split('\n').length]];
  } catch {
    return [];
  }
}
