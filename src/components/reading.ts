// The data the reading components take, and the helpers that derive a page's
// breadcrumb trail, its neighbours and its section from the same NavItem tree
// Sidebar and SectionBar draw, so they never disagree about where a page sits.
import type { NavItem } from '../types';

/**
 * The kinds of callout, each with its own tone and icon: `note` (info),
 * `tip` (ok), `important` (accent), `warning` (warn) and `caution` (danger).
 */
export type CalloutType = 'note' | 'tip' | 'important' | 'warning' | 'caution';

/** The English title each callout shows unless given its own. */
export const calloutTitles: Record<CalloutType, string> = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
};

/** One step of a breadcrumb trail. A step without `href`, such as a group, is shown as text. */
export interface Crumb {
  label: string;
  href?: string;
}

/** A page another page links to, as previous/next navigation shows it. */
export interface PageLink {
  label: string;
  href: string;
  /** A line under the label, as plain text. */
  description?: string;
}

/** One example in a group of code examples: its tab's label, the code, and its language. */
export interface CodeExample {
  label: string;
  code: string;
  /** A language Shiki knows; plain text when absent or unknown. */
  lang?: string;
}

type NavLink = Extract<NavItem, { href: string }>;

function find(items: NavItem[], current: string, trail: Crumb[]): Crumb[] | undefined {
  for (const item of items) {
    if (item.items) {
      const found = find(item.items, current, [...trail, { label: item.label }]);
      if (found) return found;
    } else if (item.href === current) {
      return [...trail, { label: item.label, href: item.href }];
    }
  }
  return undefined;
}

/**
 * The groups that hold the current page, then the page itself; empty when no
 * link in the tree is the current page. `current` is compared with the links'
 * `href` exactly, as Sidebar compares it. Groups have no address, so their
 * steps carry none; prepend the site's home if the trail should start there.
 */
export function navTrail(items: NavItem[], current: string): Crumb[] {
  return find(items, current, []) ?? [];
}

const links = (items: NavItem[]): NavLink[] => items.flatMap((item) => (item.items ? links(item.items) : [item]));

/**
 * The links before and after the current page, in the order the tree lists
 * them across groups; either is absent at an end, and both when the current
 * page is not in the tree.
 */
export function navNeighbours(items: NavItem[], current: string): { previous?: PageLink; next?: PageLink } {
  const flat = links(items);
  const index = flat.findIndex((item) => item.href === current);
  if (index < 0) return {};
  const link = (item: NavLink | undefined): PageLink | undefined => item && { label: item.label, href: item.href };
  return { previous: link(flat[index - 1]), next: link(flat[index + 1]) };
}

const holds = (item: NavItem, current: string): boolean => (item.items ? item.items.some((child) => holds(child, current)) : item.href === current);

/**
 * The top-level item that holds the current page, as the section bar marks it
 * and the section panel shows it: a group, or the page's own link when it
 * stands at the top level. Undefined when no link in the tree is the current
 * page. `current` is compared with the links' `href` exactly.
 */
export function navSection(items: NavItem[], current: string): NavItem | undefined {
  return items.find((item) => holds(item, current));
}

/** The `href` of the first link in document order under an item, or the item's own `href` when it is a link; undefined for a group with no links. */
export function navFirst(item: NavItem): string | undefined {
  return item.items ? links(item.items)[0]?.href : item.href;
}
