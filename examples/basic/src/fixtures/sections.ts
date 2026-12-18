// The section bar fixture's navigation tree; see layouts/Sections.astro.
import type { NavItem } from '@d0ssant0s/quire';

const svg = (path: string) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const base = '/fixtures/sections';
export const tree: NavItem[] = [
  {
    label: 'Start',
    icon: svg('M3.5 2.5v11M3.5 3h8l-1.5 3 1.5 3h-8'),
    items: [
      { label: 'Overview', href: `${base}/` },
      { label: 'Install', href: `${base}/install/` },
      { label: 'Advanced', collapsed: true, items: [{ label: 'Tuning', href: `${base}/tuning/` }] },
    ],
  },
  {
    label: 'Reference',
    icon: svg('M3 2.5h10v11H3ZM5.5 5.5h5M5.5 8h5'),
    items: [
      { label: 'Topics', items: Array.from({ length: 30 }, (_, index) => ({ label: `Topic ${index + 1}`, href: `${base}/reference/${index + 1}/` })) },
    ],
  },
  {
    label: 'Writing guides',
    icon: svg('M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2ZM2 8h12'),
    items: [{ label: 'Settings', href: `${base}/settings/` }],
  },
  { label: 'Changelog', href: `${base}/changelog/` },
];
