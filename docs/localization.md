# Localization

quire's components show English text and give English names to assistive
technology. A site that writes in another language replaces that text with one
plain object of labels, of type `QuireLabels`, and passes it to each component
as `labels`. Anything the object leaves out stays English.

The object holds only strings, so it can be written in JSON, kept beside the
site's other translations, and passed to a Vue island as a prop. quire adds no
dependency for it: plural forms and numbers come from the browser's and
Node's `Intl`.

Labels are available since 0.10.2; [CHANGELOG.md](../CHANGELOG.md) lists every release that exists.

`examples/basic/src/pages/localized.astro` puts the shell, the copy controls,
search, the glossary tools, a dialog, a popover, a lightbox and the diagrams into German this way.
The reading components are not among them; see below.

## Passing labels

```astro
---
import type { QuireLabels } from '@d0ssant0s/quire';
import Header from '@d0ssant0s/quire/components/Header.astro';
import Page from '@d0ssant0s/quire/components/Page.astro';
import Search from '@d0ssant0s/quire/vue/Search.vue';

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
    <Search slot="end" client:idle endpoint="/api/search" labels={de} />
  </Header>
  …
</Page>
```

Every component takes the whole object and reads its own section. A site can
therefore keep one object per language and pass it everywhere:

| Component | Section it reads |
|---|---|
| `Header`, `SkipLink`, `Page`, `Sidebar`, `SectionBar`, `ThemeSwitch` | `shell` |
| `Contents`, `NarrowContents` | `contents` |
| `ArticleControls` | `article` |
| `Search.vue` | `search` |
| `GlossaryFilter.vue`, `GlossaryDefinition.vue` | `glossary` |
| `Dialog.vue` | `dialog` |
| `Popover.vue` | `popover` |
| `Lightbox.astro` | `lightbox` |
| `mermaid()` integration, `renderMermaidFigure`, `pendingTags` | `diagram` |

`Header` passes its labels on to the `ThemeSwitch` and `SkipLink` it renders.

A component with built-in text of its own reads a section named after it,
with English defaults for every key, as `Dialog.vue` reads `dialog`. A new
component adds its own section rather than borrowing another's, so a
translation of one never changes the other. Text the site writes into a
component, such as `Dialog`'s `title` and the content of its slots, is the
site's, and the labels object does not touch it. `Tooltip.vue` has no text of
its own and takes no `labels`: its hint is the site's `text` prop.

The reading components, `Callout`, `Breadcrumbs`, `PageNav`, `Tabs`,
`TabItem` and `CodeTabs`, take no `labels` object. Their text comes from props
of their own, which the site translates: `Callout`'s `title`, `PageNav`'s
`previousText` and `nextText`, and the `label` that names `Breadcrumbs`,
`PageNav` and `Tabs` for screen readers. See [reading.md](reading.md).
A prop named `labels` is always a `QuireLabels` object, so a component's own
words take other names.

A text prop a component already had still wins over the labels object:
`Search`'s `label` and `placeholder`, `GlossaryFilter`'s `label` and
`placeholder`, `Header`'s `skip` (where `false` still leaves the skip link out),
`SkipLink`'s `text`, and the `label` of `Sidebar`, `SectionBar`, `Contents`
and `NarrowContents`. The order is: the prop, then the labels object, then English.

A label that is not a non-empty string, or a plural object without `other`,
is ignored and the English text is used instead. A malformed object therefore
never leaves a control without a name.

The types are exported from `@d0ssant0s/quire`: `QuireLabels`, `Plural`,
`ShellLabels`, `ContentsLabels`, `ArticleLabels`, `SearchLabels`,
`GlossaryLabels`, `DialogLabels`, `PopoverLabels`, `LightboxLabels` and `DiagramLabels`. A site's Vue code can
also import `QuireLabels`, `Plural` and `SearchLabels` from `@d0ssant0s/quire/search`.

## Placeholders, plural forms and the locale

A label may hold placeholders in braces, such as `{query}` or `{count}`, which
the component fills. A placeholder the component does not know stays as written.
The values are inserted as text, never as HTML, so a heading or a query cannot
inject markup through a label.

A label that depends on a number may be a `Plural` instead of a string: an
object of the forms `Intl.PluralRules` names for the locale (`zero`, `one`,
`two`, `few`, `many`, `other`). `other` is required and serves any form left out:

```ts
const pl = {
  locale: 'pl',
  glossary: { terms: { one: '{count} termin', few: '{count} terminy', many: '{count} terminów', other: '{count} terminu' } },
} satisfies QuireLabels;
```

`locale` is a BCP 47 language tag. It chooses the plural form and how numbers
are written (`1.234` in German). Without it, or when the tag is not valid,
quire uses `en`. It does not set the page's `lang` attribute, which stays the
site's to write.

## Labels

Each table lists a section's keys, their English text, and the placeholders the
component fills. Where a label is a `Plural`, the number named in the last
column chooses its form.

### `shell`

| Key | English | Fills |
|---|---|---|
| `skip` | Skip to content | |
| `menu` | Navigation | |
| `menuTitle` | Toggle navigation ({shortcut}) | `{shortcut}`: ⌘B or Ctrl+B |
| `resize` | Resize navigation | |
| `sections` | Sections | |
| `theme` | Theme | the switch's name until its script runs |
| `themeState` | Theme: {current}. Switch to {next} | `{current}`, `{next}`: one of the three below |
| `system` | system | |
| `light` | light | |
| `dark` | dark | |

### `contents`

| Key | English | Fills |
|---|---|---|
| `label` | On this page | |
| `branch` | Contents of {heading} | `{heading}`: the heading a toggle opens |

### `article`

| Key | English | Fills |
|---|---|---|
| `copyLink` | Copy link to section: {heading} | `{heading}` |
| `copyLinkUntitled` | Copy link to this section | |
| `copyCode` | Copy {language} code | `{language}`: the block's language |
| `copyCodeUntitled` | Copy code | |
| `copied` | Copied | |
| `copyFailed` | Copy failed | |
| `linkCopied` | Link to section {heading} copied. | `{heading}` |
| `linkBlocked` | Copy was blocked. The address bar now holds the link to section {heading}. | `{heading}` |
| `codeCopied` | Code copied. | |
| `codeBlocked` | Copy was blocked. The code is selected: use your copy shortcut to copy it. | |

### `search`

| Key | English | Fills |
|---|---|---|
| `label` | Search | |
| `placeholder` | Search the documentation | |
| `instructions` | Type to search; use the arrow keys to choose a result and Enter to open it. | |
| `shortcutHint` | Ctrl K | |
| `results` | {label} results | `{label}`: the search's label |
| `filters` | Filter results | |
| `all` | All | |
| `idle` | one: Type at least {min} character. other: Type at least {min} characters. | `{min}`, the characters a query needs; plural by `{min}` |
| `loading` | Searching… | |
| `count` | one: {count} result, other: {count} results | plural by `{count}`, the results shown |
| `partial` | {count} of {total} results | plural by `{total}`, the results the source holds |
| `found` | {results}. | `{results}`: `count` or `partial` |
| `foundIn` | {results} in {filter}. | `{results}`, `{filter}`: the chosen filter |
| `empty` | No results for “{query}”. | `{query}` |
| `emptyIn` | No results for “{query}” in {filter}. | `{query}`, `{filter}` |
| `error` | Search is unavailable. | |
| `retry` | Retry | |

The filters' own names and the results come from the site's source, which
writes them in the site's language.

### `glossary`

| Key | English | Fills |
|---|---|---|
| `label` | Filter terms | |
| `placeholder` | Search names and definitions | |
| `glossary` | Glossary | the filter region's name and the dialog's eyebrow |
| `clear` | Clear | |
| `expand` | Expand all | |
| `collapse` | Collapse all | |
| `terms` | one: {count} term, other: {count} terms | plural by `{count}`, every term |
| `matching` | {count} of {total} terms match | plural by `{count}`, the terms that match |
| `none` | No terms match “{query}” | `{query}` |
| `hint` | Try fewer words, or {clear} to see every term. | `{clear}`: the `clearFilter` button |
| `clearFilter` | clear the filter | |
| `close` | Close | |
| `closeLabel` | Close definition | |
| `avoid` | Avoid: | |
| `more` | Read the full glossary | |

### `dialog`

Since 0.10.4.

| Key | English | Fills |
|---|---|---|
| `close` | Close | the name and tooltip of the button that closes the dialog |

The title, the description and the actions are the site's own text.

### `popover`

Since 0.10.4.

| Key | English | Fills |
|---|---|---|
| `close` | Close | the name and tooltip of the button that closes the panel |

The site supplies the panel's accessible name in `label` and writes the
trigger and the contents in its own language.

### `lightbox`

Since 0.10.4.

| Key | English | Fills |
|---|---|---|
| `enlargeImage` | Enlarge image | the button beside an image |
| `enlargeDiagram` | Enlarge diagram | the button beside a diagram |
| `image` | Image | the enlarged view's title for an image without alternative text, when the site gives no `title` |
| `diagram` | Diagram | the enlarged view's title for a diagram without a title, when the site gives no `title` |
| `close` | Close | the name and tooltip of the button that closes the enlarged view |

The alternative text, the titles, the descriptions and the captions are the
site's own content and stay as written.

### `diagram`

| Key | English | Fills |
|---|---|---|
| `source` | Mermaid source | |
| `diagram` | Diagram | a diagram of a kind quire does not know |
| `start` | start | a state diagram's start, in its description |
| `end` | end | a state diagram's end, in its description |
| `names` | Flowchart, State diagram, Sequence diagram, … | by keyword; see below |

`names` maps the Mermaid keyword a diagram starts with to the name a diagram
without `accTitle` gets: `flowchart`, `graph`, `stateDiagram`,
`sequenceDiagram`, `classDiagram`, `erDiagram`, `gantt`, `pie`, `journey`,
`gitGraph`, `mindmap`, `timeline`, `quadrantChart`, `xychart`, `sankey`,
`block`, `packet`, `architecture`, `kanban`, `requirementDiagram`, `radar`,
`treemap`, and the `C4…` kinds. Keywords left out keep their English names.

## Diagrams

The Mermaid integration draws Markdown's diagrams at build time, so its labels
are an integration option:

```js
// astro.config.mjs
import mermaid from '@d0ssant0s/quire/mermaid';
// The site's own module, which exports its labels object.
import { de } from './src/labels.js';

export default defineConfig({
  integrations: [quire(), mermaid({ browser: true, labels: de })],
});
```

A diagram left to the browser carries its name and the source disclosure's
label in its tags, so mermaid.js draws it with the same labels.

The option applies to every Markdown page of the build. A site with pages in
several languages labels its diagrams per page by calling
`renderMermaidFigure(source, index, { labels })` and
`pendingTags(source, { labels })` from `@d0ssant0s/quire/mermaid` in the page,
as the localized example does.

## What labels do not cover

- The key names in `menuTitle`'s `{shortcut}` are ⌘B and Ctrl+B. A label may
  leave out `{shortcut}` and name the keys itself.
- Text the site supplies stays the site's: navigation items, headings, search
  results and filter names, glossary entries, a dialog's title, description,
  body and actions, a popover's name, trigger and content, a tooltip's hint, an image's alternative
  text, a figure's caption and a lightbox's `title`, and diagram content.
- Pagefind's own scripts and mermaid.js's drawing text are not quire's.
- Console warnings and build messages stay English.
