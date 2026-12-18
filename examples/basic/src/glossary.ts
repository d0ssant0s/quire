// The site's glossary, in one place: the glossary page renders it, and the
// definition dialog shows one entry from it. Definitions are HTML written
// here, in the site's source, so they are safe to insert.
import type { GlossaryEntry } from '@d0ssant0s/quire';

export interface GlossarySection {
  title: string;
  id: string;
  entries: GlossaryEntry[];
}

export const glossary: GlossarySection[] = [
  {
    title: 'Page shell',
    id: 'page-shell',
    entries: [
      { term: 'Brand', anchor: 'brand', definition: '<p>The site’s name. Framed, it heads the sidebar on a desktop and moves back into the header when the sidebar is collapsed.</p>' },
      { term: 'Contents rail', anchor: 'contents-rail', definition: '<p>The column right of the article that lists the page’s headings and marks the one being read. It appears once the window is wide enough.</p>', avoid: 'table of contents, outline' },
      { term: 'Drawer', anchor: 'drawer', definition: '<p>The sidebar on a phone, slid over the page by the menu button and closed by Escape, the scrim or the button.</p>', avoid: 'hamburger menu' },
      { term: 'Frame', anchor: 'frame', definition: '<p>The layout a <code>Header</code> in <code>Page</code>’s <code>header</code> slot gets: a full-height sidebar beside a header that starts at the sidebar’s edge, as two panes.</p>' },
      { term: 'Narrow contents', anchor: 'narrow-contents', definition: '<p>The page’s headings in a disclosure at the top of the article, shown only where the contents rail is not.</p>' },
    ],
  },
  {
    title: 'Reading',
    id: 'reading',
    entries: [
      { term: 'Article', anchor: 'article', definition: '<p>The element that holds a page’s rendered Markdown, marked with <code>quire-prose</code>. The copy controls and the search index read it.</p>' },
      { term: 'Callout', anchor: 'callout', definition: '<p>A passage set apart by its kind: note, tip, important, warning or caution, each in its own tone.</p>', avoid: 'admonition, alert box' },
      { term: 'Reading class', anchor: 'reading-class', definition: '<p>A class in <code>prose.css</code> or <code>reading.css</code> for markup that has no element to put a utility on. Every one starts with <code>quire-</code>.</p>' },
      { term: 'Sync key', anchor: 'sync-key', definition: '<p>The name that makes tab sets switch together. The reader’s choice is kept under it for the next page.</p>' },
    ],
  },
  {
    title: 'Theming',
    id: 'theming',
    entries: [
      { term: 'Storage prefix', anchor: 'storage-prefix', definition: '<p>The start of every browser storage key quire writes, <code>quire</code> by default, so two sites on one origin keep their readers’ choices apart.</p>' },
      { term: 'Token', anchor: 'token', definition: '<p>A <code>--quire-*</code> custom property. Every colour, font and layout size comes from one, and each colour is written once for light and dark.</p>', avoid: 'design variable' },
      { term: 'Tone', anchor: 'tone', definition: '<p>One of the five status colours, ok, warn, danger, info and neutral, each with a soft background.</p>' },
    ],
  },
  {
    title: 'Search and labels',
    id: 'search-and-labels',
    entries: [
      { term: 'Endpoint', anchor: 'endpoint', definition: '<p>A URL that answers a query as JSON, asked as <code>&lt;endpoint&gt;?q=&lt;query&gt;</code>.</p>' },
      { term: 'Labels', anchor: 'labels', definition: '<p>One object of the site’s text for every built-in string and accessible name, passed to each component as <code>labels</code>.</p>', avoid: 'i18n strings' },
      { term: 'Source', anchor: 'source', definition: '<p>A function the site’s own Vue code passes to <code>Search</code>, which answers a query with results and, optionally, filter counts.</p>' },
    ],
  },
];

export const entries: GlossaryEntry[] = glossary.flatMap((section) => section.entries);
