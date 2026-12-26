import type { ReactNode } from 'react';
import { artifactHref, pluginHref, replaceHash, searchHref, type SearchState, type Sort } from './router';
import { applyFilters, countValues, type SearchIndex } from './search';
import { KINDS, type Catalog, type ComponentEntry, type PluginEntry } from './types';
import { Body, Card, Command, Feed, KIND_MANY, KindBadge, Markdown, formatDate } from './ui';

export function Home({ catalog, search }: { catalog: Catalog; search: ReactNode }) {
  const keywords = countValues(catalog.entries.filter((entry) => entry.kind === 'plugin').flatMap((entry) => entry.keywords));
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Marketplace плагінів · скілів · агентів</p>
        <h1>Знайди потрібний артефакт і постав його одним copy-paste</h1>
        <p className="lead">Пошук по назвах, описах, README і тексту скілів. Усе працює прямо в браузері.</p>
        {search}
        <ul className="chips">
          {keywords.slice(0, 8).map(([keyword]) => (
            <li key={keyword}><a className="chip" href={searchHref({ keywords: [keyword] })}>#{keyword}</a></li>
          ))}
        </ul>
      </section>
      {catalog.entries.length === 0 ? (
        <section className="empty">
          <h2>Каталог порожній</h2>
          <p>Ще немає жодного плагіна. Додай перший, і після збірки він з’явиться тут.</p>
          <a className="button primary" href={`${catalog.marketplace.repository}/blob/main/CONTRIBUTING.md`}>Як додати плагін</a>
        </section>
      ) : (
        <>
          <section aria-labelledby="by-kind">
            <h2 id="by-kind">Переглянути за типом</h2>
            <ul className="stats">
              {KINDS.filter((kind) => catalog.stats[kind] > 0).map((kind) => (
                <li key={kind}>
                  <a href={searchHref({ kinds: [kind] })}>
                    <strong>{catalog.stats[kind]}</strong>
                    <span><span className="dot" data-kind={kind} />{KIND_MANY[kind]}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="news">
            <div className="section-head">
              <h2 id="news">Що нового</h2>
              <a href="#/whats-new">Усі релізи →</a>
            </div>
            <Feed items={catalog.releases.slice(0, 4)} />
          </section>
        </>
      )}
    </main>
  );
}

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

const plural = new Intl.PluralRules('uk');
const countLabel = (n: number) =>
  `${n} ${{ one: 'артефакт', few: 'артефакти', many: 'артефактів', other: 'артефакта', zero: '', two: '' }[plural.select(n)]}`;

export function Search({ catalog, index, state, bodies }: { catalog: Catalog; index: SearchIndex; state: SearchState; bodies: 'loading' | 'complete' | 'partial' }) {
  const set = (change: Partial<SearchState>) => replaceHash(searchHref({ ...state, ...change }));
  const results = applyFilters([...index.find(state.q)], state);
  const { entries } = catalog;
  const authors = countValues(entries.map((entry) => entry.author));
  const keywords = countValues(entries.map((entry) => entry.keywords).flat());
  const filtered = state.kinds.length > 0 || state.keywords.length > 0 || state.author !== '';
  const reset = () => set({ kinds: [], keywords: [], author: '' });
  return (
    <main className="page wide search-page">
      <aside aria-label="Фільтри">
        <div className="section-head">
          <h2>Фільтри</h2>
          <button type="button" className="link" onClick={reset} disabled={!filtered}>Скинути</button>
        </div>
        <fieldset>
          <legend>Тип</legend>
          {countValues(entries.map((entry) => entry.kind)).map(([kind, count]) => {
            const value = KINDS.find((item) => item === kind)!;
            return (
              <label key={kind} className="facet">
                <input type="checkbox" checked={state.kinds.includes(value)} onChange={() => set({ kinds: toggle(state.kinds, value) })} />
                <span className="dot" data-kind={kind} />
                <span>{KIND_MANY[value]}</span>
                <span className="mono faint">{count}</span>
              </label>
            );
          })}
        </fieldset>
        <fieldset>
          <legend>Keywords</legend>
          <div className="chips">
            {keywords.map(([keyword]) => (
              <button key={keyword} type="button" className="chip" aria-pressed={state.keywords.includes(keyword)} onClick={() => set({ keywords: toggle(state.keywords, keyword) })}>
                {keyword}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Автор</legend>
          {authors.map(([author, count]) => (
            <label key={author} className="facet">
              <input type="checkbox" checked={state.author === author} onChange={() => set({ author: state.author === author ? '' : author })} />
              <span>{author}</span>
              <span className="mono faint">{count}</span>
            </label>
          ))}
        </fieldset>
      </aside>
      <section aria-labelledby="results">
        <div className="section-head">
          <div>
            <h1 id="results">{state.q.trim() ? `Результати: «${state.q.trim()}»` : 'Усі артефакти'}</h1>
            <p className="muted" role="status">{countLabel(results.length)}</p>
          </div>
          <label className="sort">
            Сортувати
            <select value={state.sort} onChange={(event) => set({ sort: event.target.value as Sort })}>
              <option value="relevance">За релевантністю</option>
              <option value="name">За назвою</option>
              <option value="updated">Нещодавно оновлені</option>
            </select>
          </label>
        </div>
        {state.q && bodies === 'partial' && <p className="notice">Частина текстів не завантажилась, тому пошук по README і скілах неповний.</p>}
        {results.length ? (
          <ul className="cards">{results.map((entry) => <Card key={entry.id} entry={entry} />)}</ul>
        ) : (
          <div className="empty">
            <h2>Нічого не знайшли</h2>
            <p>Зміни запит або скинь фільтри. Описи плагінів англійською, тож спробуй англійські слова.</p>
            <button type="button" className="button" onClick={() => replaceHash('#/search')}>Показати все</button>
          </div>
        )}
      </section>
    </main>
  );
}

export function PluginPage({ plugin, catalog }: { plugin: PluginEntry; catalog: Catalog }) {
  const parts = catalog.entries.filter((entry): entry is ComponentEntry => entry.kind !== 'plugin' && entry.plugin === plugin.name);
  return (
    <main className="page narrow">
      <nav className="crumbs" aria-label="Шлях"><a href="#/search">Каталог</a> / <span>{plugin.displayName}</span></nav>
      <div className="title">
        <h1>{plugin.displayName}</h1>
        <span className="badge" data-kind="plugin">v{plugin.version}</span>
        {plugin.claudeCode && <span className="badge" data-kind="skill">Claude Code {plugin.claudeCode}</span>}
      </div>
      <p className="lead" lang="en">{plugin.description}</p>
      <p className="meta">
        Власник: {plugin.owner.url ? <a href={plugin.owner.url}>{plugin.owner.name}</a> : plugin.owner.name} · {plugin.license} · оновлено {formatDate(plugin.updated)} · <a href={plugin.github}>View on GitHub</a>
      </p>
      <Command text={plugin.install} />
      <p className="hint">Введи команду в сесії Claude Code. Уперше тут? <a href="#/getting-started">Спершу підключи marketplace</a>.</p>

      <section>
        <h2>Склад плагіна</h2>
        {KINDS.map((kind) => {
          const group = parts.filter((part) => part.kind === kind);
          return group.length > 0 && (
            <div key={kind} className="group">
              <h3><span className="dot" data-kind={kind} />{KIND_MANY[kind]} <span className="mono faint">{group.length}</span></h3>
              <ul className="parts">
                {group.map((part) => (
                  <li key={part.id}>
                    <a href={artifactHref(part.id)}>
                      <strong>{part.displayName}</strong>
                      <span lang="en">{part.description}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
      <section>
        <h2>Залежності</h2>
        {plugin.dependencies.length ? (
          <ul className="chips">
            {plugin.dependencies.map((dep) => <li key={dep.name}><a className="chip" href={pluginHref(dep.name)}>{dep.name} {dep.version}</a></li>)}
          </ul>
        ) : (
          <p className="muted">Плагін ні від чого не залежить.</p>
        )}
      </section>
      <section><h2>README</h2><div className="panel" lang="en"><Body file={plugin.body} /></div></section>
      <section><h2>Сумісність</h2><div className="panel" lang="en"><Markdown text={plugin.compatibility} /></div></section>
      <section>
        <h2>Changelog</h2>
        {plugin.changelog.map((release) => (
          <div key={release.version} className="panel release">
            <h3><span className="mono">v{release.version}</span> <time dateTime={release.date}>{formatDate(release.date)}</time></h3>
            <div lang="en"><Markdown text={release.notes} /></div>
          </div>
        ))}
      </section>
    </main>
  );
}

export function ArtifactPage({ entry }: { entry: ComponentEntry }) {
  return (
    <main className="page narrow">
      <nav className="crumbs" aria-label="Шлях"><a href="#/search">Каталог</a> / <a href={pluginHref(entry.plugin)}>{entry.pluginName}</a> / <span>{entry.displayName}</span></nav>
      <div className="title">
        <h1>{entry.displayName}</h1>
        <KindBadge kind={entry.kind} />
        <span className="mono faint">v{entry.version}</span>
      </div>
      <p className="lead" lang="en">{entry.description}</p>
      <dl className="facts">
        {entry.invocation && <div><dt>Виклик</dt><dd><code>{entry.invocation}</code></dd></div>}
        {entry.kind === 'skill' && <div><dt>Запуск</dt><dd>{entry.manualOnly ? 'Лише вручну' : 'Вручну або автоматично, коли підходить до задачі'}</dd></div>}
        {entry.model && <div><dt>Модель</dt><dd><code>{entry.model}</code></dd></div>}
        {entry.tools.length > 0 && (
          <div>
            <dt>{{ skill: 'Дозволено без запиту', command: 'Дозволено без запиту', hook: 'Спрацьовує для', agent: 'Інструменти', mcp: 'Інструменти' }[entry.kind]}</dt>
            <dd className="chips">{entry.tools.map((tool) => <code key={tool}>{tool}</code>)}</dd>
          </div>
        )}
      </dl>
      <Command text={entry.install} />
      <p className="hint">Встановлюється разом із плагіном <a href={pluginHref(entry.plugin)}>{entry.pluginName}</a>. <a href={entry.github}>View on GitHub</a></p>
      <section><h2>Документація</h2><div className="panel" lang="en"><Body file={entry.body} /></div></section>
    </main>
  );
}

export function WhatsNew({ catalog }: { catalog: Catalog }) {
  return (
    <main className="page narrow">
      <h1>Що нового</h1>
      {catalog.releases.length ? <Feed items={catalog.releases} /> : <p className="muted">Релізів ще немає.</p>}
    </main>
  );
}

export function GettingStarted({ catalog }: { catalog: Catalog }) {
  const { name, repository } = catalog.marketplace;
  const source = repository.replace('https://github.com/', '');
  const example = catalog.entries.find((entry) => entry.name === 'sdd-engineering') ?? catalog.entries.find((entry) => entry.kind === 'plugin');
  const plugin = `${example?.name ?? 'plugin'}@${name}`;
  const steps = [
    { title: 'Підключи marketplace', text: 'Виконай у терміналі в корені свого проєкту. Налаштування потрапить у .claude/settings.json, тож команда отримає його через Git.', command: `claude plugin marketplace add ${source} --scope project` },
    { title: 'Встанови плагін', text: 'Залежності встановляться разом із ним.', command: `claude plugin install ${plugin} --scope project` },
    { title: 'Перевір', text: 'У списку мають бути плагін і його залежності, без поля errors. Потім почни нову сесію або виконай /reload-plugins.', command: 'claude plugin list --json' },
  ];
  return (
    <main className="page narrow">
      <h1>Як підключити marketplace</h1>
      <p className="lead">Три команди. Спершу додай marketplace як джерело, потім став плагіни.</p>
      <ol className="steps">
        {steps.map((step) => (
          <li key={step.title}>
            <h2>{step.title}</h2>
            <p>{step.text}</p>
            <Command text={step.command} label="Копіювати" prompt="$" />
          </li>
        ))}
      </ol>
      <section>
        <h2>Як оновити</h2>
        <p>Це дві окремі дії. Перша оновлює список плагінів і версій, але не чіпає встановлене. Друга переводить встановлений плагін на нову версію.</p>
        <Command text={`claude plugin marketplace update ${name}`} label="Копіювати" prompt="$" />
        <Command text={`claude plugin update ${plugin} --scope project`} label="Копіювати" prompt="$" />
        <p>Щоб повернутися на попередню версію, <a href={`${repository}/blob/main/docs/RELEASES.md#roll-back`}>дотримуйся інструкції</a>.</p>
      </section>
    </main>
  );
}

export function NotFound({ what = 'Такої сторінки немає' }: { what?: string }) {
  return (
    <main className="page narrow">
      <div className="empty">
        <h1>{what}</h1>
        <p>Можливо, адреса змінилася.</p>
        <a className="button primary" href="#/search">До каталогу</a>
      </div>
    </main>
  );
}
