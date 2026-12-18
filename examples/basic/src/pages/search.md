---
layout: ../layouts/Docs.astro
title: Search
description: A search dialog opened from the header, with Ctrl+K or ⌘K, or by the site's own code. Its answers come from a function, such as Pagefind's index, or an endpoint.
---

Press Ctrl+K, ⌘K or `/`, or use the button in the header: this site searches
its own pages with Pagefind. Choose a filter to stay in one part of the
navigation.

## Search this site's way

`Search` is a Vue component, so the site turns Vue on with `quire({ vue: true })`
(see [Install](/install/)). An Astro page can pass a hydrated component only
serialisable props, so a source function never crosses that boundary: the page
hydrates a small component of the site's own, which passes the function to
quire's.

```vue
<!-- src/components/SiteSearch.vue -->
<script setup lang="ts">
import Search from '@d0ssant0s/quire/vue/Search.vue';
import { pagefindSource } from '@d0ssant0s/quire/search';

const source = pagefindSource('/pagefind/', { filter: 'section' });
</script>

<template>
  <Search :source="source" :shortcuts="['mod+k', '/']" />
</template>
```

```astro
<Header slot="header" menu>
  <a href="/" data-quire-brand>My docs</a>
  <SiteSearch slot="end" client:idle />
</Header>
```

The layout marks what Pagefind indexes: the title, the article and the filter
value of each page.

```astro
<div data-pagefind-body>
  <meta data-pagefind-filter="section[content]" data-pagefind-meta="section[content]" content={section} />
  <h1 data-pagefind-meta="title">{title}</h1>
  <article class="quire-prose"><slot /></article>
</div>
```

The build runs Pagefind over the built pages. quire does not depend on Pagefind;
the site installs it as a development dependency (`npm install -D pagefind`):

```json
{
  "scripts": {
    "build": "astro build && pagefind --site dist"
  }
}
```

### Under astro dev

`astro dev` builds no pages, so there is no index for Pagefind's CLI to write.
This site adds a small integration of its own,
[dev-search.mjs](https://github.com/d0ssant0s/quire/blob/main/examples/basic/dev-search.mjs),
that serves `/pagefind/` from the development server. The first search crawls
the pages the server renders, from the home page along the site's links, indexes
them with Pagefind's Node API and keeps the index in memory until a source file
changes. The search code is the same as in the build. Copy the file into a site,
then:

```js
// astro.config.mjs
import devSearch from './dev-search.mjs';

export default defineConfig({ integrations: [quire({ vue: true }), devSearch()] });
```

## pagefindSource

`pagefindSource(base?, options?)` from `@d0ssant0s/quire/search` adapts the
Pagefind index in the directory `base`, `/pagefind/` by default. It loads
`pagefind.js` from the site when the first query runs, and tries again on a retry
if that load failed. A result's title and section come from the page's Pagefind
metadata, its excerpt as text with Pagefind's highlighting removed. Import it
from `@d0ssant0s/quire/search`, not from the package root, which is the Astro
integration.

| Option | |
| --- | --- |
| `filter` | The name of a Pagefind filter. Its values become the results' categories and the filters, counted across the whole query, and the chosen one narrows the search itself. Without it there are no filters |
| `limit` | Results loaded per query. Default 20 |
| `options` | Passed once to `pagefind.options()`, for `excerptLength`, `ranking` and the like |

A site that ranks results its own way writes its own source and can call
`pagefindSource` inside it.

## Props

| Prop | |
| --- | --- |
| `source` | A function `(query, { signal, filter }) => Promise<SearchAnswer>` |
| `endpoint` | A URL, used when there is no `source`: quire asks `<endpoint>?q=<query>`, adding `&filter=<name>`, and the endpoint answers `{ "results": SearchResult[], "filters"?: SearchFilter[] }` |
| `label`, `placeholder` | The button's and the field's text; the label also names the field |
| `minLength` | Characters a query needs before it is asked. Default 2 |
| `delay` | Milliseconds of quiet typing before a query is asked. Default 150 |
| `shortcuts` | Keys that open the dialog: `'mod+k'` (Ctrl or ⌘ with K) and `'/'`. Default `['mod+k']` |
| `trigger` | Whether to show the built-in button. Default `true` |
| `v-model:open`, `v-model:query` | Whether the dialog is open, and the text in its field |
| `labels` | The dialog's text in the site's language; see [Labels](/localization/). Since 0.10.2 |

A result has a `title` and `url`, an optional `section`, a plain-text `excerpt`
and an optional `category`. quire leaves out results without a title or an
`http` or `https` address, and treats an error or a malformed answer as the
failed state, with a Retry button that asks again with the same query and
filter.

A source may answer a list of results, and quire offers one filter for each
`category` they carry, counted from them. Or it answers `{ results, filters }`,
with `filters` as `{ name, count }` for the whole query, and narrows the results
itself using the `filter` it is given.

## Behaviour

- **Cancellation.** A newer query, a cleared one or a closed dialog aborts the
  `signal` of the request in flight, and quire drops its answer if it arrives
  anyway. A slow answer never replaces a later query's results.
- **Keyboard.** The arrow keys move through the results and Enter opens one.
  Escape closes the dialog, and focus returns to what had it.
- **Screen readers.** The field names the highlighted result with
  `aria-activedescendant`, and a status region announces waiting, the number of
  results and an empty answer. A source that caps its results is announced as
  "30 of 69 results".
- **Shortcuts.** `/` is ignored while the reader types in a field.

## Drive it from the site

`open` and `query` are models, so the site's own buttons and links can open the
dialog and fill it. Setting `query` searches at once, without the typing pause.

```vue
<script setup lang="ts">
import Search from '@d0ssant0s/quire/vue/Search.vue';
import { pagefindSource } from '@d0ssant0s/quire/search';
import { onBeforeUnmount, onMounted, ref } from 'vue';

const source = pagefindSource('/pagefind/');
const open = ref(false);
const query = ref('');

// Buttons outside the island, marked data-search-open, open the dialog.
const opener = (event: MouseEvent) => {
  if (event.target instanceof Element && event.target.closest('[data-search-open]')) open.value = true;
};
onMounted(() => {
  document.addEventListener('click', opener);
  // A deep link: /?search=tabs opens the dialog with the query searched.
  const term = new URLSearchParams(location.search).get('search');
  if (term) {
    query.value = term;
    open.value = true;
  }
});
onBeforeUnmount(() => document.removeEventListener('click', opener));
</script>

<template>
  <Search v-model:open="open" v-model:query="query" :source="source" :trigger="false" />
</template>
```

To use your own button instead of the built-in one, put it in the `trigger`
slot, where it becomes the dialog's trigger, or set `:trigger="false"` and open
the dialog through `v-model:open`.
