#!/usr/bin/env node
// PreToolUse guard. Plugin agents cannot declare hooks in their frontmatter, so the guard is
// registered for the whole plugin and picks the rule by agent_type. Calls from the main session
// and from other agents pass through untouched. For our two agents it fails closed.

import fs from 'node:fs';
import path from 'node:path';

const RULES = {
  'sdd-engineering:spec-creator': {
    allow: /^(?:[^/]+\/)*specs\/(?:[^/]+\/)*[^/]+\.md$/,
    summary: 'Markdown files inside a folder named specs/',
  },
  'sdd-engineering:implementation-planner': {
    allow: /^(?:[^/]+\/)*plans\/(?:[^/]+\/)*[^/]+\.md$/,
    summary: 'Markdown files inside docs/plans/ or a folder named plans/',
  },
};
const DENY = /(^|\/)(node_modules|\.git|\.claude)\//;

const block = (message) => {
  process.stderr.write(`${message}\n`);
  process.exit(2);
};

let input;
try {
  input = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  block('sdd-engineering guard: hook input is not valid JSON');
}

const agent = input?.agent_type;
const rule = Object.hasOwn(RULES, agent ?? '') ? RULES[agent] : null;
if (!rule) process.exit(0);

const target = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
if (typeof target !== 'string' || target.trim() === '') block(`${agent}: empty file path`);

const rel = relativeToProject(process.env.CLAUDE_PROJECT_DIR || input.cwd, input.cwd, target);
if (rel === null) block(`${agent}: ${target} is outside the project`);
if (DENY.test(rel) || !rule.allow.test(rel)) {
  block(`${agent} may write only ${rule.summary}; refused: ${rel}`);
}

/** Project-relative POSIX path with symlinks of existing ancestors resolved, or null. */
function relativeToProject(projectDir, cwd, file) {
  try {
    const root = fs.realpathSync.native(projectDir);
    let existing = path.resolve(cwd || projectDir, file);
    const rest = [];
    while (!fs.lstatSync(existing, { throwIfNoEntry: false })) {
      rest.unshift(path.basename(existing));
      existing = path.dirname(existing);
    }
    const real = path.join(fs.realpathSync.native(existing), ...rest);
    const relative = path.relative(root, real);
    if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) return null;
    return relative.split(path.sep).join('/');
  } catch {
    return null;
  }
}
