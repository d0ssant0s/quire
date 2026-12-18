---
layout: ../layouts/Docs.astro
title: Labels
description: quire's components show English text and give English names to assistive technology. One plain object of labels puts them into the site's language.
status: unreleased
---

The [German example](/localized/) puts the shell, the copy controls, search, the
glossary tools and the diagrams into German this way. The full list of keys and
their English text is in
[docs/localization.md](https://github.com/d0ssant0s/quire/blob/main/docs/localization.md).

## Pass one object everywhere

The labels are one object of type `QuireLabels`, holding only strings, so it
can be written in JSON, kept beside the site's other translations and passed
to a Vue island as a prop. Every component takes the whole object as `labels`
and reads its own section. Anything the object leaves out stays English.

```astro
---
import type { QuireLabels } from '@d0ssant0s/quire';
import Header from '@d0ssant0s/quire/components/Header.astro';
import Page from '@d0ssant0s/quire/components/Page.astro';
import SiteSearch from '../components/SiteSearch.vue';

const de = {
  locale: 'de',
  shell: { skip: 'Zum Inhalt springen', menu: 'Navigation' },
  search: {
    label: 'Suche',
    count: { one: '{count} Ergebnis', other: '{count} Ergebnisse' },
  },
} satisfies QuireLabels;
---
<Page labels={de}>
  <Header slot="header" menu labels={de}>
    <SiteSearch slot="end" client:idle labels={de} />
  </Header>
  …
</Page>
```

| Component | Section it reads |
| --- | --- |
| `Header`, `SkipLink`, `Page`, `Sidebar`, `ThemeSwitch` | `shell` |
| `Contents`, `NarrowContents` | `contents` |
| `ArticleControls` | `article` |
| `Search.vue` | `search` |
| `GlossaryFilter.vue`, `GlossaryDefinition.vue` | `glossary` |
| `mermaid()` integration, `renderMermaidFigure`, `pendingTags` | `diagram` |

`Header` passes its labels on to the theme switch and skip link it renders. A
text prop a component already had still wins over the object, such as
`Search`'s `label` or `Sidebar`'s `label`: the order is the prop, then the
labels, then English. A label that is not a non-empty string is ignored, so a
malformed object never leaves a control without a name.

## Reading components

`Callout`, `Breadcrumbs`, `PageNav`, `Tabs` and `CodeTabs` do not read
`QuireLabels`. Their text comes from their own props, which the site translates:

```astro
<Callout type="warning" title="Vor dem Update">Sichern Sie die Datenbank.</Callout>
<Breadcrumbs items={trail} label="Brotkrumen" />
<PageNav {...neighbours} label="Seiten" labels={{ previous: 'Zurück', next: 'Weiter' }} />
<Tabs label="Paketmanager">…</Tabs>
```

To translate every callout's default title, wrap `Callout` in a component of the
site's own that passes `title` from a table keyed by type, shaped like
`calloutTitles` from `@d0ssant0s/quire/components/reading.ts`.

## Plural forms and placeholders

A label may hold placeholders in braces, such as `{query}` or `{count}`, which
the component fills with text, never HTML. A label that depends on a number may
be an object of the forms `Intl.PluralRules` names for the locale; `other` is
required:

```ts
const pl = {
  locale: 'pl',
  glossary: { terms: { one: '{count} termin', few: '{count} terminy', many: '{count} terminów', other: '{count} terminu' } },
} satisfies QuireLabels;
```

`locale` is a BCP 47 language tag. It chooses the plural form and how numbers
are written. It does not set the page's `lang` attribute, which stays the
site's to write.

## Diagrams

The Mermaid integration draws at build time, so its labels are an option:
`mermaid({ labels: de })`. A site with pages in several languages labels its
diagrams per page with `renderMermaidFigure(source, index, { labels })` and
`pendingTags(source, { labels })` from `@d0ssant0s/quire/mermaid`, as the German
example does.

## What labels do not cover

Text the site supplies stays the site's: navigation items, headings, search
results and filter names, glossary entries and diagram content. Pagefind's own
scripts, mermaid.js's drawing text, console warnings and build messages are not
quire's to translate.
