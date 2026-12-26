// Reads the marketplace from disk. Shared by check-repo.mjs and build-index.mjs.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const read = (file) => readFileSync(file, 'utf8');
export const readJson = (file) => JSON.parse(read(file));

export function walk(dir, skip = new Set()) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => !skip.has(name))
    .sort()
    .flatMap((name) => {
      const file = path.join(dir, name);
      return statSync(file).isDirectory() ? walk(file, skip) : [file];
    });
}

/** Splits a Markdown file into its YAML frontmatter and its body. */
export function frontmatter(file) {
  const text = read(file).replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!match) return { data: {}, body: text };
  return { data: parse(match[1]) ?? {}, body: text.slice(match[0].length).trim() };
}

const list = (value) =>
  Array.isArray(value) ? value.map(String) : value ? String(value).split(',').map((v) => v.trim()) : [];

/** `allowed-tools` holds rules with spaces and commas inside the brackets, such as `Bash(git log *)`. */
const toolRules = (value) =>
  Array.isArray(value) ? value.map(String) : (String(value ?? '').match(/[\w*]+(?:\([^)]*\))?/g) ?? []);

function components(plugin, dir) {
  const items = [];
  for (const file of walk(path.join(dir, 'skills')).filter((f) => path.basename(f) === 'SKILL.md')) {
    const { data, body } = frontmatter(file);
    const name = path.basename(path.dirname(file));
    const manual = data['disable-model-invocation'] === true;
    items.push({
      kind: 'skill', name, data, body, file, manual,
      invocation: `/${plugin}:${name}`,
      tools: toolRules(data['allowed-tools']),
    });
  }
  for (const file of walk(path.join(dir, 'agents')).filter((f) => f.endsWith('.md'))) {
    const { data, body } = frontmatter(file);
    const name = data.name ?? path.basename(file, '.md');
    items.push({
      kind: 'agent', name, data, body, file, manual: false,
      invocation: `@${plugin}:${name}`,
      tools: list(data.tools),
      model: data.model,
    });
  }
  for (const file of walk(path.join(dir, 'commands')).filter((f) => f.endsWith('.md'))) {
    const { data, body } = frontmatter(file);
    const name = path.basename(file, '.md');
    items.push({
      kind: 'command', name, data, body, file, manual: data['disable-model-invocation'] === true,
      invocation: `/${plugin}:${name}`,
      tools: toolRules(data['allowed-tools']),
    });
  }
  const hooksFile = path.join(dir, 'hooks/hooks.json');
  if (existsSync(hooksFile)) {
    const config = readJson(hooksFile);
    for (const [event, groups] of Object.entries(config.hooks ?? {})) {
      const matchers = groups.map((g) => g.matcher || '*');
      items.push({
        kind: 'hook', name: event, file: hooksFile, manual: false, invocation: '', tools: matchers,
        data: { description: config.description ?? `Runs on ${event}.` },
        body: `${config.description ?? ''}\n\nEvent: \`${event}\`. Applies to: ${matchers.map((m) => `\`${m}\``).join(', ')}.`,
      });
    }
  }
  const mcpFile = path.join(dir, '.mcp.json');
  if (existsSync(mcpFile)) {
    const config = readJson(mcpFile);
    for (const name of Object.keys(config.mcpServers ?? config)) {
      items.push({
        kind: 'mcp', name, file: mcpFile, manual: false, invocation: '', tools: [],
        data: { description: `MCP server ${name}.` }, body: '',
      });
    }
  }
  return items;
}

/** `## 1.2.0 — 2026-01-31` sections, newest first as written. */
export function parseChangelog(text) {
  return [...text.matchAll(/^## (\S+) — (\d{4}-\d{2}-\d{2})[ \t]*\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)].map(
    ([, version, date, notes]) => ({ version, date, notes: notes.trim() }),
  );
}

/** The plugin folder. On the `stable` branch a source is an object pinned to a commit. */
export const pluginFolder = ({ source }) => (typeof source === 'string' ? source : source.path).replace(/^\.\//, '');

export function loadMarketplace(root = ROOT) {
  const manifest = readJson(path.join(root, '.claude-plugin/marketplace.json'));
  const plugins = manifest.plugins.map((entry) => {
    const dir = path.join(root, pluginFolder(entry));
    const optional = (name) => (existsSync(path.join(dir, name)) ? read(path.join(dir, name)) : '');
    return {
      entry,
      dir,
      manifest: readJson(path.join(dir, '.claude-plugin/plugin.json')),
      readme: optional('README.md'),
      changelog: parseChangelog(optional('CHANGELOG.md')),
      compatibility: optional('COMPATIBILITY.md'),
      components: components(entry.name, dir),
    };
  });
  return { manifest, plugins };
}
