# quire

quire is the theme, reading styles and page shell for documentation sites built
with Astro. These are the names of the parts of that shell.

## Language

### Navigation

**Section bar**:
The narrow column at the far left of the shell. It lists the top-level
sections of the site's navigation tree, each one a link with an icon above
its label.
_Avoid_: rail, icon rail, activity bar

**Section panel**:
The column beside the section bar. It holds the navigation tree of the
current section alone.
_Avoid_: sub-sidebar, secondary sidebar

**Contents rail**:
The column at the right of the article, filled through `Page`'s `rail` slot.
It lists the current page's headings.
_Avoid_: rail (unqualified), table of contents column
