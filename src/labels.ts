// The text quire's components show or give to assistive technology, in
// English, and how a site replaces it. A site writes one plain object of type
// `QuireLabels`, with only the labels it changes, and passes it to each
// component as `labels`; each component reads its own section and keeps the
// English text for anything left out. The object holds only strings, so it
// crosses an Astro island boundary as a prop and a component's script reads it
// from a data attribute. docs/localization.md lists every label.

/**
 * A label that depends on a number: the forms `Intl.PluralRules` names for the
 * locale, with `other` for any form left out. A plain string serves every
 * number.
 */
export type Plural = string | ({ other: string } & Partial<Record<Intl.LDMLPluralRule, string>>);

/** Header, SkipLink, Page, Sidebar and ThemeSwitch. */
export interface ShellLabels {
  /** The skip link's text. */
  skip: string;
  /** The menu button's name. */
  menu: string;
  /** The menu button's tooltip; `{shortcut}` is ⌘B or Ctrl+B. */
  menuTitle: string;
  /** The name of the handle that resizes the sidebar. */
  resize: string;
  /** Sidebar's label when the site gives none. */
  sections: string;
  /** The theme switch's name until its script runs. */
  theme: string;
  /** The theme switch's name; `{current}` and `{next}` are one of the three below. */
  themeState: string;
  system: string;
  light: string;
  dark: string;
}

/** Contents and NarrowContents. */
export interface ContentsLabels {
  /** The panel's label when the site gives none. */
  label: string;
  /** The name of a branch's toggle in the contents tree; `{heading}` is its heading. */
  branch: string;
}

/** ArticleControls. `{heading}` is a heading's text, `{language}` a code block's language. */
export interface ArticleLabels {
  copyLink: string;
  /** For a heading without text. */
  copyLinkUntitled: string;
  copyCode: string;
  /** For a block without a named language. */
  copyCodeUntitled: string;
  /** Shown on a button after a copy. */
  copied: string;
  /** Shown on a button after a refused copy. */
  copyFailed: string;
  /** Spoken after a copy or a refused one. */
  linkCopied: string;
  linkBlocked: string;
  codeCopied: string;
  codeBlocked: string;
}

/**
 * Search. `{query}` is the reader's query and `{filter}` the chosen filter;
 * `{count}` is the results shown and `{total}` the results the source holds.
 */
export interface SearchLabels {
  /** The button's text and name, the dialog's title and the field's name. */
  label: string;
  placeholder: string;
  /** The dialog's description. */
  instructions: string;
  /** The hint on the button for Ctrl or ⌘ with K. */
  shortcutHint: string;
  /** The results list's name; `{label}` is `label`. */
  results: string;
  /** The filter row's name. */
  filters: string;
  /** The filter that shows every result. */
  all: string;
  /** Before a query is long enough; its form follows `{min}`, the characters needed. */
  idle: Plural;
  loading: string;
  /** How many results show; its form follows `{count}`. */
  count: Plural;
  /** When the source holds more than it returned; its form follows `{total}`. */
  partial: Plural;
  /** What is announced about the results; `{results}` is `count` or `partial`. */
  found: string;
  foundIn: string;
  empty: string;
  emptyIn: string;
  error: string;
  retry: string;
}

/** GlossaryFilter and GlossaryDefinition. */
export interface GlossaryLabels {
  /** The filter field's label. */
  label: string;
  placeholder: string;
  /** The name of the filter's search region, and the dialog's eyebrow. */
  glossary: string;
  clear: string;
  expand: string;
  collapse: string;
  /** Every term, unfiltered; its form follows `{count}`. */
  terms: Plural;
  /** Some terms match; its form follows `{count}`, out of `{total}`. */
  matching: Plural;
  /** No term matches `{query}`. */
  none: string;
  /** The way back from no matches; `{clear}` is the `clearFilter` button. */
  hint: string;
  clearFilter: string;
  /** The dialog's Close button, its name, and the rest of the dialog. */
  close: string;
  closeLabel: string;
  avoid: string;
  more: string;
}

/** Dialog. */
export interface DialogLabels {
  /** The name and tooltip of the button that closes the dialog. */
  close: string;
}

/** Popover. */
export interface PopoverLabels {
  /** The name and tooltip of the button that closes the panel. */
  close: string;
}

/** Lightbox. */
export interface LightboxLabels {
  /** The button beside an image that opens its enlarged view. */
  enlargeImage: string;
  /** The button beside a diagram that opens its enlarged view. */
  enlargeDiagram: string;
  /** The enlarged view's title for an image without alternative text, when the site gives no `title`. */
  image: string;
  /** The enlarged view's title for a diagram without a title, when the site gives no `title`. */
  diagram: string;
  /** The name and tooltip of the button that closes the enlarged view. */
  close: string;
}

/** The Mermaid integration and the diagrams it leaves to the browser. */
export interface DiagramLabels {
  /** The disclosure that holds a diagram's source. */
  source: string;
  /** A diagram's name when quire does not know its kind and it has no `accTitle`. */
  diagram: string;
  /** A state diagram's start and end, in the description quire writes. */
  start: string;
  end: string;
  /**
   * A diagram's name when it has no `accTitle`, by the Mermaid keyword it
   * starts with, such as `flowchart`, `stateDiagram` or `sequenceDiagram`.
   * Keywords left out keep their English names.
   */
  names: Partial<Record<string, string>>;
}

/** The labels a site changes, by component family. */
export interface QuireLabels {
  /** The BCP 47 language tag whose plural forms and digits apply, such as `de`. Defaults to `en`. */
  locale?: string;
  shell?: Partial<ShellLabels>;
  contents?: Partial<ContentsLabels>;
  article?: Partial<ArticleLabels>;
  search?: Partial<SearchLabels>;
  glossary?: Partial<GlossaryLabels>;
  dialog?: Partial<DialogLabels>;
  popover?: Partial<PopoverLabels>;
  lightbox?: Partial<LightboxLabels>;
  diagram?: Partial<DiagramLabels>;
}

export const shellLabels: ShellLabels = {
  skip: 'Skip to content',
  menu: 'Navigation',
  menuTitle: 'Toggle navigation ({shortcut})',
  resize: 'Resize navigation',
  sections: 'Sections',
  theme: 'Theme',
  themeState: 'Theme: {current}. Switch to {next}',
  system: 'system',
  light: 'light',
  dark: 'dark',
};

export const contentsLabels: ContentsLabels = {
  label: 'On this page',
  branch: 'Contents of {heading}',
};

export const articleLabels: ArticleLabels = {
  copyLink: 'Copy link to section: {heading}',
  copyLinkUntitled: 'Copy link to this section',
  copyCode: 'Copy {language} code',
  copyCodeUntitled: 'Copy code',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  linkCopied: 'Link to section {heading} copied.',
  linkBlocked: 'Copy was blocked. The address bar now holds the link to section {heading}.',
  codeCopied: 'Code copied.',
  codeBlocked: 'Copy was blocked. The code is selected: use your copy shortcut to copy it.',
};

export const searchLabels: SearchLabels = {
  label: 'Search',
  placeholder: 'Search the documentation',
  instructions: 'Type to search; use the arrow keys to choose a result and Enter to open it.',
  shortcutHint: 'Ctrl K',
  results: '{label} results',
  filters: 'Filter results',
  all: 'All',
  idle: { one: 'Type at least {min} character.', other: 'Type at least {min} characters.' },
  loading: 'Searching…',
  count: { one: '{count} result', other: '{count} results' },
  partial: '{count} of {total} results',
  found: '{results}.',
  foundIn: '{results} in {filter}.',
  empty: 'No results for “{query}”.',
  emptyIn: 'No results for “{query}” in {filter}.',
  error: 'Search is unavailable.',
  retry: 'Retry',
};

export const glossaryLabels: GlossaryLabels = {
  label: 'Filter terms',
  placeholder: 'Search names and definitions',
  glossary: 'Glossary',
  clear: 'Clear',
  expand: 'Expand all',
  collapse: 'Collapse all',
  terms: { one: '{count} term', other: '{count} terms' },
  matching: '{count} of {total} terms match',
  none: 'No terms match “{query}”',
  hint: 'Try fewer words, or {clear} to see every term.',
  clearFilter: 'clear the filter',
  close: 'Close',
  closeLabel: 'Close definition',
  avoid: 'Avoid:',
  more: 'Read the full glossary',
};

export const dialogLabels: DialogLabels = {
  close: 'Close',
};

export const popoverLabels: PopoverLabels = {
  close: 'Close',
};

export const lightboxLabels: LightboxLabels = {
  enlargeImage: 'Enlarge image',
  enlargeDiagram: 'Enlarge diagram',
  image: 'Image',
  diagram: 'Diagram',
  close: 'Close',
};

export const diagramLabels: DiagramLabels = {
  source: 'Mermaid source',
  diagram: 'Diagram',
  start: 'start',
  end: 'end',
  names: {
    sequenceDiagram: 'Sequence diagram', classDiagram: 'Class diagram', erDiagram: 'Entity relationship diagram',
    gantt: 'Gantt chart', pie: 'Pie chart', journey: 'User journey', gitGraph: 'Git graph', mindmap: 'Mind map',
    timeline: 'Timeline', quadrantChart: 'Quadrant chart', xychart: 'XY chart', sankey: 'Sankey diagram',
    block: 'Block diagram', packet: 'Packet diagram', architecture: 'Architecture diagram', kanban: 'Kanban board',
    requirementDiagram: 'Requirement diagram', radar: 'Radar chart', treemap: 'Treemap', flowchart: 'Flowchart',
    graph: 'Flowchart', stateDiagram: 'State diagram', C4Context: 'C4 diagram', C4Container: 'C4 diagram',
    C4Component: 'C4 diagram', C4Dynamic: 'C4 diagram', C4Deployment: 'C4 diagram',
  },
};

/**
 * A section's labels: the site's where it gives one, English elsewhere. A map
 * of names, such as `diagram.names`, is merged name by name. Anything that is
 * not a label, such as an empty string or a number, is ignored, so a
 * malformed object never blanks a control.
 */
export function resolve<T extends object>(defaults: T, given?: Partial<T> | null): T {
  const labels = { ...defaults };
  if (!given || typeof given !== 'object') return labels;
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    const value: unknown = given[key];
    const fallback: unknown = defaults[key];
    if (typeof value === 'string' ? value !== '' : isPlural(value)) labels[key] = value as T[keyof T];
    else if (typeof fallback === 'object' && !isPlural(fallback) && typeof value === 'object' && value) {
      const names = Object.entries(value).filter(([, name]) => typeof name === 'string' && name !== '');
      labels[key] = { ...fallback, ...Object.fromEntries(names) } as T[keyof T];
    }
  }
  return labels;
}

function isPlural(value: unknown): value is Exclude<Plural, string> {
  return typeof value === 'object' && value !== null && typeof (value as { other?: unknown }).other === 'string';
}

function locale(tag: string | undefined): string {
  try {
    return Intl.getCanonicalLocales(tag || 'en')[0] ?? 'en';
  } catch {
    return 'en';
  }
}

/** A number written with the locale's digits and separators. */
export function formatNumber(value: number, tag?: string): string {
  return new Intl.NumberFormat(locale(tag)).format(value);
}

/**
 * A label with its placeholders filled. A plural label takes the form for
 * `by`, which defaults to `values.count`; numbers are written for the locale.
 * A placeholder without a value stays as written.
 */
export function say(label: Plural, values: Record<string, string | number> = {}, tag?: string, by?: number): string {
  const lang = locale(tag);
  let text: string;
  if (typeof label === 'string') text = label;
  else {
    const amount = by ?? Number(values.count);
    text = (Number.isFinite(amount) ? label[new Intl.PluralRules(lang).select(amount)] : undefined) ?? label.other;
  }
  return text.replace(/\{(\w+)\}/g, (written, name: string) => {
    const value = values[name];
    if (value === undefined) return written;
    return typeof value === 'number' ? formatNumber(value, lang) : value;
  });
}
