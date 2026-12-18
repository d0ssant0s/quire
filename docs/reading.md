# Reading components

Astro components for the parts of a documentation page that Markdown
doesn't cover: callouts, breadcrumbs, previous and next links, and tabs. Each
one takes plain data from the site, uses only the `--quire-*` tokens, follows
the theme switch, and has English defaults that a prop replaces. Their styles
live in `styles/reading.css`, which `theme.css` already imports, so a site
that imports `theme.css` needs no extra stylesheet.

They are available since 0.10.2. Until that release is tagged, they are only
on `main`; [CHANGELOG.md](../CHANGELOG.md) lists every release that exists.

The documentation site in `examples/basic` shows all of them working, with
their code, on one page, `examples/basic/src/pages/reading.astro` (served at
`/reading/`). Its layout uses `Breadcrumbs` and `PageNav` on every page.

Their text is English by default and comes from their own props, such as
`Callout`'s `title`, `PageNav`'s `previousText` and `nextText`, and each
component's `label`. They do not read the `QuireLabels` object the shell
components take ([localization.md](localization.md)); a site translates them by
passing its own text.

| Component | What it does |
| --- | --- |
| `Callout` | A passage set apart by its kind: `note`, `tip`, `important`, `warning` or `caution` |
| `Breadcrumbs` | A trail of links to the current page, ending with the page itself |
| `PageNav` | Links to the previous and next pages, for the foot of an article |
| `Tabs`, `TabItem` | Tabs over any content, with full keyboard support; sets can switch together |
| `CodeTabs` | Grouped code examples from data, highlighted in both themes |

The data types and two helpers come from `@d0ssant0s/quire/components/reading.ts`:
`CalloutType`, `Crumb`, `PageLink`, `CodeExample`, `calloutTitles`,
`navTrail` and `navNeighbours`.

## Callout

```astro
---
import Callout from '@d0ssant0s/quire/components/Callout.astro';
---
<Callout>A note adds context the reader may want.</Callout>
<Callout type="tip">Put the action first.</Callout>
<Callout type="warning" title="Before you upgrade">Back up the database.</Callout>
<Callout type="caution" title={false}>Only the tone and the icon, no title.</Callout>
```

| Prop | Default | Meaning |
| --- | --- | --- |
| `type` | `'note'` | `note` (info tone), `tip` (ok), `important` (accent), `warning` (warn) or `caution` (danger) |
| `title` | the English name of the type | The title above the content; `false` shows none |
| `class` | | More classes for the callout |

A callout has the `note` role. Its title is text, not a heading, so it never
shows up in the page's contents. The content can be anything: paragraphs,
lists, code, or another component. In print a callout is never split across
two pages. To translate the titles for a whole site, wrap `Callout` in a
component of your own that passes `title` from a table keyed by type, shaped
like `calloutTitles`.

## Breadcrumbs

Pass the trail yourself, or build it from the same `NavItem` tree that the
`Sidebar` uses:

```astro
---
import Breadcrumbs from '@d0ssant0s/quire/components/Breadcrumbs.astro';
import { navTrail } from '@d0ssant0s/quire/components/reading.ts';

const trail = [{ label: 'Home', href: '/' }, ...navTrail(sections, Astro.url.pathname)];
---
<Breadcrumbs items={trail} />
```

| Prop | Default | Meaning |
| --- | --- | --- |
| `items` | | `Crumb[]`: `{ label, href? }`. The last item is the current page |
| `label` | `'Breadcrumb'` | The name screen readers give the navigation |
| `class` | | More classes for the `<nav>` |

`navTrail(items, current)` returns the groups that contain the current page,
followed by the page itself. It compares `current` with each link's `href`
exactly, the same way `Sidebar` does, and returns an empty array when no link
matches. Groups have no address, so their steps show as plain text. The last
step is marked `aria-current="page"` and is never a link. An empty trail
renders nothing. The trail wraps on a narrow screen and is kept in print so the
reader can see where the page belongs.

## PageNav

```astro
---
import PageNav from '@d0ssant0s/quire/components/PageNav.astro';
import { navNeighbours } from '@d0ssant0s/quire/components/reading.ts';
---
<PageNav {...navNeighbours(sections, Astro.url.pathname)} />

<!-- or by hand, with a line under each title -->
<PageNav
  previous={{ label: 'Install', href: '/install/' }}
  next={{ label: 'Configure', href: '/configure/', description: 'Options and defaults' }}
  previousText="Précédent"
  nextText="Suivant"
/>
```

| Prop | Default | Meaning |
| --- | --- | --- |
| `previous`, `next` | | `PageLink`: `{ label, href, description? }`. Either can be left out |
| `label` | `'Pages'` | The name screen readers give the navigation |
| `previousText`, `nextText` | `'Previous'`, `'Next'` | The words shown above each title |
| `class` | | More classes for the `<nav>` |

`navNeighbours(items, current)` takes all the tree's links in order, across
groups, and returns the ones just before and just after the current page. On a
wide screen the two cards sit side by side, and the next link keeps the right
column even when there is no previous one. On a narrow screen they stack. The
links carry `rel="prev"` and `rel="next"`. The component is left out of print.

## Tabs

```astro
---
import TabItem from '@d0ssant0s/quire/components/TabItem.astro';
import Tabs from '@d0ssant0s/quire/components/Tabs.astro';
---
<Tabs label="Platform">
  <TabItem label="macOS">
    <p>Install Node.js with the installer or Homebrew.</p>
  </TabItem>
  <TabItem label="Linux">
    <p>Use your distribution's packages.</p>
  </TabItem>
  <TabItem label="Windows">
    <p id="windows-path">Add Node.js to PATH when the installer asks.</p>
  </TabItem>
</Tabs>
```

| Prop | Default | Meaning |
| --- | --- | --- |
| `label` | | The name screen readers give the tab row, such as `Package manager` |
| `syncKey` | | Sets that share a key switch together and remember the reader's choice |
| `storage` | `'quire'` | Prefix of the localStorage key `<storage>-tabs-<syncKey>`, like the other components' `storage` |
| `class` | | More classes for the set |

`TabItem` takes a single `label` prop, which becomes the text of its tab. Put
each `TabItem` directly inside `Tabs`. A panel can hold anything, including
another `Tabs`.

How it behaves:

- **Rendered at build time.** The tab row and the first panel are in the HTML,
  so the first panel shows before any script runs.
- **Keyboard**, following the WAI-ARIA tabs pattern: the row is a single tab
  stop. The arrow keys move between tabs and select them as they go, wrapping
  at the ends and reversed in right-to-left text. Home and End jump to the
  first and last tab, and Tab moves on to the open panel.
- **Several sets on a page**, nested sets included, each keep their own choice.
  Sets with the same `syncKey` switch together. The choice is remembered on the
  next page, and the tab the reader clicked stays where it was on screen even
  when sets above it change height.
- **Links**: when the address points at an element inside a hidden panel, as
  `#windows-path` does above, that panel opens. Each level of a nested set
  opens on the way down.
- **Without scripting** (`@media (scripting: none)`) and **in print**, every
  panel shows under its label and the tab row is left out.

## CodeTabs

A group of code examples from data. It is a `Tabs` set whose panels are
highlighted at build time with the same light and dark themes the integration
uses for Markdown. Inside a `quire-prose` article the code follows the theme
switch and gets `ArticleControls`' copy button.

```astro
---
import CodeTabs from '@d0ssant0s/quire/components/CodeTabs.astro';
import type { CodeExample } from '@d0ssant0s/quire/components/reading.ts';

const install: CodeExample[] = [
  { label: 'npm', lang: 'sh', code: 'npm install astro tailwindcss' },
  { label: 'pnpm', lang: 'sh', code: 'pnpm add astro tailwindcss' },
  { label: 'Yarn', lang: 'sh', code: 'yarn add astro tailwindcss' },
];
---
<CodeTabs examples={install} syncKey="package-manager" label="Package manager" />
```

| Prop | Default | Meaning |
| --- | --- | --- |
| `examples` | | `CodeExample[]`: `{ label, code, lang? }`. `lang` is any language Shiki knows; without it the code is plain text |
| `syncKey`, `label`, `storage`, `class` | | As for `Tabs` |

A single example makes a one-tab set, which works as a caption with the file's
name.

## Print

`reading.css` also styles the printed page, for any page that uses the shell:

- the header, sidebar, resize handle, contents rail, contents disclosure,
  search, copy controls and `PageNav` are left out;
- the article takes the paper's full width, and the page is light even when the
  dark theme is pinned, highlighted code included;
- code wraps instead of running off the paper, a wide table prints whole
  instead of scrolling inside its frame, its header row repeats on each page,
  and headings stay with the text after them;
- a Mermaid diagram wider than the paper shrinks to fit it, even below the
  three quarters of its size where it stops shrinking on screen;
- a link to another site shows its address after the link text;
- every tab panel shows, under its label.

To leave out more of a site's own markup, use Tailwind's `print:hidden`.

## Checking

`scripts/check-reading.mjs` tests all of this in Chromium against the built
example: structure and ARIA, pointer, keyboard and focus, synced, independent
and nested sets, links into hidden panels, no scripting, both themes, print,
printed diagrams on `/diagrams/`, and a phone's width. It then runs the same
checks against `astro dev` on a free local port, because the development
server marks up component HTML differently from a build. Run it on its own
after a build:

```sh
npm run build
node scripts/check-reading.mjs
```

It exports `checkReading(browser, base)`, which throws an error listing every
failure, so a larger browser check can run it with its own Playwright browser
and server, and `checkReadingInDev(browser)`, which starts and stops the
development server itself. `npm run check:browser` runs both.
