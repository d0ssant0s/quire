---
layout: ../layouts/Docs.astro
title: Install
description: Add quire to an Astro site from a release tag, turn on its integration and import its theme.
---

## Requirements

quire works with Astro `^7.4.13` and Tailwind CSS `^4.3.3`, which the site installs
itself. Its own dependencies, Vue, Reka UI, `@astrojs/vue` and the Tailwind Vite
plugin, come with it at the versions each release is tested with. Mermaid diagrams
drawn in the browser also need `mermaid@^12.4.1`; see [Diagrams](/diagrams/).

## Install a release

Each release is a tag in quire's Git repository, listed in the
[changelog](https://github.com/d0ssant0s/quire/blob/main/CHANGELOG.md). quire is
not published to a package registry: a site installs a tag straight from GitHub,
beside Astro and Tailwind.

```sh
npm install astro@^7.4.13 tailwindcss@^4.3.3 "git+https://github.com/d0ssant0s/quire.git#semver:^0.10.1"
```

or, in `package.json`:

```json
{
  "dependencies": {
    "@d0ssant0s/quire": "git+https://github.com/d0ssant0s/quire.git#semver:^0.10.1"
  }
}
```

Before 1.0, only a breaking change raises the minor version, and features and
fixes take the next patch. The caret range therefore takes every later release
with the same minor version and no breaking one. The rule holds from 0.10.1 on:
earlier minor releases carried features too, and 0.6.0 is the only one with a
breaking change. The site's lockfile records the
exact commit; `npm update @d0ssant0s/quire` moves it to the newest release in the
range.

To work on quire and a site together, `npm link` the site to a local clone of
quire. Link nothing a site releases.

## Turn it on

The integration wires Tailwind into the build and highlights code in a light and
a dark theme:

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import quire from '@d0ssant0s/quire';

export default defineConfig({ integrations: [quire()] });
```

The site's stylesheet imports Tailwind, then quire's theme, which brings the
tokens, the Markdown styles and the reading components' styles:

```css
/* src/styles/site.css */
@import 'tailwindcss';
@import '@d0ssant0s/quire/theme.css';
```

Import that stylesheet from the site's layout. Utilities such as `bg-surface`,
`text-muted` and `border-line` then follow quire's tokens; see
[Theming](/theming/).

### Interactive components

[Search](/search/), the [glossary tools](/glossary-tools/), [Dialog](/dialog/),
[Popover](/popover/) and [Tooltip](/tooltip/) are Vue components.
A site that uses one turns on Vue through the integration's option, and hydrates
the component with a `client:` directive. [Lightbox](/lightbox/) is an Astro
component that hydrates its own button, and needs the same option:

```js
export default defineConfig({ integrations: [quire({ vue: true })] });
```

Without the option, the site's build has no Vue and its pages ship none.

### Diagrams

Fenced `mermaid` blocks are drawn by a second, opt-in integration:

```js
import mermaid from '@d0ssant0s/quire/mermaid';

export default defineConfig({ integrations: [quire(), mermaid()] });
```

## Availability

This site documents the code on `main`. Each feature below names the release
that adds it, and a page about a feature newer than the newest release says
so under its title. The
[changelog](https://github.com/d0ssant0s/quire/blob/main/CHANGELOG.md) lists
every release that exists.

| Feature | Since |
| --- | --- |
| Tokens, theme, Markdown styles, `ThemeScript`, `Header`, `ThemeSwitch`, `Page`, `Sidebar`, `Contents` | 0.1.0 |
| `Search` with an endpoint | 0.2.0 |
| `Search` with a source function, result filters and `pagefindSource` | 0.3.0 |
| `ArticleControls`, `NarrowContents`, `SkipLink`, `GlossaryFilter`, `GlossaryDefinition` | 0.5.0 |
| The framed header, the resizable sidebar and Ctrl+B | 0.7.0, 0.8.0 |
| Mermaid diagrams at build time and in the browser | 0.10.0 |
| Mermaid diagrams under the unified Markdown processor | 0.10.1 |
| `Callout`, `Breadcrumbs`, `PageNav`, `Tabs`, `TabItem`, `CodeTabs` and print styles | 0.10.2 |
| Translated built-in text with `labels` | 0.10.2 |
| `Popover` | 0.10.4 |

A site on `^0.10.1` gets the 0.10.2 features through `npm update`.
