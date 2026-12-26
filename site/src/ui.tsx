import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { loadBody, useLoaded } from './data';
import { renderMarkdown } from './markdown';
import { entryHref } from './router';
import type { Entry, FeedItem, Kind } from './types';

export const KIND_ONE: Record<Kind, string> = {
  plugin: 'плагін', skill: 'скіл', agent: 'агент', command: 'команда', hook: 'hook', mcp: 'MCP',
};
export const KIND_MANY: Record<Kind, string> = {
  plugin: 'Плагіни', skill: 'Скіли', agent: 'Агенти', command: 'Команди', hook: 'Hooks', mcp: 'MCP-сервери',
};

export const formatDate = (date: string) =>
  date
    ? new Intl.DateTimeFormat('uk', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(date))
    : '';

type CopyResult = 'copied' | 'failed';
const ToastContext = createContext<(result: CopyResult) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ result: CopyResult; id: number } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.result === 'copied' ? 2000 : 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  const show = useMemo(() => (result: CopyResult) => setToast({ result, id: Date.now() }), []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-region" role="status">
        {toast && (
          <div className="toast" key={toast.id}>
            {toast.result === 'copied' ? '✓ Скопійовано в буфер' : 'Не вдалося скопіювати. Виділіть команду й скопіюйте вручну.'}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function CopyButton({ text, label = 'Copy install', about, className = 'button' }: { text: string; label?: string; about?: string; className?: string }) {
  const show = useContext(ToastContext);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      show('copied');
    } catch {
      show('failed');
    }
  };
  return (
    <button type="button" className={className} onClick={copy} aria-label={about ? `${label}: ${about}` : undefined}>
      {copied ? 'Скопійовано ✓' : label}
    </button>
  );
}

export function Command({ text, label, prompt = '›' }: { text: string; label?: string; prompt?: string }) {
  return (
    <div className="command">
      <code>
        <span className="prompt" aria-hidden="true">{prompt}</span>
        {text}
      </code>
      <CopyButton text={text} label={label} className="button primary" />
    </div>
  );
}

export function KindBadge({ kind }: { kind: Kind }) {
  return <span className="badge" data-kind={kind}>{KIND_ONE[kind]}</span>;
}

export function Markdown({ text }: { text: string }) {
  const html = useMemo(() => renderMarkdown(text), [text]);
  return <div className="markdown" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Body({ file }: { file: string }) {
  const body = useLoaded(() => loadBody(file), file);
  if (body.status === 'loading') return <p className="muted">Завантаження…</p>;
  if (body.status === 'failed') return <p className="notice">Не вдалося завантажити текст. Оновіть сторінку.</p>;
  return body.value.trim() ? <Markdown text={body.value} /> : <p className="muted">Опису немає.</p>;
}

export function Card({ entry }: { entry: Entry }) {
  return (
    <li className="card">
      <div className="card-main">
        <div className="card-top">
          <KindBadge kind={entry.kind} />
          <span className="mono faint">v{entry.version}</span>
        </div>
        <h2><a href={entryHref(entry)}>{entry.displayName}</a></h2>
        <p lang="en">{entry.description}</p>
        <div className="tags">{entry.keywords.slice(0, 3).map((keyword) => <span key={keyword}>#{keyword}</span>)}</div>
      </div>
      <div className="card-foot">
        <span>{entry.kind === 'plugin' ? entry.author : entry.pluginName}</span>
        <CopyButton text={entry.install} about={entry.pluginName} className="button small" />
      </div>
    </li>
  );
}

/** The first sentence or line of the release notes, without Markdown marks. */
const summary = (notes: string) => (notes.split('\n').find((line) => line.trim()) ?? '').replace(/^[-*#\s]+|[`*]/g, '');

export function Feed({ items }: { items: FeedItem[] }) {
  return (
    <ul className="feed">
      {items.map((item) => (
        <li key={`${item.plugin}@${item.version}`}>
          <a href={entryHref({ kind: 'plugin', name: item.plugin, id: '' })}>
            <span className="badge" data-kind="plugin">v{item.version}</span>
            <span className="feed-text">
              <strong>{item.displayName}</strong>
              <span lang="en">{summary(item.notes)}</span>
            </span>
            <time dateTime={item.date}>{formatDate(item.date)}</time>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Palette({ find, onClose }: { find: (query: string) => Entry[]; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const results = find(query).slice(0, 8);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const open = (entry: Entry | undefined) => {
    if (!entry) return;
    window.location.hash = entryHref(entry);
    onClose();
  };
  return (
    <dialog ref={dialog} className="palette" aria-label="Швидкий перехід" onClose={onClose} onClick={(event) => event.target === dialog.current && onClose()}>
      <div className="palette-box">
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={results[active] ? `palette-${active}` : undefined}
          aria-label="Перейти до артефакту"
          placeholder="Перейти до артефакту…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || !results.length) return;
            if (event.key === 'ArrowDown') setActive((active + 1) % results.length);
            else if (event.key === 'ArrowUp') setActive((active - 1 + results.length) % results.length);
            else if (event.key === 'Enter') open(results[active]);
            else return;
            event.preventDefault();
          }}
        />
        <ul id="palette-list" role="listbox" aria-label="Результати">
          {results.map((entry, i) => (
            <li key={entry.id} id={`palette-${i}`} role="option" aria-selected={i === active} onMouseMove={() => setActive(i)} onClick={() => open(entry)}>
              <span className="dot" data-kind={entry.kind} />
              <span>{entry.displayName}</span>
              <span className="faint">{entry.kind === 'plugin' ? entry.author : entry.pluginName}</span>
              <span className="mono faint">{KIND_ONE[entry.kind]}</span>
            </li>
          ))}
        </ul>
        {!results.length && <p className="muted">Нічого не знайдено</p>}
      </div>
    </dialog>
  );
}
