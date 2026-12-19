// The documentation site's navigation, in one tree: the sidebar draws it, and
// the breadcrumbs, the previous and next links and the search filter derive
// from it, so they never disagree about where a page sits.
import type { NavItem } from '@d0ssant0s/quire';
import { navTrail } from '@d0ssant0s/quire/components/reading.ts';
import { version } from '../../../package.json';

export const repository = 'https://github.com/d0ssant0s/quire';
/**
 * The newest release: the package's version, which only `npm run release`
 * sets. On `main` it names the previous tag; in a tagged release, that tag.
 */
export const release = version;

/** Whether the release that adds a feature, such as `0.10.2`, is out yet. */
export function released(since: string): boolean {
  const [a, b] = [since, release].map((value) => value.split('.').map(Number));
  return (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) <= 0;
}

// The site's own icons: quire ships none, and draws a group's before its label.
const icon = (path: string) =>
  `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;

export const sections: NavItem[] = [
  {
    label: 'Start',
    icon: icon('M3.5 2.5v11M3.5 3h8l-1.5 3 1.5 3h-8'),
    items: [
      { label: 'Overview', href: '/' },
      { label: 'Install', href: '/install/' },
      { label: 'Compose a page', href: '/compose/' },
      { label: 'Theming', href: '/theming/' },
    ],
  },
  {
    label: 'Components',
    icon: icon('M2.5 2.5h4.5v4.5H2.5ZM9 2.5h4.5v4.5H9ZM2.5 9h4.5v4.5H2.5ZM9 9h4.5v4.5H9Z'),
    items: [
      { label: 'Page shell', href: '/shell/' },
      { label: 'Reading components', href: '/reading/' },
      { label: 'Search', href: '/search/' },
      { label: 'Glossary tools', href: '/glossary-tools/' },
      { label: 'Dialog', href: '/dialog/' },
      { label: 'Popover', href: '/popover/' },
      { label: 'Tooltip', href: '/tooltip/' },
      { label: 'Lightbox', href: '/lightbox/' },
    ],
  },
  {
    label: 'Writing',
    icon: icon('M2.5 3.5h4.5v9H2.5ZM9 3.5h4.5v9H9Z'),
    items: [
      { label: 'Markdown styles', href: '/guide/' },
      { label: 'Diagrams', href: '/diagrams/' },
    ],
  },
  {
    label: 'Localization',
    icon: icon('M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2ZM2 8h12M8 2c1.6 1.7 2.4 3.7 2.4 6S9.6 12.3 8 14M8 2C6.4 3.7 5.6 5.7 5.6 8s.8 4.3 2.4 6'),
    items: [
      { label: 'Labels', href: '/localization/' },
      { label: 'German example', href: '/localized/' },
    ],
  },
  {
    label: 'Reference',
    icon: icon('M3 2.5h10v11H3ZM5.5 5.5h5M5.5 8h5'),
    items: [{ label: 'Glossary', href: '/glossary/' }],
  },
];

/** The group a page belongs to: its breadcrumb's first step and its search filter. */
export const sectionOf = (href: string) => navTrail(sections, href)[0]?.label;
