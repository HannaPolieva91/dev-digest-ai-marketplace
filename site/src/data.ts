import { useEffect, useState } from 'react';
import type { Catalog, FeedItem, Kind, Entry } from './types';

async function get(file: string): Promise<Response> {
  const response = await fetch(file);
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  return response;
}

export async function loadCatalog(): Promise<Catalog> {
  const [index, releases, stats] = await Promise.all(
    ['index.json', 'releases.json', 'stats.json'].map(async (file) => (await get(file)).json()),
  );
  return { ...(index as Pick<Catalog, 'marketplace' | 'entries'>), releases: releases as FeedItem[], stats: stats as Record<Kind, number> };
}

const bodies = new Map<string, Promise<string>>();
export function loadBody(file: string): Promise<string> {
  let body = bodies.get(file);
  if (!body) {
    body = get(file).then((response) => response.text());
    body.catch(() => bodies.delete(file));
    bodies.set(file, body);
  }
  return body;
}

export type Loaded<T> = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; value: T };

export function useLoaded<T>(load: () => Promise<T>, key: string): Loaded<T> {
  const [state, setState] = useState<{ key: string; result: Loaded<T> }>({ key, result: { status: 'loading' } });
  useEffect(() => {
    let current = true;
    load().then(
      (value) => current && setState({ key, result: { status: 'ready', value } }),
      () => current && setState({ key, result: { status: 'failed' } }),
    );
    return () => {
      current = false;
    };
    // `key` identifies the request; `load` is a new function on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.result : { status: 'loading' };
}

/** All Markdown texts for search. A text that fails to load is skipped and reported. */
export async function loadBodies(entries: Entry[]) {
  const texts = new Map<string, string>();
  const results = await Promise.allSettled(
    entries.map(async (entry) => texts.set(entry.id, await loadBody(entry.body))),
  );
  return { texts, complete: results.every((result) => result.status === 'fulfilled') };
}
