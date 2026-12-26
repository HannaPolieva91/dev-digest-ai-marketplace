// Builds the static catalog data in site/public from the plugins. The site has no backend.
// Usage: node scripts/build-index.mjs [output folder]
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, loadMarketplace } from './catalog.mjs';

const KINDS = ['plugin', 'skill', 'agent', 'command', 'hook', 'mcp'];
const out = path.resolve(process.argv[2] ?? path.join(ROOT, 'site/public'));
const { manifest, plugins } = loadMarketplace();

const titles = { api: 'API', ux: 'UX', orm: 'ORM', postgresql: 'PostgreSQL', typescript: 'TypeScript', sql: 'SQL' };
const title = (name) => {
  if (/^[A-Z]/.test(name)) return name; // hook events such as PreToolUse
  const words = name.split('-').map((word) => titles[word] ?? word);
  words[0] = words[0][0].toUpperCase() + words[0].slice(1);
  return words.join(' ');
};

/** Relative links in a README or SKILL.md point into the repository, so they open on GitHub. */
function absoluteLinks(markdown, repository, fromDir) {
  return markdown.replace(/(!?\[[^\]\n]*\]\()(?!https?:|#|mailto:)([^)\s]+)(\))/g, (_, open, target, close) => {
    const [file, hash] = target.split('#');
    const resolved = path.posix.normalize(path.posix.join(fromDir, file));
    return `${open}${repository}/blob/main/${resolved}${hash ? `#${hash}` : ''}${close}`;
  });
}

/** The commit date of a plugin's last change. Falls back to the newest changelog date. */
function updatedAt(plugin) {
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cs', '--', plugin.dir], {
      cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (date) return date;
  } catch { /* not a Git checkout */ }
  return plugin.changelog[0]?.date ?? '';
}

const entries = [];
const bodies = new Map();
const releases = [];

for (const plugin of plugins) {
  const { manifest: m } = plugin;
  const id = `plugin:${m.name}`;
  const updated = updatedAt(plugin);
  const pluginPath = path.posix.join('plugins', path.basename(plugin.dir));
  const shared = {
    plugin: m.name,
    pluginName: m.displayName ?? title(m.name),
    version: m.version,
    author: m.author.name,
    updated,
    keywords: m.keywords,
    install: `/plugin install ${m.name}@${manifest.name}`,
  };
  const children = plugin.components.map((component) => {
    const childId = `${component.kind}:${m.name}/${component.name}`;
    const file = path.relative(ROOT, component.file).split(path.sep).join('/');
    const body = absoluteLinks(component.body, m.repository, path.posix.dirname(file));
    bodies.set(childId, body);
    entries.push({
      ...shared,
      id: childId,
      kind: component.kind,
      name: component.name,
      displayName: title(component.name),
      description: component.data.description ?? '',
      invocation: component.invocation,
      manualOnly: component.manual,
      tools: component.tools,
      ...(component.model ? { model: component.model } : {}),
      github: `${m.repository}/blob/main/${file}`,
      body: bodyFile(childId),
    });
    return childId;
  });
  bodies.set(id, absoluteLinks(plugin.readme.replace(/^# .*\n+/, ''), m.repository, pluginPath));
  entries.push({
    ...shared,
    id,
    kind: 'plugin',
    name: m.name,
    displayName: shared.pluginName,
    description: m.description,
    invocation: '',
    tools: [],
    owner: m.author,
    license: m.license,
    claudeCode: /^\| Claude Code \| `([^`]+)`/m.exec(plugin.compatibility)?.[1] ?? '',
    compatibility: plugin.compatibility.replace(/^# .*\n+/, ''),
    dependencies: (m.dependencies ?? []).map(({ name, version }) => ({ name, version })),
    components: children,
    changelog: plugin.changelog,
    github: `${m.repository}/tree/main/${pluginPath}`,
    body: bodyFile(id),
  });
  for (const release of plugin.changelog) {
    releases.push({ plugin: m.name, displayName: shared.pluginName, ...release });
  }
}

function bodyFile(id) {
  return `bodies/${id.replace(/[^A-Za-z0-9-]+/g, '--')}.md`;
}

entries.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.id.localeCompare(b.id));
releases.sort((a, b) => b.date.localeCompare(a.date) || compareVersions(b.version, a.version) || a.plugin.localeCompare(b.plugin));

function compareVersions(a, b) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

const files = new Set(entries.map((entry) => entry.body));
if (files.size !== entries.length) throw new Error('Two artifacts have the same body file name.');

const repository = plugins[0]?.manifest.repository ?? '';
mkdirSync(out, { recursive: true });
rmSync(path.join(out, 'bodies'), { recursive: true, force: true });
mkdirSync(path.join(out, 'bodies'));
const write = (file, data) => writeFileSync(path.join(out, file), `${JSON.stringify(data)}\n`);
write('index.json', {
  marketplace: { name: manifest.name, description: manifest.metadata?.description ?? manifest.description ?? '', owner: manifest.owner.name, repository },
  entries,
});
write('releases.json', releases);
write('stats.json', Object.fromEntries(KINDS.map((kind) => [kind, entries.filter((entry) => entry.kind === kind).length])));
for (const entry of entries) writeFileSync(path.join(out, entry.body), bodies.get(entry.id));
console.log(`✓ ${entries.length} entries, ${releases.length} releases → ${path.relative(process.cwd(), out) || '.'}`);
