import MiniSearch from 'minisearch';
import type { SearchState } from './router';
import type { Entry } from './types';

export type SearchIndex = { find: (query: string) => Entry[] };

/** `bodies` maps an entry id to its Markdown. It is empty until the texts have loaded. */
export function createIndex(entries: Entry[], bodies: ReadonlyMap<string, string> = new Map()): SearchIndex {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const index = new MiniSearch({
    fields: ['name', 'displayName', 'keywords', 'description', 'body'],
    searchOptions: {
      boost: { name: 6, displayName: 6, keywords: 3, description: 2, body: 0.5 },
      prefix: true,
      fuzzy: (term) => (term.length > 4 ? 0.2 : false),
      combineWith: 'AND',
    },
  });
  index.addAll(
    entries.map((entry) => ({
      id: entry.id,
      name: entry.name,
      displayName: entry.displayName,
      keywords: entry.keywords.join(' '),
      description: entry.description,
      body: bodies.get(entry.id) ?? '',
    })),
  );
  return {
    find: (query) =>
      query.trim() ? index.search(query).flatMap((hit) => byId.get(hit.id as string) ?? []) : entries,
  };
}

export function applyFilters(found: Entry[], { kinds, keywords, author, sort }: SearchState): Entry[] {
  const result = found.filter(
    (entry) =>
      (!kinds.length || kinds.includes(entry.kind)) &&
      (!keywords.length || keywords.some((keyword) => entry.keywords.includes(keyword))) &&
      (!author || entry.author === author),
  );
  if (sort === 'name') result.sort((a, b) => a.displayName.localeCompare(b.displayName));
  if (sort === 'updated') result.sort((a, b) => b.updated.localeCompare(a.updated));
  return result;
}

/** Values with their number of entries, most frequent first. */
export function countValues(values: string[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
