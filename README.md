# quire

The look and feel and the components for technical-documentation sites built
with [Astro](https://astro.build) and [Tailwind CSS](https://tailwindcss.com).
quire knows nothing about the project it presents. A site supplies its own
content, pages and data, and quire supplies the theme, the reading styles, the
page shell and its components.

quire is an independent project, not affiliated with or endorsed by Astro.

## Status

Early, before 1.0. Each release is a tag, and [CHANGELOG.md](CHANGELOG.md)
lists every release that exists. Releases up to 0.10.1 hold the design tokens,
the reading styles for rendered Markdown, the Tailwind theme over them, the
page shell as Astro components, the copy controls, an integration that wires
Tailwind and dual-theme code highlighting into the build, an opt-in
integration that draws Mermaid diagrams, and three Vue components: search, a
glossary filter and a glossary definition dialog.

Two features are available since 0.10.2:

- the reading components, `Callout`, `Breadcrumbs`, `PageNav`, `Tabs`,
  `TabItem` and `CodeTabs`, and print styles, described in
  [docs/reading.md](docs/reading.md);
- translated built-in text through a `labels` object, described in
  [docs/localization.md](docs/localization.md).

Section navigation, a section bar beside a section panel, is
available since 0.10.3.

`Dialog`, a modal for a short task such as a form or a confirmation, is
available since 0.10.4; see [Dialog](#dialog). So is `Tooltip`, a short hint
for a control on hover and keyboard focus; see [Tooltip](#tooltip).

[Popover](#popover) opens a panel beside a button and keeps the page usable.
It is available since 0.10.4.

[Lightbox](#lightbox) lets a reader enlarge one image or Mermaid diagram in a
modal view and come back to the same place. It is available since 0.10.4.

quire's documentation is a site built with quire: the example in
`examples/basic`. It covers installing, composing a page, theming, every
component with a working example and copyable code, search, the glossary,
diagrams and localization. Run it with
`mise exec -- npm --workspace examples/basic run dev` and open
<http://localhost:4321/>.

## Use

A site installs a released version straight from this repository, beside
Astro and Tailwind in the ranges quire supports. Each release is a tag, listed in
[CHANGELOG.md](CHANGELOG.md). Before 1.0, only a breaking change raises the
minor version; features and fixes take the next patch. So the caret range
below takes every later release with the same minor version, and no breaking
one:

```sh
npm install astro@^7.4.0 tailwindcss@^4.3.3 "git+https://github.com/d0ssant0s/quire.git#semver:^0.10.1"
```

or, written into `package.json` by hand:

```json
{
  "dependencies": {
    "@d0ssant0s/quire": "git+https://github.com/d0ssant0s/quire.git#semver:^0.10.1"
  }
}
```

The lower end of the Astro range is tested: `check` builds and type-checks a
site that installs the packed package beside the lowest Astro that the
`astro` peer range in `package.json` admits, besides the Astro the example
uses.

The site's lockfile records the exact commit, and `npm update
@d0ssant0s/quire` moves it to the newest release in the range. To work on
quire and a site together, `npm link` the site to a local clone; link nothing a
site releases.

Registry publication is prohibited unless the maintainer explicitly lifts this
restriction. The package sets `private: true` to make npm refuse publication.
Do not add registry publishing workflows or credentials; a tag in this
repository is not a registry release.

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import quire from '@d0ssant0s/quire';

export default defineConfig({ integrations: [quire()] });
```

```css
/* the site's stylesheet */
@import 'tailwindcss';
@import '@d0ssant0s/quire/theme.css';
```

Utilities such as `bg-surface`, `text-muted`, `border-line` and the status
tones `ok`, `warn`, `danger`, `info` and `neutral`, each with a `-soft`
background, then follow the tokens. quire requires Tailwind: its components are
styled with utilities, and `theme.css` names their sources for class detection.

## Components

```astro
---
import Contents from '@d0ssant0s/quire/components/Contents.astro';
import Header from '@d0ssant0s/quire/components/Header.astro';
import NarrowContents from '@d0ssant0s/quire/components/NarrowContents.astro';
import Page from '@d0ssant0s/quire/components/Page.astro';
import Sidebar from '@d0ssant0s/quire/components/Sidebar.astro';
import ThemeScript from '@d0ssant0s/quire/components/ThemeScript.astro';
---
<html lang="en">
  <head>
    <ThemeScript />
  </head>
  <body>
    <Page>
      <Header slot="header" menu><a href="/" data-quire-brand>My docs</a></Header>
      <a slot="brand" href="/">My docs</a>
      <Sidebar slot="sidebar" items={sections} current={Astro.url.pathname} />
      <NarrowContents headings={headings} />
      <article class="quire-prose"><slot /></article>
      <Contents slot="rail" headings={headings} />
    </Page>
  </body>
</html>
```

| Component | What it does |
| --- | --- |
| `ThemeScript` | Restores the reader's theme, collapsed sidebar and sidebar width before first paint; put it in `<head>` |
| `Header` | The sticky header: a menu button when `menu` is set, the default slot for the site's name and links, an `end` slot for controls such as search, and the theme switch. It starts with a skip link to `<main>`, the first stop for a keyboard (`skip` sets its text, `false` drops it; `skipTo` names the target id, default `quire-main`) |
| `SkipLink` | The skip link on its own (`text`, `target`), for a site without `Header`; put it first in `<body>` |
| `ThemeSwitch` | Steps through the system scheme, light and dark, and remembers a pinned choice; the header includes it |
| `Page` | The grid: a `sidebar` slot, the article, and a `rail` slot that appears once there is room; `wide` gives the article the whole width. `main` passes attributes to `<main>`, whose id defaults to `quire-main`; `storage` is the prefix of the sidebar width's key. A `Header` in the `header` slot is framed, and a `brand` slot heads the sidebar; see below. A `SectionBar` in the `section-bar` slot turns on section navigation (since 0.10.3) |
| `Sidebar` | Section navigation from a tree of `NavItem` links and groups, marking the current page and scrolling it into view; groups the reader opens or closes stay so for the browser session. `label` names it above the tree and for screen readers; `heading={false}` keeps the name for screen readers only. With `section` it is the section panel: the current page's section alone, under the section's name (since 0.10.3) |
| `SectionBar` | The section bar: an entry for each top-level `NavItem`, its icon above a label of up to two lines, linking to the section's first page and marking the current section; a navigation landmark named `label`, by default "Sections". Since 0.10.3 |
| `Contents` | The page's headings, from Astro's Markdown headings, marking the one being read; `tree` nests them in branches that open as the reader reaches them, for long pages |
| `NarrowContents` | The same headings in a compact disclosure for the top of the article, shown only below the width where the rail appears; a choice or Escape closes it. Give it the rail's `minDepth` and `maxDepth` |
| `ArticleControls` | Copy buttons on the articles a site selects: a heading's address and a code block's exact text, announced through a polite status region |
| `Callout` | A passage set apart by its kind: note, tip, important, warning or caution. Since 0.10.2; see [docs/reading.md](docs/reading.md) |
| `Breadcrumbs` | A trail of links to the current page, built from the sidebar's tree with `navTrail`. Since 0.10.2 |
| `PageNav` | Links to the previous and next pages, from the same tree with `navNeighbours`. Since 0.10.2 |
| `Tabs`, `TabItem` | Tabs over any content, with full keyboard support; sets with one `syncKey` switch together. Since 0.10.2 |
| `CodeTabs` | Grouped code examples from data, highlighted in both themes. Since 0.10.2 |

The shell components, `ArticleControls` and the Vue components take a `labels`
object that puts their built-in text into the site's language; see
[docs/localization.md](docs/localization.md). The reading components take
their text as props of their own instead. Both are available since 0.10.2.

A group `NavItem`, and the `Sidebar` label through its `icon` prop, can carry
an icon: the markup of one `<svg>` element, drawn before the label in the
text's colour. In the sidebar and the section panel page links draw no icon;
they start where the group labels' text starts. The section bar draws the icon
of every top-level item, a link's as well as a group's, above its label. quire ships no icon set, and the markup is inserted as written, so
it must come from the site's build.

The sidebar and the contents rail share one row style: one line of 14px text
in a 32 px row. A title too long for its row ends in an ellipsis and stays
whole in the link's `title` and accessible name. The rail's contents sit in a
card.

A `Header` in `Page`'s `header` slot is framed. On a desktop the sidebar
fills the window's height on its own surface (`--quire-sidebar`) with an edge
on its right, and the header starts at that edge, so the page reads as two
panes. The `brand` slot, usually the site's name, heads the sidebar there; the
header's element marked `data-quire-brand` steps aside while the sidebar shows
the name. Collapsing the sidebar gives the header its full width and its name
back. On a phone the header spans the window and the sidebar slides in beneath
it. A `Header` placed before `Page` instead spans the window above the shell.
The header draws no bottom edge in either case: the page beneath it has the
same background.

Section navigation is opt-in, and the documentation site uses it. It suits a
tree whose top level is a handful of sections, each a group of pages; keep the
single tree for a small site or a top level of mostly links. The site's Page
shell page says more. Put a `SectionBar` in `Page`'s `section-bar` slot and
give the `sidebar` slot a `Sidebar` with `section`, both from the same tree:

```astro
<Page>
  <Header slot="header" menu><a href="/" data-quire-brand>My docs</a></Header>
  <a slot="brand" href="/">My docs</a>
  <SectionBar slot="section-bar" items={sections} current={Astro.url.pathname} />
  <Sidebar slot="sidebar" items={sections} current={Astro.url.pathname} section />
  <article class="quire-prose"><slot /></article>
</Page>
```

Each top-level item becomes a section bar entry that links to the first page
of its section, in document order, and the entry holding the current page
carries `aria-current`. The section panel beside it holds only the tree of
that section, headed by its name, which wraps onto more lines when it is too
long for one, with the sidebar's rows; breadcrumbs and
`PageNav` still derive from the whole tree. On a page whose link stands at the
top level, such as a changelog, the panel renders nothing and the article takes
its column. On a desktop the section bar is a column of fixed width
(`--quire-section-bar-width`, 80px) before the panel; the resize handle sizes
the panel alone, with the sidebar's stored width, and its most width leaves
the article 640px after the section bar and, while it shows, the contents
rail. In a framed shell the `brand` slot heads the section bar and the panel
together. Keyboard focus runs through the section bar, then the panel, then
the article. Under the brand the section bar scrolls in a box that starts
below it, so no entry hides behind the brand.

On a phone the menu button opens a drawer with the section bar on the left
and the section panel beside it. Focus moves to the current page in the panel.
On a top-level page the drawer holds just the section bar and focuses that
page's entry. Without a `SectionBar` the drawer holds the single sidebar.

On a desktop the menu button shows a panel icon that closes the sidebar, or
opens it once collapsed; Ctrl+B, or Cmd+B on a Mac, presses it except while
typing in a field. Beside a section bar, collapsing hides the section panel
alone: the section bar keeps its column and its links, the article widens, and
a framed header shows its `data-quire-brand` element until the panel returns.
A page without a panel, such as a top-level changelog, has nothing to
collapse, so on a desktop its menu button is hidden and Ctrl+B is left to the
browser. A handle on the sidebar's edge resizes it: drag it, or focus
it and use the arrow keys (Shift for bigger steps), Home and End. The width
stays between 208px and what leaves the article 640px, also as the window
narrows; beside a section bar, 640px after the section bar and the contents
rail. A double-click or Enter restores the standard width. The handle is a
focusable separator that reports the width to assistive technology.

`ThemeScript`, `Header`, `ThemeSwitch` and `Sidebar` take a `storage` prefix
for their browser storage keys, `<storage>-theme`, `<storage>-sidebar` and
`<storage>-nav-groups`, and `Page` for `<storage>-sidebar-width`; the default
is `quire`. The menu button, the theme
switch and the navigation's scripts are small scripts in their components and
need no framework.

On a narrow screen the closed sidebar is hidden, so its links are out of the
tab order. Opening it moves focus to the current page's link. Closing it with
Escape, the scrim or the menu button returns focus to the menu button.

On the root element, `data-theme` pins the scheme, `data-sidebar-open` shows
the sidebar on a phone and `data-sidebar-collapsed` hides it on a desktop. The
variants `sidebar-open:`, `sidebar-collapsed:`, `theme-system:`, `theme-light:`
and `theme-dark:` style a site's own elements by those states.

## Interactive components

Interactive components are Vue single-file components under `src/vue/`, built
on [Reka UI](https://reka-ui.com) and styled from the tokens. quire ships them
as source, which the site's build compiles, so every island on a page shares
one Vue runtime and the site's Tailwind sees their classes. quire installs
`vue`, `reka-ui` and `@astrojs/vue` at the versions its release is tested with;
a site doesn't pin them itself. A site that uses a component turns on Vue with
the integration's option:

```js
// astro.config.mjs
export default defineConfig({ integrations: [quire({ vue: true })] });
```

and hydrates the component with a `client:` directive:

```astro
---
import Search from '@d0ssant0s/quire/vue/Search.vue';
---
<Header menu>
  <a href="/">Site</a>
  <Search slot="end" client:idle endpoint="/api/search" />
</Header>
```

quire imports `@astrojs/vue` either way, but adds the integration only when
the option is set. Without it, a site has no Vue in its build and its pages
ship none.

A component that reads live data takes an endpoint URL, or, from the site's own
Vue code, a source function, and shows waiting, empty and failed states. An
Astro page can pass a hydrated component only serialisable props, so a function
never crosses that boundary: the page hydrates a small Vue component of the
site's, which passes the function to quire's.

| Component | What it does |
| --- | --- |
| `Search` | A search dialog opened from the header, with Ctrl+K or ⌘K, or by the site's own code. Its answers come from an `endpoint` or a `source` function |
| `Dialog` | A modal dialog with the site's trigger, title, body and actions, for a form, a confirmation or a passage |
| `Popover` | A non-modal panel of links or controls anchored to the site's button |
| `Tooltip` | A short hint for one of the site's controls, shown on hover and keyboard focus, which adds to the control's name |
| `Lightbox` | An Astro component around one image or diagram, with a button that enlarges it in a Dialog; its island is `LightboxView.vue` |

### Search

| Prop | |
| --- | --- |
| `endpoint` | A URL. quire asks `<endpoint>?q=<query>`, adding `&filter=<name>` when a filter is chosen, and the endpoint answers `{ "results": SearchResult[], "filters"?: SearchFilter[] }` |
| `source` | A function `(query, { signal, filter }) => Promise<SearchAnswer>`, used instead of `endpoint`. See below |
| `label`, `placeholder` | The button's and the field's text; the label also names the field for screen readers |
| `minLength` | Characters a query needs before it is asked. Default 2 |
| `delay` | Milliseconds of quiet typing before a query is asked. Default 150 |
| `shortcuts` | The keys that open the dialog, a list of `'mod+k'` (Ctrl or ⌘ with K) and `'/'`. Default `['mod+k']`. `[]` has none, and the first one is shown on the button |
| `trigger` | Whether to show the built-in button. Default `true` |
| `v-model:open` | Whether the dialog is open. Default `false` |
| `v-model:query` | The text in the field. Default `''` |
| `labels` | The dialog's text in the site's language; see [docs/localization.md](docs/localization.md). Since 0.10.2 |

A newer query, a cleared one or a closed dialog cancels the request in flight:
the `signal` is aborted, and quire drops the answer itself if it arrives
anyway, so a slow answer never replaces a later query's results or brings
results back after the query is cleared. quire also leaves out results that
lack a title or an `http` or `https` address, and treats an error, or a
malformed answer, as the failed state. A retry asks again with the same query
and the same filter.

`SearchResult`, `SearchFilter`, `SearchAnswer` and `SearchSource` are exported
as types. A result has a `title` and `url`, an optional `section`, a plain-text
`excerpt` and an optional `category`.

**Filters.** Results of a categorised index can be narrowed. An answer is either a
list of results, in which case quire offers one filter for each `category` the
results carry, counted from them and applied by hiding the other categories;
or `{ results, filters }`, where `filters` are `{ name, count }` for the whole
query whichever filter is chosen, and the source narrows the results itself
using the `filter` it is given. The chosen filter stays listed even when the
next query has none of it, and survives a retry.

**Screen readers.** The field is named by `label` and names the highlighted result
with `aria-activedescendant`. The results are a labelled listbox; the filters are
a labelled group of toggle buttons, each pressed or not, with its count. A status
region announces waiting (`Searching…`), the number of results, with the filter
when one is chosen, and an empty answer. A source that returns fewer results
than its counts say it holds, because it caps them, is announced with both:
"30 of 69 results", matching the count on the filter. A failure is an alert with a Retry
button, and the field is `aria-busy` while a query is out.

**Driving it from the site.** A site's own buttons, links and keys can open
the dialog and fill it, because `open` and `query` are models (`defineModel`).
Both work without `v-model` too. Setting `query` runs the search at once, with
no typing pause, through the same cancellation: a slow answer to an earlier
query is dropped, and setting `''` clears the results and cancels the request.
Typing still waits `delay`, and the model follows what the reader types. Set
`open` and `query` together to open the dialog with a query already searched. A
query set while the dialog is closed is asked when it opens.

`shortcuts` adds the `/` key. It is ignored while the reader is typing in an
`input`, `textarea`, `select` or contenteditable element, with Ctrl, ⌘ or Alt
held, and while the dialog is open. To use your own button instead of the
built-in one, set `:trigger="false"`, or put it in the `trigger` slot, where
it becomes the dialog's trigger (give it one element, such as a `button`).
Focus returns to the element that had it when the dialog opened, or to the
trigger.

A page in Astro hydrates one wrapper, which listens for the buttons outside the
island (here marked `data-search-open`) and for a deep link, since a URL
parameter is the site's business:

```vue
<!-- src/components/DrivenSearch.vue -->
<script setup lang="ts">
import Search from '@d0ssant0s/quire/vue/Search.vue';
import { pagefindSource } from '@d0ssant0s/quire/search';
import { onBeforeUnmount, onMounted, ref } from 'vue';

const source = pagefindSource('/pagefind/');
const open = ref(false);
const query = ref('');

const opener = (event: MouseEvent) => {
  if (event.target instanceof Element && event.target.closest('[data-search-open]')) open.value = true;
};
onMounted(() => {
  document.addEventListener('click', opener);
  const term = new URLSearchParams(location.search).get('search');
  if (term) {
    query.value = term;
    open.value = true;
  }
});
onBeforeUnmount(() => document.removeEventListener('click', opener));
</script>

<template>
  <Search v-model:open="open" v-model:query="query" :source="source" :shortcuts="['mod+k', '/']" :trigger="false" />
</template>
```

```vue
<!-- src/components/SiteSearch.vue -->
<script setup lang="ts">
import Search from '@d0ssant0s/quire/vue/Search.vue';
import { pagefindSource } from '@d0ssant0s/quire/search';

const source = pagefindSource('/pagefind/', { filter: 'type' });
</script>

<template>
  <Search :source="source" />
</template>
```

```astro
<SiteSearch slot="end" client:idle />
```

**`pagefindSource(base?, options?)`**, imported from `@d0ssant0s/quire/search`
(not from the package root, which is the Astro integration), adapts the
[Pagefind](https://pagefind.app) index in the directory `base`, `/pagefind/` by
default. quire does not depend on Pagefind: the helper loads `pagefind.js` from
your site when the first query runs, and tries again on a retry if that load
failed. A result's title and `section` come from the page's Pagefind
metadata, its excerpt as text with Pagefind's highlighting removed. Options:

| Option | |
| --- | --- |
| `filter` | The name of a Pagefind filter (`data-pagefind-filter="type"`). Its values become the results' categories and the filters, counted across the whole query as Pagefind counts them, and the chosen one narrows the search itself. Without it there are no filters |
| `limit` | Results loaded per query. Default 20 |
| `options` | Passed once to `pagefind.options()`, for `excerptLength`, `ranking` and the like |

A site that ranks results its own way, or promotes an exact match, writes its
own `SearchSource` and can call `pagefindSource` inside it.

### Glossary

Two components for a site with a glossary page. Both are Vue islands; the term
marking, the glossary data and loading the dialog on demand stay with the site.

**`GlossaryFilter`** (`@d0ssant0s/quire/vue/GlossaryFilter.vue`) adds controls
to a glossary article the site renders statically: `h2` sections, each holding
`h3` terms, each followed by its definition. Without script the article is
plain and fully indexed. With it, sections and terms fold into native
`<details>` (styled by `quire-accordion`), and the controls appear: a field
that keeps the terms containing every typed word in their name, definition or
avoid list, a count, a no-match message with a way back, Clear (or Escape), and
expand all and collapse all for the terms showing. A link to a hidden term, on
load or later, lifts the filter, opens what holds the term and scrolls to it.
Printing opens and shows every term, and restores the reader's view after.

```astro
<GlossaryFilter client:load />
<article class="quire-prose" data-quire-glossary><Content /></article>
```

| Prop | |
| --- | --- |
| `article` | CSS selector of the article. Default `[data-quire-glossary]` |
| `label`, `placeholder` | The field's label and placeholder |

**`GlossaryDefinition`** (`@d0ssant0s/quire/vue/GlossaryDefinition.vue`) shows
a `GlossaryEntry` (`term`, `anchor`, `definition` and optional `avoid`, both
rendered HTML that the site has made safe) in a modal dialog, with a link to
`<url>#<anchor>` in the full glossary, in a new tab if that is another origin.
The title and Close stay above the definition, which scrolls. Focus goes to
Close on opening and returns afterwards to what had it, or to `trigger`.

| Prop | |
| --- | --- |
| `entry` | The `GlossaryEntry` to show; `null` keeps the dialog closed |
| `url` | Where the full glossary is, without a fragment |
| `trigger` | Optional element to focus on closing, when it is not the one that had focus on opening |

It emits `close` on Close, Escape or a click outside; the site then sets
`entry` to `null`.

```vue
<GlossaryDefinition :entry="entry" url="/glossary/" @close="entry = null" />
```

### Dialog

**`Dialog`** (`@d0ssant0s/quire/vue/Dialog.vue`), since 0.10.4, is a modal
dialog for a short task, so a reader can finish it without leaving the
article. The site supplies the trigger, the title, the body and the actions,
and decides what saving and cancelling do; quire opens and closes the dialog
and handles focus. Because the actions run the site's code, the dialog sits in
a Vue component of the site's own, which a page hydrates. The documentation
site's Dialog page, `/dialog/` (source in
[examples/basic/src/pages/dialog.astro](examples/basic/src/pages/dialog.astro)),
has the working note editor, a confirmation and copyable code.

| Prop | |
| --- | --- |
| `title` | The heading, which also names the dialog for screen readers. Required |
| `description` | A sentence under the title that also describes the dialog |
| `v-model:open` | Whether the dialog is open. Default `false`; without `v-model` the dialog keeps the state itself |
| `form` | Make the dialog a `<form>` around the body and the actions; submitting emits `submit` instead of loading a page |
| `labels` | Close's name in the site's language, from the `dialog` section; see [docs/localization.md](docs/localization.md) |

Other attributes go on the dialog element; the trigger's `aria-controls`
follows its `id`, and the site's own `aria-describedby` describes it when there
is no `description`. Slots: `trigger`, one element such as a `button` that
opens the dialog; the default slot, the body, which scrolls; and `actions`, the
buttons along the foot. The body and the actions receive `close`. It emits
`update:open` once per change and, with `form`, `submit` with the
`SubmitEvent`; the site saves, then sets `open` to `false`.

Opening moves focus to the first field marked `autofocus` that can take focus,
otherwise to Close, and a screen reader announces a dialog named by the title.
Tab and Shift+Tab stay inside while the rest of the page is hidden from
assistive technology, takes no clicks and does not scroll. Close, Escape and a
click outside close it without submitting, and focus returns to the element
that had it when the dialog opened, or to the trigger. The title and Close stay
at the top and the actions at the foot while a long body scrolls, so Close is
in reach on a phone. Give the site's own non-submit buttons `type="button"`.

```vue
<Dialog :open="editing" title="Edit note" form @update:open="edit" @submit="save">
  <template #trigger><button type="button">Edit note</button></template>
  <label for="note-text">Note</label>
  <textarea id="note-text" v-model="draft" autofocus required />
  <template #actions="{ close }">
    <button type="button" @click="close">Cancel</button>
    <button type="submit">Save</button>
  </template>
</Dialog>
```

### Popover

**`Popover`** (`@d0ssant0s/quire/vue/Popover.vue`), since 0.10.4, opens a
small panel beside a button. See the [Popover page](examples/basic/src/pages/popover.astro)
at `/popover/` for the API, a working reading list and the copyable
[Related pages example](examples/basic/src/components/RelatedPages.vue).

Give the `trigger` slot one button, put links or controls in the default
slot and name the panel for screen readers with `label`. Other attributes
go on the panel. The default slot receives a `close` function. Use
`v-model:open` to control the panel or listen for `update:open` to follow
its state. It starts closed. The [labels object](docs/localization.md)
supplies `popover.close`, the name and tooltip of Close.

Opening focuses the panel. Escape and Close return focus to the trigger.
Tab goes through the controls and continues after the trigger. Clicking or
tapping elsewhere dismisses the panel without taking focus back. The panel
follows the button on scroll and resize and fits the available space.

### Tooltip

**`Tooltip`** (`@d0ssant0s/quire/vue/Tooltip.vue`), since 0.10.4, shows a short
hint for one control while the pointer rests on it or the keyboard focuses it,
and the control keeps working as before. It wraps the site's own control, so
both sit in a Vue component of the site's, which a page hydrates. The
documentation site's Tooltip page, `/tooltip/` (source in
[examples/basic/src/pages/tooltip.astro](examples/basic/src/pages/tooltip.astro)),
has working copy buttons and copyable code.

| Prop | |
| --- | --- |
| `text` | The hint in the site's language: a short sentence of plain text that adds to the control's name. Required |

The default slot holds one focusable element, such as a `button` or a link,
with a name of its own. quire adds the hint to the element's
`aria-describedby`, after the descriptions it already has, through a hidden copy
of the text, so a screen reader reads it once; the bubble itself is hidden from
assistive technology, holds nothing focusable and never covers the control.
Other attributes go on the bubble. Tooltip has no text of its own, so it takes
no `labels`.

The hint shows after 300 ms of hover and at once on keyboard focus, not on a
click. The pointer can move onto it, and it stays while the pointer is on the
control or the hint or the control has keyboard focus. Escape closes it without
moving focus, and it stays away until focus or the pointer leaves the control.
Pressing the control closes it and does what the control does; on a touch
screen a tap activates the control and shows no hint, so the control's name
must say what it does. The hint wraps within 20rem and the screen, and moves
below the control near the top. Don't give the control a `title` too, or the
browser shows its own hint as well.

```vue
<Tooltip text="Copies the install command to the clipboard.">
  <button type="button" @click="copy">Copy install command</button>
</Tooltip>
```

A tooltip is for a sentence that helps but is not needed. Content with a link,
a button or a field, long or structured content, or content a touch screen
reader must see calls for a popover, which opens on a press and takes focus.

### Lightbox

**`Lightbox`** (`@d0ssant0s/quire/components/Lightbox.astro`), since 0.10.4,
lets a reader enlarge one image or diagram without leaving the article. It is
an Astro component that wraps the site's figure, which stays static markup on
the page, and adds a button under it, a Vue island
(`@d0ssant0s/quire/vue/LightboxView.vue`), that opens the enlarged view in a
quire [Dialog](#dialog). It needs `quire({ vue: true })`. The documentation
site's Lightbox page, `/lightbox/` (source in
[examples/basic/src/pages/lightbox.astro](examples/basic/src/pages/lightbox.astro)),
has a wide diagram drawn at build time, one drawn by mermaid.js, an image with
a caption, and copyable code for each.

| Prop | |
| --- | --- |
| `title` | The enlarged view's title, which names it for screen readers. By default the image's `alt` or the diagram's title, else the `image` or `diagram` label |
| `kind` | `'image'` or `'diagram'`: whether the button says Enlarge image or Enlarge diagram. By default a drawing (`svg`) is a diagram and anything else an image |
| `labels` | The button's words, the fallback titles and Close's name, from the `lightbox` section; see [docs/localization.md](docs/localization.md) |

The default slot holds one figure: an `img` or `picture`, a figure from
`renderMermaidFigure` or `pendingTags`, or an inline `svg`, with an optional
`figcaption`. Lightbox reads the first image or drawing outside a code block or
disclosure, and the first caption.

```astro
---
import Lightbox from '@d0ssant0s/quire/components/Lightbox.astro';
import { renderMermaidFigure } from '@d0ssant0s/quire/mermaid';

const figure = renderMermaidFigure('flowchart LR\n  accTitle: How a page is built\n  source --> html');
---
<Lightbox>
  <figure>
    <img src="/images/page-shell.svg" width="1600" height="640" alt="The page shell: …" />
    <figcaption>The page shell at 1600 pixels wide.</figcaption>
  </figure>
</Lightbox>
<Lightbox><Fragment set:html={figure} /></Lightbox>
```

The view holds a copy of the image or drawing and the caption, so the figure on
the page never changes. The copy keeps the alternative text and the diagram's
title and description; its ids get a suffix, with the references to them, so
the page never holds an id twice. The caption also describes the view. The
view is up to 72rem wide; a drawing is at least its own size and grows to
twice that, an image is its own size, and neither loses its shape. A wider
figure scrolls sideways inside the view, so a phone can inspect it and the page
never scrolls sideways. A click, Enter or Space opens it; Close, Escape and a
click outside close it, with focus back on the button and the page where it
was. Without script no button appears and the figure reads as written; for a
diagram mermaid.js draws, the button appears with the drawing. In print the
figure prints once, without the button or the view.

## Article controls

`ArticleControls` adds a button to each heading that has an `id`, copying that
heading's address, and one to each highlighted code block, copying its text as
written. The site chooses where: put the component on the pages that should
have the controls, once per page, and name the articles with `selector`
(default `article.quire-prose`). A page that leaves it out, such as an
accordion or a portable export, is untouched.

```astro
<ArticleControls selector="article.quire-prose:not([data-accordion])" />
```

The buttons are added by a small script, so the served HTML, the search index
and a reader without scripting see the article as built. Hovering or focusing
a heading or block shows its button, and touch screens always show it. Every
outcome is announced through a polite status region (`Link to section Setup
copied.`, `Code copied.`) and shown on the button for a moment. Where the async
clipboard is absent, as on plain HTTP, the text is copied by selection. When
the browser refuses, the announcement says what is left to do and leaves it in
place: the heading's address in the address bar, or the code selected. Labels
come from the heading's and the language's text and are set as text. Headings
inside a `<details>`, and anything inside an island or an element with
`data-quire-no-controls`, get no control.

## Mermaid diagrams

Fenced `mermaid` blocks in Markdown and MDX can be drawn as diagrams at build
time. It is opt in, through a second integration from its own entry point, so
a site without it loads nothing for it:

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import quire from '@d0ssant0s/quire';
import mermaid from '@d0ssant0s/quire/mermaid';

export default defineConfig({ integrations: [quire(), mermaid()] });
```

````md
```mermaid
flowchart LR
  accTitle: How a change reaches readers
  accDescr: A change is written, reviewed and published.
  write[Write] --> review{Review passes?}
  review -- no --> write
  review -- yes --> publish[Publish]
```
````

quire draws flowcharts (`flowchart`, `graph`) and state diagrams
(`stateDiagram`, `stateDiagram-v2`) with
[beautiful-mermaid](https://github.com/lukilabs/beautiful-mermaid), in Node,
while Markdown is rendered: no browser in the build, no service, and no script
or web font for the reader. Each becomes a `<figure class="quire-diagram">`
holding inline SVG, framed like a table, inside `quire-prose`:

- **Theme.** The SVG paints with the tokens, so it follows the theme switch and
  the system scheme, and the system's colours under forced colours. A colour
  the source sets itself (`style`, `classDef`) is kept as written in both
  themes.
- **Narrow screens.** A diagram is drawn at its own size and shrinks with the
  column to three quarters of it; on a narrower column it scrolls in its frame.
- **Screen readers.** The SVG is an image named by `accTitle`, a front-matter
  `title`, or else its kind, and described by `accDescr`, or else by its
  connections in the source's order: `Draft → Review (submit); …`.
- **Text.** The Mermaid source follows in a closed "Mermaid source" disclosure,
  which Pagefind does not index. `mermaid({ source: false })` leaves it out.
- **Safety.** Labels are text, never markup. The SVG is checked against a list
  of the elements and attributes the renderer writes; ids are made unique to
  the diagram. A block whose SVG would name an outside resource, such as a
  `style` with a remote `url()`, is not drawn.

Any other Mermaid kind (sequence, class, pie, …), a block the renderer refuses,
or one that fails the check stays a highlighted code block, and the build warns
with the file and line, unless the browser draws it (below). Other code fences
are untouched. `click` lines are ignored: a diagram has no links. The layout is
beautiful-mermaid's and can differ from mermaid.js's for the same source. The
integration works with Astro's default Markdown processor, Sätteri, and with
the unified (remark) processor from `@astrojs/markdown-remark`, which Astro
picks when a site sets `markdown.remarkPlugins`. Under unified it draws
Markdown pages only; mermaid blocks in MDX stay code blocks. With any other
processor it warns and draws nothing.

The renderer lays out with [elkjs](https://github.com/kieler/elkjs), licensed
EPL-2.0 or GPL-3.0-or-later; it runs only in the site's build, and the pages
ship none of its code.

### Drawing the other kinds in the browser

`mermaid({ browser: true })` has [mermaid.js](https://mermaid.js.org) draw, in
the reader's browser, every mermaid block quire leaves as code: all of
Mermaid's kinds. Flowcharts and state diagrams are still drawn at build time.
The site installs mermaid.js itself, because it is large (about 200 MB
installed) and only these sites need it; without it the build stops and says
what to install:

```sh
npm install mermaid@^12.4.1
```

```js
export default defineConfig({ integrations: [quire(), mermaid({ browser: true })] });
```

- **What readers download.** Every page gets a loader of about 2 kB
  compressed. On a page with such a block it loads quire's drawing code and
  mermaid.js, about 400 kB compressed for a sequence diagram and a pie chart.
  Vite warns that some of mermaid.js's chunks are large; that is expected.
- **Without script.** The block stays the highlighted code, which is also what
  Pagefind indexes. With script, the drawing replaces it once mermaid.js has
  loaded, so the page moves.
- **Theme.** mermaid.js draws with its `base` theme, coloured from the tokens,
  and draws again when the theme switch or the system scheme changes.
- **Screen readers and text.** The SVG is an image named by `accTitle` and
  described by `accDescr`, which mermaid.js reads, or named by its kind
  ("Sequence diagram"). The code follows in the same "Mermaid source"
  disclosure, or is hidden with `source: false`.
- **Safety.** mermaid.js runs with `securityLevel: 'strict'`. quire then removes
  scripts, event handlers, links, embedded documents and anything naming an
  outside resource from the SVG. A block mermaid.js refuses stays code.
- **Narrow screens.** The drawing follows the same rule as the build's: its own
  size, down to three quarters, then it scrolls in its frame.

## Reading classes

Rendered Markdown has no element to put a utility on, so its styles are classes
in `prose.css`. Each starts with `quire-`, so it can't collide with a site's
own classes or another library's, such as Tailwind's `prose`.

| Class | Put it on |
| --- | --- |
| `quire-prose` | The element holding rendered Markdown |
| `quire-doc-meta`, `quire-doc-status` | A document's facts line and its status |
| `quire-page-origin` | A note naming the page's source |
| `quire-source-view`, `quire-source-line` | A file shown verbatim, one element per line, linkable as `#L<n>` |
| `quire-source-text` | Free text kept as written, in a `<pre>` |
| `quire-accordion` | A `<details>` whose summary is a heading |
| `quire-figure` | A diagram the browser draws |
| `quire-diagram`, `quire-diagram-source`, `quire-diagram-pending` | A Mermaid diagram quire drew, its source, and a block left to the browser; the `mermaid()` integration writes them |

## Theming

`styles/tokens.css` is the only place colours, fonts and layout sizes are
defined. Every colour is written once as `light-dark(light, dark)`:

- a page that sets `data-theme="light"` or `data-theme="dark"` on `<html>` pins
  that scheme;
- a page without it follows the reader's system setting.

A page without a theme switch therefore needs no second dark palette. To
re-theme a site, override the `--quire-*` properties; don't restyle the rules
or utilities that use them. A component also takes a `class` for adjustments
of its own.

Custom scrollbars have a 6px rounded thumb, `--quire-scrollbar`, on a transparent
track. The thumb under the pointer takes `--quire-scrollbar-hover`. Firefox
uses native thin scrollbars. WebKit uses a native thin scrollbar for the page
so opening a dialog keeps the same width for media queries. The page, the
sidebar and the contents rail hide their thumb at rest. It shows while that
area scrolls, while the mouse is over the sidebar or the rail, and under the
pointer, so it can still be dragged. Scrolling stays the browser's own. Under
forced colours they get the system's scrollbar back.

## Develop

The package is the repository root, and `examples/basic` is a workspace site
that consumes it: quire's documentation site. Its pages under `/fixtures/` are
test inputs for the browser checks, such as a long synthetic navigation and
searches against stand-ins; no documentation page links to them, and Pagefind
leaves them out of the index. `npm run build` builds the site and its Pagefind
index; under `astro dev` the site's `dev-search.mjs` integration builds the
index from the pages the development server renders.

```sh
mise install
mise exec -- npm install
mise exec -- npm run setup:hooks
mise exec -- npm run check
```

`check` builds the example and verifies that every colour token is defined
once as `light-dark()`, that the theme reads only declared tokens, and that
Tailwind generates the utilities the example uses and no others. It also
refuses a reading class without the `quire-` prefix and a component colour
that bypasses the tokens, packs the package and verifies that it ships `LICENSE`
and `THIRD-PARTY-NOTICES.md` and none of the repository's tooling.
It checks public files for private tracker references, tests what the Mermaid
integration draws, leaves as code and lets through, and builds sites that
install the packed package: with Search, Dialog, Popover, Tooltip and Lightbox islands, with `mermaid()`
and with `mermaid({ browser: true })`, which must stop when the site lacks mermaid, and a documentation site with the
whole page shell and an MDX page, whose diagram Sätteri draws and the unified
processor leaves as code. One more such site takes the lowest Astro of the
`astro` peer range, read from `package.json`, and must build and pass
`astro check`. See
[CONTRIBUTING.md](CONTRIBUTING.md) for the commit hook and optional external
deny-list.

`check` also keeps the documentation true before and after a release. The
README, `docs/` and the example's pages never state in their text whether a
feature is out yet or which release is the newest; they mark a feature with
the release that adds it, as "since 0.10.2", `since: 0.10.2` in a page's
frontmatter or a `since` prop. The example compares that with the package's
version, which only a release sets: until the version reaches it, the page
says under its title that the feature is only on `main`, and afterwards it
shows the release. `check:release-docs` refuses text that a tag would make stale, a
marked version that is neither a release in the changelog nor the next
version, and a built page whose availability, newest release or install
range disagrees with the package's version. It checks the source and the
build as they are, then each release the docs announce: the source as if it
were tagged, and the example built in a temporary copy whose package version
is that release.

`check` also runs `check:types`, which needs no prior build:

```sh
mise exec -- npm run check:types
```

It type-checks the package and the example site in strict mode, each with its
own `tsconfig.json`. `astro check` covers the `.astro` and `.ts` files: an
Astro component's frontmatter, its client scripts and the props its template
passes to Astro and Vue components, the example's `astro.config.mjs` and the
fixtures. `vue-tsc` covers the `.vue` files, script and template, and the
`.ts` files they import, so the example checks how it uses quire's public
types and components. Warnings fail the check as well as errors. The check
leaves out the repository's `scripts/` and Markdown pages, and reports one
hint: `ArticleControls.astro` falls back to the deprecated
`document.execCommand('copy')` where the Clipboard API is missing. Astro also
warns that the package root has no `src/pages`, since it is not a site.

`check:browser` opens the example in Chromium and checks both themes and the
system scheme, highlighted code, the shell at desktop and phone widths, the
menu button on both, the theme switch and what it remembers, the current-page
mark and the contents rail, the copy controls, tables scrolling in their frame, a linked source
line, the scrollbars that show only when wanted, reduced motion, search against
a stand-in endpoint and source, the glossary tools, Dialog, Popover, Tooltip, Lightbox, the localized labels, and the
Mermaid diagrams, drawn at build time and in the browser, in both themes, after
a theme switch, without script and on a phone. On the documentation site it
follows every link from the home page and checks that each page and fragment
exists, that every page fits a phone, and that the site's Pagefind search works
on the built pages and under `astro dev`. It also runs the reading components'
checks from `scripts/check-reading.mjs`, on the build and under `astro dev`:

```sh
mise exec -- npx playwright install chromium   # once; or set CHROMIUM=/path/to/chromium
mise exec -- npm run check:browser
```

`check:cross-browser` runs the built example in Firefox and WebKit. It checks
the system scheme and the theme switch, the desktop shell and its menu, the
phone drawer, the section bar, and diagrams drawn at build time and by
mermaid.js. It follows a link into a hidden tab panel, moves between tabs
with the keyboard, and checks that synced sets remember the choice on reload.
At the contents rail breakpoint it checks that Dialog, Search and
GlossaryDefinition leave the article and scroll position unchanged while
open and after Escape. It also opens search with Ctrl+K, types a query and
opens a Pagefind result on another page with Enter. It runs the keyboard,
pointer and phone journeys in `scripts/check-dialog.mjs` and `scripts/check-popover.mjs`, and
Tooltip's hover, keyboard, Escape, touch and phone journeys in
`scripts/check-tooltip.mjs`, and Lightbox's keyboard, pointer, theme, phone,
print and no-script journeys over an image and diagrams drawn at build time
and by mermaid.js in `scripts/check-lightbox.mjs`. `check:browser` runs these in
Chromium too. `BROWSERS` picks the engines, comma-separated:

```sh
mise exec -- npx playwright install --with-deps firefox webkit   # once
mise exec -- npm run check:cross-browser
BROWSERS=firefox mise exec -- npm run check:cross-browser
```

CI runs all three checks on every push to `main`, every pull request and every
release tag, and refuses a tag that does not match the package version.

## Release

The changelog is written from commit subjects, which follow
[Conventional Commits](https://www.conventionalcommits.org/):
`type(scope)!: summary`. CONTRIBUTING.md lists the types and the group each
lands in. `mise exec -- npm run changelog` shows the section the next release
would get. To cut a release from a clean, current `main`, name the next
version; for example 0.10.2, a patch release after 0.10.1 for features and
fixes:

```sh
mise exec -- npm run release -- 0.10.2
git push origin main v0.10.2
```

Before 1.0, features and fixes take the next patch version and only a breaking
change raises the minor, as 0.11.0, so sites on a `^0.x.y` range get both
features and fixes without editing it. 1.0.0 may follow any 0.x release; from
then on a breaking change raises the major version. The script refuses a commit
since the previous release that isn't a conventional commit, a release with
nothing for the changelog, a breaking change without a new minor (a new major
after 1.0), and before 1.0 a new minor without a breaking change. A release
that the README's install range no longer admits moves that range to the new
version, in the README and in the example's overview and install pages, and
`check` fails while those disagree or name a range that excludes the
package's version. The documentation needs no other edit, since it marks
features with the release that adds them. The script runs the checks, sets the
version, writes the version's changelog section, commits and tags. Pushing is the separate step
that makes the release available. Once the tag passes its checks in CI, CI
creates the GitHub release page, with the version's changelog section as its
notes.

## License

MIT, copyright d0ssant0s; see [LICENSE](LICENSE). The colour palette is
adapted from [t3code](https://github.com/pingdotgg/t3code) (MIT, T3 Tools
Inc.); [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) reproduces its notice.
The package ships both files, which `check` verifies.
