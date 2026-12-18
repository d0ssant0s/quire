---
layout: ../layouts/Docs.astro
title: Markdown styles
description: Rendered Markdown carries no classes, so quire styles it by element under one class on the article. This page is plain Markdown.
---

Put `quire-prose` on the element that holds rendered Markdown. Everything on
this page below the title is styled by that one class. Every class quire styles
starts with `quire-`, so none collides with a site's own or with Tailwind's
`prose`.

```astro
<article class="quire-prose"><slot /></article>
```

## Text

A paragraph keeps to a reading measure of about 70 characters. A
[link](https://astro.build) and `inline code` take the accent and the code tokens;
**strong** text is set a weight heavier.

> A quotation is muted and set off by a rule on its left.

---

A horizontal rule is a hairline.

## Lists

- A bullet list
- with a second item
  - and a nested one

1. A numbered list
2. with a second step

## Code

Fenced code is highlighted at build time in a light and a dark theme, and the
page's scheme picks one, so it follows the theme switch. Hover or focus a block
to copy it as written.

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import quire from '@d0ssant0s/quire';

export default defineConfig({ integrations: [quire()] });
```

```sh
npm run dev
```

## Tables

| Class | Put it on |
| --- | --- |
| `quire-prose` | The element holding rendered Markdown |
| `quire-doc-meta`, `quire-doc-status` | A document's facts line and its status |
| `quire-page-origin` | A note naming the page's source |
| `quire-source-view`, `quire-source-line` | A file shown verbatim, one element per line, linkable as `#L<n>` |
| `quire-source-text` | Free text kept as written, in a `<pre>` |
| `quire-accordion` | A `<details>` whose summary is a heading |
| `quire-figure` | A diagram the browser draws |

A table wider than the column scrolls inside its own frame rather than widening
the page. In print it is set whole, and its header row repeats on each page.

## Disclosures

<details><summary>A plain disclosure</summary>

Its content stays hidden until the reader opens it.

</details>

<details class="quire-accordion"><summary><h3 id="an-accordion">An accordion</h3></summary>

A `<details>` with `quire-accordion` and a heading as its summary. The marker
turns when it opens.

</details>

## Document facts

A line of facts about a document, with its status first, written as HTML in the
Markdown:

<p class="quire-doc-meta"><span class="quire-doc-status">Accepted</span><span>Revised 18 December 2026</span><span><a href="/install/">Install</a></span></p>

```html
<p class="quire-doc-meta">
  <span class="quire-doc-status">Accepted</span>
  <span>Revised 18 December 2026</span>
</p>
```

## Source view

A file shown verbatim, one element per line. Each line has an id, so a link to
[`#L2`](#L2) marks and numbers that line.

<pre class="quire-source-view"><span id="L1" class="quire-source-line">name: quire</span><span id="L2" class="quire-source-line">license: MIT</span><span id="L3" class="quire-source-line">private: true</span></pre>

<p class="quire-page-origin">Source: <code>examples/basic/src/pages/guide.md</code></p>
