import { useSyncExternalStore } from 'react';
import { KINDS, type Kind } from './types';

export const SORTS = ['relevance', 'name', 'updated'] as const;
export type Sort = (typeof SORTS)[number];
export type SearchState = { q: string; kinds: Kind[]; keywords: string[]; author: string; sort: Sort };

export type Route =
  | { page: 'home' | 'whats-new' | 'getting-started' | 'not-found' }
  | { page: 'search'; search: SearchState }
  | { page: 'plugin'; name: string }
  | { page: 'artifact'; id: string };

export const EMPTY_SEARCH: SearchState = { q: '', kinds: [], keywords: [], author: '', sort: 'relevance' };

export function parseHash(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split(/\?(.*)/s);
  const [, page = '', ...rest] = path.split('/');
  let value: string;
  try {
    value = decodeURIComponent(rest.join('/'));
  } catch {
    return { page: 'not-found' };
  }
  if (page === 'plugin' && value) return { page, name: value };
  if (page === 'artifact' && value) return { page, id: value };
  if (value) return { page: 'not-found' };
  if (page === '') return { page: 'home' };
  if (page === 'whats-new' || page === 'getting-started') return { page };
  if (page !== 'search') return { page: 'not-found' };

  const params = new URLSearchParams(query);
  const sort = params.get('sort') as Sort;
  return {
    page,
    search: {
      q: params.get('q') ?? '',
      kinds: KINDS.filter((kind) => params.getAll('kind').includes(kind)),
      keywords: [...new Set(params.getAll('keyword'))],
      author: params.get('author') ?? '',
      sort: SORTS.includes(sort) ? sort : 'relevance',
    },
  };
}

export function searchHref(change: Partial<SearchState> = {}): string {
  const state = { ...EMPTY_SEARCH, ...change };
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  for (const kind of state.kinds) params.append('kind', kind);
  for (const keyword of state.keywords) params.append('keyword', keyword);
  if (state.author) params.set('author', state.author);
  if (state.sort !== 'relevance') params.set('sort', state.sort);
  const query = params.toString();
  return query ? `#/search?${query}` : '#/search';
}

export const pluginHref = (name: string) => `#/plugin/${encodeURIComponent(name)}`;
export const artifactHref = (id: string) => `#/artifact/${encodeURIComponent(id)}`;
export const entryHref = (entry: { kind: Kind; name: string; id: string }) =>
  entry.kind === 'plugin' ? pluginHref(entry.name) : artifactHref(entry.id);

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Changes the address without a new history entry, so typing does not fill the Back button. */
export function replaceHash(hash: string) {
  history.replaceState(null, '', hash);
  notify();
}

export function useHash(): string {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      window.addEventListener('hashchange', listener);
      return () => {
        listeners.delete(listener);
        window.removeEventListener('hashchange', listener);
      };
    },
    () => window.location.hash,
  );
}
