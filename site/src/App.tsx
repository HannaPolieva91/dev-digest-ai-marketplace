import { useEffect, useMemo, useRef, useState } from 'react';
import { loadBodies, loadCatalog, useLoaded } from './data';
import { ArtifactPage, GettingStarted, Home, NotFound, PluginPage, Search, WhatsNew } from './pages';
import { EMPTY_SEARCH, parseHash, replaceHash, searchHref, useHash, type Route } from './router';
import { createIndex } from './search';
import type { Catalog, ComponentEntry, PluginEntry } from './types';
import { Palette, ToastProvider } from './ui';

type Theme = 'dark' | 'light';
const THEME_KEY = 'catalog-theme';

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch { /* storage is blocked */ }
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function App() {
  const [theme, setTheme] = useState(initialTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch { /* storage is blocked */ }
  };
  const catalog = useLoaded(loadCatalog, 'catalog');
  if (catalog.status === 'loading') return <main className="page"><p className="muted" role="status">Завантаження каталогу…</p></main>;
  if (catalog.status === 'failed') {
    return (
      <main className="page">
        <div className="empty" role="alert">
          <h1>Каталог не завантажився</h1>
          <p>Перевір з’єднання та спробуй ще раз.</p>
          <button type="button" className="button primary" onClick={() => window.location.reload()}>Оновити</button>
        </div>
      </main>
    );
  }
  return <ToastProvider><Shell catalog={catalog.value} theme={theme} toggleTheme={toggleTheme} /></ToastProvider>;
}

function pageTitle(route: Route, catalog: Catalog): string {
  if (route.page === 'plugin') return catalog.entries.find((e) => e.kind === 'plugin' && e.name === route.name)?.displayName ?? 'Не знайдено';
  if (route.page === 'artifact') return catalog.entries.find((e) => e.id === route.id)?.displayName ?? 'Не знайдено';
  return { home: '', search: 'Пошук', 'whats-new': 'Що нового', 'getting-started': 'Як почати', 'not-found': 'Не знайдено' }[route.page];
}

function Shell({ catalog, theme, toggleTheme }: { catalog: Catalog; theme: Theme; toggleTheme: () => void }) {
  const hash = useHash();
  const route = useMemo(() => parseHash(hash), [hash]);
  const [palette, setPalette] = useState(false);
  const texts = useLoaded(() => loadBodies(catalog.entries), 'bodies');
  const index = useMemo(
    () => createIndex(catalog.entries, texts.status === 'ready' ? texts.value.texts : undefined),
    [catalog, texts],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.code === 'KeyK') {
        event.preventDefault();
        setPalette((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const title = pageTitle(route, catalog);
  useEffect(() => {
    document.title = title ? `${title} · Каталог dev-digest` : 'Каталог плагінів dev-digest';
  }, [title]);
  const place = route.page === 'search' ? 'search' : hash;
  const firstPlace = useRef(place);
  useEffect(() => {
    if (firstPlace.current === place) return;
    firstPlace.current = place;
    window.scrollTo(0, 0);
  }, [place]);

  const query = route.page === 'search' ? route.search.q : '';
  const onQuery = (q: string) => {
    // The first letter opens the search page as a new history entry; the rest replace it.
    if (route.page === 'search') replaceHash(searchHref({ ...route.search, q }));
    else window.location.hash = searchHref({ ...EMPTY_SEARCH, q });
  };

  return (
    <>
      <header>
        <a className="brand" href="#/"><span className="logo" aria-hidden="true">◆</span><span>Каталог</span></a>
        {route.page === 'home' ? <span className="spacer" /> : <SearchField query={query} onQuery={onQuery} focus={route.page === 'search'} />}
        <nav aria-label="Головна навігація">
          <a href="#/getting-started">Як почати</a>
          <a href={catalog.marketplace.repository}>GitHub</a>
        </nav>
        <button type="button" className="icon palette-button" onClick={() => setPalette(true)} aria-label="Швидкий перехід, Command або Control плюс K">⌘K</button>
        <button type="button" className="icon" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}>{theme === 'dark' ? '☾' : '☀'}</button>
      </header>
      {palette && <Palette find={index.find} onClose={() => setPalette(false)} />}
      {renderPage()}
    </>
  );

  function renderPage() {
    switch (route.page) {
      case 'home':
        return <Home catalog={catalog} search={<SearchField query="" onQuery={onQuery} large />} />;
      case 'search': {
        const bodies = texts.status !== 'ready' ? 'loading' : texts.value.complete ? 'complete' : 'partial';
        return <Search catalog={catalog} index={index} state={route.search} bodies={bodies} />;
      }
      case 'plugin': {
        const plugin = catalog.entries.find((entry): entry is PluginEntry => entry.kind === 'plugin' && entry.name === route.name);
        return plugin ? <PluginPage plugin={plugin} catalog={catalog} /> : <NotFound what="Такого плагіна немає" />;
      }
      case 'artifact': {
        const artifact = catalog.entries.find((entry): entry is ComponentEntry => entry.kind !== 'plugin' && entry.id === route.id);
        return artifact ? <ArtifactPage entry={artifact} /> : <NotFound what="Такого артефакту немає" />;
      }
      case 'whats-new':
        return <WhatsNew catalog={catalog} />;
      case 'getting-started':
        return <GettingStarted catalog={catalog} />;
      default:
        return <NotFound />;
    }
  }
}

function SearchField({ query, onQuery, focus = false, large = false }: { query: string; onQuery: (q: string) => void; focus?: boolean; large?: boolean }) {
  return (
    <search className={large ? 'field large' : 'field'}>
      <input
        type="search"
        aria-label="Пошук по каталогу"
        placeholder={large ? 'Що треба? Наприклад, react testing' : 'Пошук по каталогу…'}
        value={query}
        autoFocus={focus}
        onChange={(event) => onQuery(event.target.value)}
      />
    </search>
  );
}
