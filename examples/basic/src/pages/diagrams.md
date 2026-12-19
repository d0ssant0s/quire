---
layout: ../layouts/Docs.astro
title: Diagrams
description: Fenced Mermaid blocks in Markdown become diagrams in the site's colours. Flowcharts and state diagrams are drawn at build time; mermaid.js can draw the other kinds in the browser.
---

Every diagram on this page is a fenced `mermaid` block in the page's Markdown.
Open "Mermaid source" under one to read what was written.

## Turn it on

Diagrams are opt in, through a second integration from its own entry point, so
a site without them loads nothing for them. This site also sets
`browser: true`, described below.

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import quire from '@d0ssant0s/quire';
import mermaid from '@d0ssant0s/quire/mermaid';

export default defineConfig({ integrations: [quire(), mermaid({ browser: true })] });
```

The code block above is an ordinary fence: blocks in any other language stay
highlighted code.

## Flowchart

`accTitle` names the diagram for screen readers and `accDescr` describes it.

```mermaid
flowchart LR
  accTitle: How a change reaches readers
  accDescr: A change is written, reviewed and either sent back or published, after which the site is rebuilt.
  write[Write the change] --> review{Review passes?}
  review -- no --> write
  review -- yes --> publish[Publish]
  publish --> build[(Rebuild the site)]
```

## State diagram

Without `accDescr`, quire describes a diagram by its connections, in the order
the source lists them.

```mermaid
stateDiagram-v2
  accTitle: Lifecycle of a document
  [*] --> Draft
  Draft --> Review: submit
  Review --> Draft: request changes
  Review --> Published: approve
  Published --> Archived: retire
  Archived --> [*]
```

## A wide flowchart

A diagram is drawn at its own size and shrinks with the column to three quarters
of it. On a narrower column, such as a phone's, it scrolls in its frame rather
than shrinking past legibility. In print it shrinks to fit the paper. A page
that draws a diagram itself can let a reader enlarge it with
[Lightbox](/lightbox/).

```mermaid
flowchart LR
  source[Markdown source] --> parse[Parse] --> render[Draw the diagram] --> check[Check the SVG] --> style[Style from the tokens] --> html[Static HTML]
```

## Drawn at build time

quire draws flowcharts (`flowchart`, `graph`) and state diagrams
(`stateDiagram`, `stateDiagram-v2`) with
[beautiful-mermaid](https://github.com/lukilabs/beautiful-mermaid), in Node,
while Markdown is rendered. Readers download no script or web font for them.

- The SVG paints with the tokens, so it follows the theme switch and the system
  scheme, and the system's colours under forced colours.
- Labels are text, never markup. The SVG is checked against the elements and
  attributes the renderer writes, and a block whose SVG would name an outside
  resource is not drawn.
- `mermaid({ source: false })` leaves out the "Mermaid source" disclosure, which
  Pagefind does not index either way.

The integration works with Astro's default Markdown processor and with the
unified processor, which Astro picks when a site sets `markdown.remarkPlugins`;
under unified it draws Markdown pages only, and mermaid blocks in MDX stay code.

## Drawn in the browser

`mermaid({ browser: true })` has mermaid.js draw every block quire leaves as
code: a sequence diagram, a pie chart or any other kind. The site installs
mermaid.js itself with `npm install mermaid@^12.4.1`, because it is large; without
it the build stops and says what to install.

```mermaid
sequenceDiagram
  accTitle: A reader opens a diagram
  participant Reader
  participant Site
  Reader->>Site: Open the guide
  Site-->>Reader: HTML with the code block
  Note over Reader: mermaid.js draws it
```

```mermaid
pie title Where diagrams are drawn
  "At build time" : 3
  "In the browser" : 2
```

Every page gets a loader of about 2 kB compressed. Only a page with such a block
loads mermaid.js, about 400 kB compressed for the two above. Without script the
block stays the highlighted code, which is also what Pagefind indexes. mermaid.js
draws with colours from the tokens, and draws again when the theme changes.
