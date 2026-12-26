// Repository rules that `claude plugin validate` does not check. Exits 1 and lists every problem.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, loadMarketplace, read, walk } from './catalog.mjs';

const SEMVER = /^\d+\.\d+\.\d+(-[\w.]+)?$/;
const REQUIRED = ['name', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords'];
const TEXT = /\.(md|mjs|js|ts|tsx|json|ya?ml|py|sh|css|html)$|^[A-Z]+$/;
const FORBIDDEN = [
  ['absolute path to a home folder', /(?<![\w.])(?:\/Users\/|\/home\/)(?!<|you\b|user\b)[A-Za-z][\w.-]*\/|[A-Z]:\\Users\\/],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}/],
  ['API key', /\bsk-[A-Za-z0-9_-]{24,}|\bAKIA[0-9A-Z]{16}\b|\bAIza[0-9A-Za-z_-]{35}\b|\bxox[abpr]-[0-9A-Za-z-]{20,}/],
];

export function checkRepository(root = ROOT) {
  const problems = [];
  const { manifest, plugins } = loadMarketplace(root);
  const names = new Set(plugins.map((p) => p.entry.name));
  const catalog = new Map(plugins.map((p) => [p.entry.name, new Set(p.components.map((c) => c.name))]));
  const deps = new Map(plugins.map((p) => [p.entry.name, (p.manifest.dependencies ?? []).map((d) => d.name ?? d)]));

  for (const { entry, dir, manifest: m, readme, changelog, compatibility, components } of plugins) {
    const report = (text) => problems.push(`${entry.name}: ${text}`);
    const extra = Object.keys(entry).filter((key) => !['name', 'source'].includes(key));
    if (extra.length) report(`marketplace.json repeats ${extra.join(', ')}; plugin.json is the source of truth`);
    for (const key of REQUIRED) if (!m[key] || m[key].length === 0) report(`plugin.json has no ${key}`);
    if (m.name !== entry.name) report(`plugin.json name is ${m.name}`);
    if (!SEMVER.test(m.version ?? '')) report(`version ${m.version} is not SemVer`);
    if (!readme) report('README.md is missing');
    if (!compatibility) report('COMPATIBILITY.md is missing');
    if (changelog[0]?.version !== m.version) report(`the newest CHANGELOG.md entry is ${changelog[0]?.version}, plugin.json says ${m.version}`);

    for (const dep of m.dependencies ?? []) {
      if (!names.has(dep.name)) report(`depends on unknown plugin ${dep.name ?? dep}`);
      if (!/^\^\d+\.\d+\.\d+$/.test(dep.version ?? '')) report(`dependency ${dep.name ?? dep} needs a range such as ^1.0.0`);
    }
    for (const component of components) {
      if (component.kind !== 'hook' && !component.data.description) report(`${component.kind} ${component.name} has no description`);
    }
    for (const file of walk(dir).filter((f) => f.endsWith('.md') && !f.includes(`${path.sep}evals${path.sep}`))) {
      const text = read(file);
      const where = path.relative(root, file);
      for (const [, plugin, component] of text.matchAll(/(?<![\w./-])([a-z][a-z0-9-]+):([a-z][a-z0-9-]+)(?![\w/])/g)) {
        if (!names.has(plugin)) continue;
        if (!catalog.get(plugin).has(component)) problems.push(`${where}: ${plugin}:${component} does not exist`);
        else if (plugin !== entry.name && !deps.get(entry.name).includes(plugin)) {
          problems.push(`${where}: uses ${plugin}:${component} but ${entry.name} does not depend on ${plugin}`);
        }
      }
      for (const [, target] of text.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]*\w)/g)) {
        if (!existsSync(path.join(dir, target))) problems.push(`${where}: \${CLAUDE_PLUGIN_ROOT}/${target} does not exist`);
      }
      for (const [, target] of text.matchAll(/\$\{CLAUDE_SKILL_DIR\}\/([\w./-]*\w)/g)) {
        if (!existsSync(path.join(path.dirname(file), target))) problems.push(`${where}: \${CLAUDE_SKILL_DIR}/${target} does not exist`);
      }
      const prose = text.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/`[^`\n]*`/g, '');
      for (const [, target] of prose.matchAll(/\]\((?!https?:|#|mailto:)([^)\s#]+)[^)]*\)/g)) {
        const resolved = path.resolve(path.dirname(file), target);
        if (!resolved.startsWith(dir + path.sep)) problems.push(`${where}: link leaves the plugin: ${target}`);
        else if (!existsSync(resolved)) problems.push(`${where}: broken link ${target}`);
      }
    }
  }

  const visit = (name, trail) => {
    if (trail.includes(name)) return problems.push(`dependency cycle: ${[...trail, name].join(' → ')}`);
    for (const dep of deps.get(name) ?? []) visit(dep, [...trail, name]);
  };
  for (const name of names) visit(name, []);

  const skip = new Set(['node_modules', 'dist', '.git', 'results', 'bodies']);
  const files = walk(root, skip);
  for (const file of files) {
    if (!TEXT.test(path.basename(file)) || path.basename(file) === 'package-lock.json') continue;
    const text = read(file);
    for (const [label, pattern] of FORBIDDEN) {
      const match = pattern.exec(text);
      if (match) problems.push(`${path.relative(root, file)}:${text.slice(0, match.index).split('\n').length}: ${label}`);
    }
  }
  if (!manifest.owner?.name) problems.push('marketplace.json has no owner');
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const problems = checkRepository();
  for (const problem of problems) console.error(`✗ ${problem}`);
  if (problems.length) process.exit(1);
  console.log('✓ repository rules');
}
