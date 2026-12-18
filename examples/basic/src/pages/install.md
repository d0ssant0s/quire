---
layout: ../layouts/Docs.astro
title: Install
description: Add quire to an Astro site from a release tag, turn on its integration and import its theme.
---

## Requirements

quire works with Astro `^7.4.0` and Tailwind CSS `^4.3.3`, which the site installs
itself. Its own dependencies, Vue, Reka UI, `@astrojs/vue` and the Tailwind Vite
plugin, come with it at the versions each release is tested with. Mermaid diagrams
drawn in the browser also need `mermaid@^12.4.1`; see [Diagrams](/diagrams/).

## Install a release

Each release is a tag in quire's Git repository, listed in the
[changelog](https://github.com/d0ssant0s/quire/blob/main/CHANGELOG.md). quire is
not published to a package registry: a site installs a tag straight from GitHub,
beside Astro and Tailwind.

```sh
npm install astro@^7.4.0 tailwindcss@^4.3.3 "git+https://github.com/d0ssant0s/quire.git#semver:^0.10.1"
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
with the same minor version and no breaking one. The site's lockfile records the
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

[Search](/search/) and the [glossary tools](/glossary-tools/) are Vue components.
A site that uses one turns on Vue through the integration's option, and hydrates
the component with a `client:` directive:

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

## Released and unreleased

The newest release is 0.10.1. What this site documents is the code on `main`,
and pages about features that no release includes yet say so under their title.

| Feature | Since |
| --- | --- |
| Tokens, theme, Markdown styles, `ThemeScript`, `Header`, `ThemeSwitch`, `Page`, `Sidebar`, `Contents` | 0.1.0 |
| `Search` with an endpoint | 0.2.0 |
| `Search` with a source function, result filters and `pagefindSource` | 0.3.0 |
| `ArticleControls`, `NarrowContents`, `SkipLink`, `GlossaryFilter`, `GlossaryDefinition` | 0.5.0 |
| The framed header, the resizable sidebar and Ctrl+B | 0.7.0, 0.8.0 |
| Mermaid diagrams at build time and in the browser | 0.10.0 |
| Mermaid diagrams under the unified Markdown processor | 0.10.1 |
| `Callout`, `Breadcrumbs`, `PageNav`, `Tabs`, `TabItem`, `CodeTabs` and print styles | unreleased |
| Translated built-in text with `labels` | unreleased |

A site on `^0.10.1` gets the unreleased features with the next release, through
`npm update`. Until then they exist only on `main`; try them in a site linked to
a local clone.
