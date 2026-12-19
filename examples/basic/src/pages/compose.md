---
layout: ../layouts/Docs.astro
title: Compose a page
description: Put the shell's components together in one layout, give it the site's navigation, and every page that uses it gets the header, sidebar and contents.
---

## A layout

A documentation layout is one Astro component. Markdown pages name it as their
`layout` and receive their `frontmatter` and `headings` from Astro.

```astro
---
// src/layouts/Docs.astro
import type { MarkdownHeading } from 'astro';
import ArticleControls from '@d0ssant0s/quire/components/ArticleControls.astro';
import Contents from '@d0ssant0s/quire/components/Contents.astro';
import Header from '@d0ssant0s/quire/components/Header.astro';
import NarrowContents from '@d0ssant0s/quire/components/NarrowContents.astro';
import Page from '@d0ssant0s/quire/components/Page.astro';
import Sidebar from '@d0ssant0s/quire/components/Sidebar.astro';
import ThemeScript from '@d0ssant0s/quire/components/ThemeScript.astro';
import { sections } from '../site';
import '../styles/site.css';

interface Props {
  frontmatter: { title: string };
  headings: MarkdownHeading[];
}
const { frontmatter, headings } = Astro.props;
---
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{frontmatter.title} · My docs</title>
    <ThemeScript />
  </head>
  <body class="min-h-screen bg-bg text-fg">
    <Page>
      <Header slot="header" menu>
        <a href="/" data-quire-brand class="font-semibold">My docs</a>
      </Header>
      <a slot="brand" href="/" class="font-semibold">My docs</a>
      <Sidebar slot="sidebar" items={sections} current={Astro.url.pathname} />
      <h1 class="text-[32px] font-semibold">{frontmatter.title}</h1>
      <NarrowContents headings={headings} class="mt-6" />
      <article class="quire-prose mt-8"><slot /></article>
      {headings.length > 0 && <Contents slot="rail" headings={headings} tree />}
    </Page>
    <ArticleControls />
  </body>
</html>
```

```md
---
# src/pages/install.md
layout: ../layouts/Docs.astro
title: Install
---

## Requirements
```

What each part does:

- `ThemeScript` in `<head>` restores the reader's theme, a collapsed sidebar and
  the sidebar's width before the page paints, so nothing flickers.
- `Header` in `Page`'s `header` slot is framed: on a desktop it starts at the
  sidebar's edge, and the `brand` slot heads the sidebar. The header's own
  element marked `data-quire-brand` steps aside while the sidebar shows the name.
- `Sidebar` draws the navigation tree and marks the page whose `href` equals
  `current`. A site with a few large sections can show them in a section bar
  beside a panel for the current one instead, as this site does; see
  [SectionBar](/shell/#sectionbar).
- `NarrowContents` lists the headings at the top of the article below the width
  where the rail appears; `Contents` in the `rail` slot lists them beside it.
  Rendering the rail only when there are headings leaves a short page without an
  empty column.
- `ArticleControls`, once per page, adds the copy buttons to the article's
  headings and code.

[Page shell](/shell/) lists every prop.

## The navigation tree

The sidebar takes a tree of `NavItem`s: a link has `label` and `href`, a group
has `label` and `items`. Keep the tree in one module, so the sidebar, breadcrumbs
and previous and next links read the same one.

```ts
// src/site.ts
import type { NavItem } from '@d0ssant0s/quire';

const icon = (path: string) =>
  `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="${path}"/></svg>`;

export const sections: NavItem[] = [
  {
    label: 'Start',
    icon: icon('M3.5 2.5v11M3.5 3h8l-1.5 3 1.5 3h-8'),
    items: [
      { label: 'Overview', href: '/' },
      { label: 'Install', href: '/install/' },
    ],
  },
  { label: 'Reference', collapsed: true, items: [{ label: 'Glossary', href: '/glossary/' }] },
];
```

A group's `icon` is the markup of one `<svg>`, drawn before its label in the
text's colour. quire ships no icon set and inserts the markup as written, so it
must come from the site's own build. `collapsed: true` starts a group closed
unless it holds the current page. Groups the reader opens or closes stay that
way for the rest of the browser session.

## Pages written in Astro

An Astro page passes the same values itself. Give it the headings its rail
should list, with the ids its article uses:

```astro
---
import Docs from '../layouts/Docs.astro';

const headings = [
  { depth: 2, slug: 'callouts', text: 'Callouts' },
  { depth: 2, slug: 'tabs', text: 'Tabs' },
];
---
<Docs frontmatter={{ title: 'Reading components' }} headings={headings}>
  <h2 id="callouts">Callouts</h2>
  …
</Docs>
```

## Breadcrumbs and page links

`navTrail` and `navNeighbours` derive a page's place from the same tree.
[Reading components](/reading/) describes both components.

```astro
---
import Breadcrumbs from '@d0ssant0s/quire/components/Breadcrumbs.astro';
import PageNav from '@d0ssant0s/quire/components/PageNav.astro';
import { navNeighbours, navTrail } from '@d0ssant0s/quire/components/reading.ts';

const trail = [{ label: 'Home', href: '/' }, ...navTrail(sections, Astro.url.pathname)];
---
<Breadcrumbs items={trail} />
<h1>{frontmatter.title}</h1>
<article class="quire-prose"><slot /></article>
<PageNav {...navNeighbours(sections, Astro.url.pathname)} />
```

`Breadcrumbs` and `PageNav` are available since 0.10.2; see
[Install](/install/#availability).

## Search in the header

The header's `end` slot holds controls before the theme switch, such as the
search button. [Search](/search/) shows how this site feeds it from Pagefind.

```astro
<Header slot="header" menu>
  <a href="/" data-quire-brand>My docs</a>
  <SiteSearch slot="end" client:idle />
</Header>
```
