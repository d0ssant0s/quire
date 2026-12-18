---
layout: ../layouts/Docs.astro
title: Page shell
description: The Astro components every page is built from. They need no framework; their behaviour is a small script in each component.
---

This page is its own example: the header, the sidebar, the contents rail, the
narrow-screen contents and the copy buttons around you are the components below.
[Compose a page](/compose/) shows them in one layout.

## ThemeScript

Put it in `<head>`. Before the page paints, it restores the reader's theme, a
collapsed sidebar and the sidebar's width.

```astro
<head>
  <ThemeScript />
</head>
```

| Prop | Default | |
| --- | --- | --- |
| `storage` | `'quire'` | Prefix of the browser storage keys; give every component the same one |

## Header

The sticky header: a menu button for the sidebar when `menu` is set, the
default slot for the site's name and links, an `end` slot for controls such as
search, and the theme switch. It starts with a skip link to `<main>`, the first
stop for a keyboard.

```astro
<Header slot="header" menu>
  <a href="/" data-quire-brand>My docs</a>
  <SiteSearch slot="end" client:idle />
</Header>
```

| Prop | Default | |
| --- | --- | --- |
| `menu` | `false` | Show the menu button; set it on pages with a sidebar |
| `skip` | `'Skip to content'` | The skip link's text; `false` leaves the link out |
| `skipTo` | `'quire-main'` | The id of `<main>`; match `Page`'s `main.id` |
| `storage`, `class`, `labels` | | As for the other components |

On a desktop the menu button closes the sidebar, or opens it once collapsed,
and remembers the choice. Ctrl+B, or ⌘B on a Mac, presses it except while the
reader types in a field. On a phone it slides the sidebar over the page. Opening
the drawer moves focus to the current page's link; Escape, the scrim or the menu
button closes it and returns focus to the button.

## ThemeSwitch

Steps through the system scheme, light and dark, and remembers a pinned choice.
The header includes it; place it yourself only in a page without `Header`.

```astro
<ThemeSwitch />
```

## SkipLink

The skip link on its own, for a page without `Header`. Put it first in `<body>`.

```astro
<body>
  <SkipLink text="Skip to content" target="quire-main" />
  …
</body>
```

## Page

The grid: a `sidebar` slot, the article in the default slot, and a `rail` slot
that appears once the window has room for it. A column exists only when its slot
renders something.

```astro
<Page>
  <Header slot="header" menu>…</Header>
  <a slot="brand" href="/">My docs</a>
  <Sidebar slot="sidebar" items={sections} current={Astro.url.pathname} />
  <article class="quire-prose"><slot /></article>
  <Contents slot="rail" headings={headings} tree />
</Page>
```

| Prop | Default | |
| --- | --- | --- |
| `wide` | `false` | Give the article the whole width and drop the rail, for wide tables and graphs |
| `main` | | Attributes for `<main>`; its id defaults to `quire-main`, and a `class` joins quire's own |
| `storage` | `'quire'` | Prefix of the key `<storage>-sidebar-width` |
| `class`, `labels` | | More classes for the shell; the resize handle's name |

A `Header` in the `header` slot is framed. On a desktop the sidebar fills the
window's height on its own surface, the header starts at its edge, and the
`brand` slot heads it. Collapsing the sidebar gives the header its full width
and its name back. A `Header` placed before `Page` instead spans the window above
the shell.

A handle on the sidebar's edge resizes it: drag it, or focus it and use the arrow
keys (Shift for bigger steps), Home and End. The width stays between 208px and
what leaves the article 640px. A double-click or Enter restores the standard
width.

## Sidebar

Section navigation from a tree of `NavItem` links and groups. It marks the
current page, opens the groups that hold it and scrolls it into view.

```astro
<Sidebar items={sections} current={Astro.url.pathname} label="Documentation" heading={false} />
```

| Prop | Default | |
| --- | --- | --- |
| `items` | | The `NavItem` tree |
| `current` | | The current page's `href`, written as the items write it |
| `label` | `'Sections'` | The navigation's name, above it and for screen readers |
| `heading` | `true` | `false` keeps the name for screen readers only, as this site does |
| `icon` | | An icon before the label, as a group's `icon` |
| `storage`, `labels` | | As for the other components |

One title too long for its row ends in an ellipsis and stays whole in the
link's `title` and accessible name.

## Contents and NarrowContents

`Contents` lists the page's headings in the rail and marks the one being read.
With `tree`, headings nest in branches that open as the reader reaches them.
`NarrowContents` is the same list in a disclosure at the top of the article,
shown only below the width where the rail appears; a choice or Escape closes it.

```astro
<NarrowContents headings={headings} />
<article class="quire-prose"><slot /></article>
<Contents slot="rail" headings={headings} tree />
```

| Prop | Default | |
| --- | --- | --- |
| `headings` | | Astro's `MarkdownHeading[]` |
| `minDepth`, `maxDepth` | `2`, `3` | The heading levels listed; give both components the same |
| `tree` | `false` | `Contents` only: nest the headings in branches |
| `label` | `'On this page'` | The list's name |
| `class`, `labels` | | `NarrowContents` takes a `class` |

## ArticleControls

Adds a button to each heading with an `id`, copying the heading's address, and
one to each highlighted code block, copying its text as written. Put it once on
each page that should have them, and name the articles with `selector`.

```astro
<ArticleControls selector="article.quire-prose:not([data-accordion])" />
```

| Prop | Default | |
| --- | --- | --- |
| `selector` | `'article.quire-prose'` | The articles that get controls |
| `labels` | | The buttons' names and announcements |

The buttons are added by a script, so the served HTML, the search index and a
reader without scripting see the article as built. Every outcome is announced
through a polite status region. Where the clipboard is unavailable or refused,
the announcement says what is left to do: the heading's address is left in the
address bar, or the code is selected. Headings inside a `<details>`, and anything
inside an island or an element with `data-quire-no-controls`, get no control.
