import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { App } from '../src/App';
import { renderMarkdown } from '../src/markdown';
import { parseHash, searchHref } from '../src/router';
import { applyFilters, createIndex } from '../src/search';
import type { ComponentEntry, PluginEntry } from '../src/types';

const plugin = {
  id: 'plugin:sdd', kind: 'plugin', name: 'sdd', displayName: 'SDD', description: 'Spec to code.', keywords: ['spec'],
  plugin: 'sdd', pluginName: 'SDD', version: '1.10.0', author: 'Ann', updated: '2026-01-15', install: '/plugin install sdd@market',
  github: 'https://github.com/o/r/tree/main/plugins/sdd', body: 'bodies/plugin--sdd.md', invocation: '', tools: [],
  owner: { name: 'Ann' }, license: 'MIT', claudeCode: '>=2.1.110', compatibility: 'Any system', dependencies: [{ name: 'base', version: '^1.0.0' }],
  components: [], changelog: [{ version: '1.10.0', date: '2026-01-15', notes: 'First.' }],
} satisfies PluginEntry;
const skill = {
  ...plugin, id: 'skill:base/zod', kind: 'skill', name: 'zod', displayName: 'Zod', description: 'Schemas.', keywords: ['types'],
  plugin: 'base', pluginName: 'Base', author: 'Bob', updated: '2026-02-01', body: 'bodies/skill--base--zod.md', invocation: '/base:zod', manualOnly: false, install: '/plugin install base@market',
} as ComponentEntry;
const entries = [plugin, skill];

describe('routes', () => {
  test('search state survives a round trip through the address', () => {
    const search = { q: 'a & b=c', kinds: ['skill' as const], keywords: ['x', 'y'], author: 'Ann', sort: 'name' as const };
    expect(parseHash(searchHref(search))).toEqual({ page: 'search', search });
  });
  test('artifact ids are decoded', () => {
    expect(parseHash('#/artifact/skill%3Abase%2Fzod')).toEqual({ page: 'artifact', id: 'skill:base/zod' });
  });
  test.each(['#/nope', '#/plugin/', '#/plugin/%E0%A4%A', '#/whats-new/x'])('%s is not found', (hash) => {
    expect(parseHash(hash).page).toBe('not-found');
  });
  test('unknown filter values are dropped', () => {
    expect(parseHash('#/search?kind=evil&sort=evil')).toMatchObject({ search: { kinds: [], sort: 'relevance' } });
  });
});

describe('search', () => {
  const index = createIndex(entries, new Map([['skill:base/zod', 'Use safeParse at the boundary']]));
  test('finds by name, prefix, typo and body text', () => {
    expect(index.find('zo')).toEqual([skill]);
    expect(index.find('schmas')).toEqual([skill]);
    expect(index.find('safeparse')).toEqual([skill]);
  });
  test('needs every word to match', () => expect(index.find('zod missing')).toEqual([]));
  test('filters and sorts', () => {
    const all = { q: '', kinds: [], keywords: [], author: '', sort: 'updated' as const };
    expect(applyFilters([...entries], all)).toEqual([skill, plugin]);
    expect(applyFilters([...entries], { ...all, author: 'Ann' })).toEqual([plugin]);
  });
});

describe('markdown', () => {
  test.each([
    '<img src=x onerror=alert(1)>', '<script>alert(1)</script>', '[x](javascript:alert(1))', '<a href="java&#10;script:alert(1)">x</a>',
    '<svg><a xlink:href="javascript:alert(1)">x</a></svg>', '<iframe src="https://example.com"></iframe>', '<p style="position:fixed" onclick="x()">x</p>', '<form action="https://example.com"><input name="p"></form>',
  ])('removes active content: %s', (source) => {
    expect(renderMarkdown(source)).not.toMatch(/script|onerror|onclick|<iframe|<img|<form|<input|style=|<svg/i);
  });
  test('keeps code, tables and web links', () => {
    const html = renderMarkdown('| a |\n|---|\n| `b` |\n\n[c](https://example.com) [d](#e)');
    expect(html).toContain('<code>b</code>');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).not.toContain('#e');
  });
});

describe('app', () => {
  const files: Record<string, unknown> = {
    'index.json': { marketplace: { name: 'market', description: '', owner: 'Team', repository: 'https://github.com/o/r' }, entries },
    'releases.json': [{ plugin: 'sdd', displayName: 'SDD', version: '1.10.0', date: '2026-01-15', notes: 'First.' }],
    'stats.json': { plugin: 1, skill: 1, agent: 0, command: 0, hook: 0, mcp: 0 },
  };
  beforeEach(() => {
    window.scrollTo = () => {};
    HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    vi.stubGlobal('fetch', async (file: string) =>
      files[file] ? Response.json(files[file]) : file.startsWith('bodies/') ? new Response('Hello **reader**') : new Response('', { status: 404 }));
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    window.location.hash = '';
  });
  const open = async (hash: string) => {
    window.location.hash = hash;
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(screen.queryByText('Завантаження каталогу…')).toBeNull());
    return user;
  };

  test('Copy install copies the command that is shown', async () => {
    const user = await open('#/plugin/sdd');
    await user.click(screen.getByRole('button', { name: 'Copy install' }));
    expect(await navigator.clipboard.readText()).toBe('/plugin install sdd@market');
    expect(screen.getByRole('status').textContent).toContain('Скопійовано');
  });
  test('a failed copy is not reported as success', async () => {
    const user = await open('#/plugin/sdd');
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await user.click(screen.getByRole('button', { name: 'Copy install' }));
    expect(screen.getByRole('status').textContent).toContain('Не вдалося');
  });
  test('the plugin page shows version, owner, compatibility and dependencies', async () => {
    await open('#/plugin/sdd');
    expect(screen.getAllByText('v1.10.0').length).toBeGreaterThan(0);
    expect(screen.getByText('Claude Code >=2.1.110')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'base ^1.0.0' }).getAttribute('href')).toBe('#/plugin/base');
    expect((await screen.findByText('reader')).tagName).toBe('STRONG');
  });
  test('typing on the home page opens the results and keeps the focus', async () => {
    const user = await open('#/');
    await user.type(screen.getByRole('searchbox'), 'zod');
    await waitFor(() => expect(window.location.hash).toBe('#/search?q=zod'));
    const list = within(screen.getByRole('region', { name: /zod/ }));
    expect(list.getAllByRole('listitem')).toHaveLength(1);
  });
  test('the palette opens with the keyboard and goes to an entry', async () => {
    const user = await open('#/');
    await user.keyboard('{Control>}k{/Control}');
    await user.type(screen.getByRole('combobox'), 'zod{Enter}');
    await waitFor(() => expect(parseHash(window.location.hash)).toEqual({ page: 'artifact', id: 'skill:base/zod' }));
  });
  test('an unknown plugin says so', async () => {
    await open('#/plugin/nope');
    expect(screen.getByRole('heading', { name: 'Такого плагіна немає' })).toBeTruthy();
  });
  test('a failed load offers a retry', async () => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 500 }));
    await open('#/');
    expect((await screen.findByRole('alert')).textContent).toContain('Каталог не завантажився');
  });
});
