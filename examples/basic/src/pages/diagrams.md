---
layout: ../layouts/Doc.astro
kind: Reading
title: Diagrams
---

Fenced `mermaid` blocks are drawn at build time as SVG in the site's colours.
Readers download no script for them.

## Flowchart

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

Without `accDescr`, the description lists the transitions.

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

On a narrow screen this one scrolls in its frame rather than shrinking past
legibility.

```mermaid
flowchart LR
  source[Markdown source] --> parse[Parse] --> render[Draw the diagram] --> check[Check the SVG] --> style[Style from the tokens] --> html[Static HTML]
```

## Drawn in the browser

The example sets `mermaid({ browser: true })`, so the kinds quire does not draw
at build time are drawn by mermaid.js in the reader's browser, from the same
colours. Without script they stay the code below.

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

## Other blocks

Any other language stays highlighted code:

```js
const unchanged = 'highlighted as before';
```
