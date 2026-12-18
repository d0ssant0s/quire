---
layout: ../layouts/Docs.astro
title: Theming
description: Every colour, font and size comes from one set of tokens, written once for light and dark. A site re-themes by overriding them.
---

## Tokens

`@d0ssant0s/quire/tokens.css` defines every colour, font and layout size as a
`--quire-*` custom property. `theme.css` imports it, so a site that imports the
theme has them all. Each colour is written once as `light-dark(light, dark)`:

```css
:root {
  --quire-bg: light-dark(#fcfcfc, #000000);
  --quire-fg: light-dark(#27272a, #f5f5f5);
  --quire-accent: light-dark(#1b4ed8, #346bf1);
}
```

A page that sets `data-theme="light"` or `data-theme="dark"` on `<html>` pins
that scheme. A page without it follows the reader's system setting, so a page
with no theme switch, such as a portable export, needs no second palette.

## Utilities

The theme maps the tokens to Tailwind colours, so the site's markup uses them
as utilities: `bg-bg`, `bg-surface`, `bg-subtle`, `text-fg`, `text-muted`,
`text-faint`, `border-line`, `border-line-strong`, `text-accent`,
`bg-accent-soft` and `rounded-card`. Five status tones each have a strong colour
for text and a soft one for a background:

<p class="flex flex-wrap gap-2">
  <span class="rounded-card border border-line bg-ok-soft px-2 text-ok">ok</span>
  <span class="rounded-card border border-line bg-warn-soft px-2 text-warn">warn</span>
  <span class="rounded-card border border-line bg-danger-soft px-2 text-danger">danger</span>
  <span class="rounded-card border border-line bg-info-soft px-2 text-info">info</span>
  <span class="rounded-card border border-line bg-neutral-soft px-2 text-neutral">neutral</span>
</p>

```html
<span class="rounded-card border border-line bg-ok-soft px-2 text-ok">Done</span>
<span class="rounded-card border border-line bg-warn-soft px-2 text-warn">Partial</span>
```

Use the theme switch in the header to see both schemes. `dark:` utilities follow
the switch too, or the system scheme on a page without one.

## Re-theme a site

Override the tokens in the site's stylesheet, after the theme. Don't restyle the
rules or utilities that read them.

```css
@import 'tailwindcss';
@import '@d0ssant0s/quire/theme.css';

:root {
  --quire-accent: light-dark(#0f766e, #2dd4bf);
  --quire-accent-soft: light-dark(#f0fdfa, rgb(45 212 191 / 0.14));
  --quire-font-sans: 'Inter', system-ui, sans-serif;
}
```

The utilities refer to the tokens themselves, so an override on any element
re-themes everything beneath it. A component also takes a `class` for
adjustments of its own.

| Token | What it sets |
| --- | --- |
| `--quire-bg`, `--quire-sidebar`, `--quire-surface`, `--quire-subtle` | The page, the sidebar, cards and frames, and code and inline code |
| `--quire-fg`, `--quire-muted`, `--quire-faint` | Text, secondary text and the faintest labels |
| `--quire-border`, `--quire-border-strong` | Hairlines and stronger edges |
| `--quire-accent`, `--quire-accent-soft` | Links, focus and the current row's pill |
| `--quire-ok`, `--quire-warn`, `--quire-danger`, `--quire-info`, `--quire-neutral` | The status tones, each with a `-soft` background |
| `--quire-scrollbar`, `--quire-scrollbar-hover` | The 6px scrollbar thumb, at rest and under the pointer |
| `--quire-font-sans`, `--quire-font-mono` | The reader's system fonts by default, so a site loads no web font |
| `--quire-header`, `--quire-sidebar-width`, `--quire-measure`, `--quire-radius` | The header's height, the sidebar's standard width, the reading measure and the corner radius |

## The shell's states

The header's controls set attributes on `<html>`, and Tailwind variants style a
site's own elements by them:

| Attribute | Variant | Set when |
| --- | --- | --- |
| `data-theme` | `theme-light:`, `theme-dark:`, `theme-system:` | The reader pins a scheme, or follows the system |
| `data-sidebar-open` | `sidebar-open:` | The sidebar is slid over a phone's page |
| `data-sidebar-collapsed` | `sidebar-collapsed:` | The sidebar is collapsed on a desktop |

`ThemeScript`, `Header`, `ThemeSwitch`, `Sidebar`, `Page` and `Tabs` keep the
reader's choices in browser storage under a `storage` prefix, `quire` by
default: `<storage>-theme`, `<storage>-sidebar`, `<storage>-sidebar-width`,
`<storage>-nav-groups` and `<storage>-tabs-<syncKey>`. Give two sites on one
origin different prefixes, and the same prefix to every component of one site.
