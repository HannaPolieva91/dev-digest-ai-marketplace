import DOMPurify from 'dompurify';
import { Marked } from 'marked';

const marked = new Marked({ gfm: true });

/**
 * Turns Markdown from the repository into safe HTML. The text comes from pull requests, so it is
 * always cleaned here, and this is the only source of HTML in the app.
 */
export function renderMarkdown(markdown: string): string {
  const html = marked.parse(markdown, { async: false });
  const clean = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'iframe', 'img', 'video', 'audio'],
    FORBID_ATTR: ['style', 'id', 'name', 'class'],
    RETURN_DOM_FRAGMENT: true,
  });
  if (!clean) return '';
  for (const link of clean.querySelectorAll('a')) {
    const href = link.getAttribute('href') ?? '';
    // An in-page anchor would replace the route in the hash, so only web links stay links.
    if (!/^https?:\/\//.test(href)) link.replaceWith(...link.childNodes);
    else {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
  }
  for (const table of clean.querySelectorAll('table')) {
    const scroller = document.createElement('div');
    scroller.className = 'table-scroll';
    table.replaceWith(scroller);
    scroller.append(table);
  }
  const holder = document.createElement('div');
  holder.append(clean);
  return holder.innerHTML;
}
