import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import type { AstroIntegration } from 'astro';
import { parseMermaid, renderMermaidSVG } from 'beautiful-mermaid';
import { diagramLabels, resolve, type DiagramLabels, type QuireLabels } from './labels.ts';

export interface MermaidOptions {
  /**
   * Put the diagram's Mermaid source under the drawing, in a closed
   * `<details>`, as a text version to read and copy. Default true.
   */
  source?: boolean;
  /**
   * Draw every mermaid block quire cannot draw at build time in the reader's
   * browser, with mermaid.js, which the site installs. Pages get a small
   * script that loads mermaid.js only where such a block is. Default false.
   */
  browser?: boolean;
  /**
   * The site's text for the diagrams' source disclosure and their names and
   * descriptions, as docs/localization.md describes. Only `labels.diagram` is
   * read.
   */
  labels?: QuireLabels;
}

/** The few mdast fields the unified (remark) plugin reads and writes. */
interface MdastParent {
  type: string;
  lang?: string | null;
  value?: string;
  position?: { start: { line: number } };
  children?: MdastParent[];
}

/** The diagram kinds drawn; any other Mermaid block stays a code block. */
const kinds = [
  { pattern: /^(?:flowchart|graph)\b/, kind: 'flowchart' },
  { pattern: /^stateDiagram(?:-v2)?\b/, kind: 'state' },
] as const;

/** What the renderer writes, and nothing more is let through. */
const elements = new Set(['svg', 'defs', 'marker', 'g', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'path', 'text', 'tspan']);
const attributes = new Set([
  'xmlns', 'viewBox', 'width', 'height', 'x', 'y', 'dx', 'dy', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2',
  'points', 'd', 'transform', 'id', 'class', 'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linejoin',
  'stroke-linecap', 'opacity', 'fill-opacity', 'stroke-opacity', 'font-size', 'font-weight', 'font-style',
  'text-anchor', 'dominant-baseline', 'markerWidth', 'markerHeight', 'refX', 'refY', 'orient', 'marker-start',
  'marker-end', 'text-decoration',
]);
// A paint may name a marker or gradient of the same drawing, never a resource elsewhere.
const unsafeValue = /url\(\s*['"]?\s*(?!#)|javascript:|expression\(|&#|[<>]/i;

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '&#10;');

/** The accessibility statements Mermaid defines, and a front-matter title. */
function accessibility(source: string) {
  let title: string | undefined;
  let description: string | undefined;
  let body = source.replace(/^\s*---\n([\s\S]*?)\n---\s*\n/, (_, front: string) => {
    title = front.match(/^title:\s*(.+)$/m)?.[1].trim().replace(/^(['"])(.*)\1$/, '$2');
    return '';
  });
  body = body.replace(/^\s*accTitle\s*:\s*(.+)$/m, (_, text: string) => {
    title = text.trim();
    return '';
  });
  body = body.replace(/^\s*accDescr\s*\{([\s\S]*?)\}\s*$/m, (_, text: string) => {
    description = text.trim().replace(/\s*\n\s*/g, ' ');
    return '';
  });
  body = body.replace(/^\s*accDescr\s*:\s*(.+)$/m, (_, text: string) => {
    description = text.trim();
    return '';
  });
  // Interaction (`click`) is not drawn, and the renderer would take the line for a node.
  body = body.replace(/^\s*click\s.*$/gm, '');
  return { title, description, body };
}

/** The connections, in the source's order, as a sentence a screen reader can read. */
function describe(body: string, text: DiagramLabels): string {
  const graph = parseMermaid(body);
  const name = (id: string) => {
    const node = graph.nodes.get(id);
    if (node?.shape === 'state-start') return text.start;
    if (node?.shape === 'state-end') return text.end;
    const group = (function find(list: typeof graph.subgraphs): string | undefined {
      for (const entry of list) {
        if (entry.id === id) return entry.label;
        const inner = find(entry.children);
        if (inner) return inner;
      }
    })(graph.subgraphs);
    return node?.label || group || id;
  };
  const arrow = (edge: (typeof graph.edges)[number]) =>
    edge.hasArrowStart && edge.hasArrowEnd ? '↔' : edge.hasArrowStart ? '←' : edge.hasArrowEnd ? '→' : '—';
  return graph.edges.map((edge) => `${name(edge.source)} ${arrow(edge)} ${name(edge.target)}${edge.label ? ` (${edge.label})` : ''}`).join('; ');
}

/**
 * Check the renderer's SVG against the allowlist, drop attributes it does not
 * name, and give its ids the diagram's prefix so two diagrams on one page
 * never share a marker. Returns undefined for an element the allowlist does
 * not name or a value that could reach outside the page, such as a `style`
 * whose fill is a remote `url()`.
 */
function clean(svg: string, prefix: string): { svg: string; width: number } | undefined {
  // The renderer's own stylesheet loads a web font and styles every SVG on the
  // page; prose.css styles diagrams from the tokens instead.
  let body = svg.replace(/<style>[\s\S]*?<\/style>/, '');
  if (/<style|<!--|<!\[CDATA\[|<\?/.test(body)) return undefined;
  const pattern = /^<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/"]+="[^"<>]*")*)\s*(\/?)>$/;
  // Every tag must be one the allowlist names, written in the one form checked here.
  for (const [written] of body.matchAll(/<[^>]*>?/g)) {
    const parts = written.match(pattern);
    if (!parts || !elements.has(parts[2])) return undefined;
  }
  let safe = true;
  body = body.replace(/<[^>]*>/g, (written) => {
    const [, close, name, attrs, self] = written.match(pattern)!;
    if (close) return `</${name}>`;
    const kept: string[] = [];
    for (const [, key, value] of attrs.matchAll(/\s+([^\s=>/]+)="([^"]*)"/g)) {
      if (key === 'style' && name === 'svg') continue;
      if (key.startsWith('data-')) {
        kept.push(` ${key}="${value}"`);
        continue;
      }
      if (!attributes.has(key)) continue;
      if (unsafeValue.test(value.replace(/&quot;|&#39;/g, '"'))) safe = false;
      kept.push(` ${key}="${value}"`);
    }
    return `<${name}${kept.join('')}${self ? ' /' : ''}>`;
  });
  if (!safe) return undefined;
  body = body
    .replace(/(?<=\s)id="([^"]+)"/g, `id="${prefix}-$1"`)
    .replace(/(?<=\s(?:marker-start|marker-end|fill|stroke))="url\(#([^)"]+)\)"/g, `="url(#${prefix}-$1)"`);
  const width = Number(body.match(/<svg[^>]*\bwidth="([\d.]+)"/)?.[1]);
  if (!Number.isFinite(width)) return undefined;
  return { svg: body.trim(), width };
}

/**
 * Draw one Mermaid block as a figure of static SVG, or return undefined when
 * the block is a kind quire does not draw or the renderer refuses it. `index`
 * tells apart identical blocks on one page.
 */
export function renderMermaidFigure(source: string, index = 0, options: MermaidOptions = {}): string | undefined {
  const { title, description, body } = accessibility(source);
  const first = body.split('\n').map((line) => line.trim()).find((line) => line && !line.startsWith('%%')) ?? '';
  const found = kinds.find((entry) => entry.pattern.test(first));
  if (!found) return undefined;
  const labels = resolve(diagramLabels, options.labels?.diagram);
  const { name } = mermaidKind(body, options);
  const id = `quire-mermaid-${createHash('sha256').update(source).digest('hex').slice(0, 8)}-${index}`;
  let drawn: ReturnType<typeof clean>;
  let summary: string;
  try {
    drawn = clean(renderMermaidSVG(body, { transparent: true, padding: 16 }), id);
    summary = description ?? describe(body, labels);
  } catch {
    return undefined;
  }
  if (!drawn) return undefined;
  const svg = drawn.svg.replace(
    /^<svg([^>]*)>/,
    `<svg$1 role="img" aria-labelledby="${id}-title" aria-describedby="${id}-desc" style="--diagram-width:${drawn.width}px"><title id="${id}-title">${escape(title ?? name)}</title><desc id="${id}-desc">${escape(summary)}</desc>`,
  );
  const text =
    options.source === false
      ? ''
      : `<details class="quire-diagram-source" data-pagefind-ignore><summary>${escape(labels.source)}</summary><pre><code>${escape(source.replace(/\n+$/, ''))}</code></pre></details>`;
  // One line: the figure is spliced into Markdown as raw HTML, which a blank line would end.
  return `<figure class="quire-diagram" data-quire-diagram="${found.kind}">${svg.replace(/\n\s*/g, '')}${text}</figure>`;
}

/**
 * The kind of a Mermaid block, from its first word, and what to call it: the
 * name `labels.diagram.names` gives that word, or the English one.
 */
export function mermaidKind(source: string, options: MermaidOptions = {}): { kind: string; name: string } {
  const body = source.replace(/^\s*---\n[\s\S]*?\n---\s*\n/, '');
  const first = body.split('\n').map((line) => line.trim()).find((line) => line && !line.startsWith('%%')) ?? '';
  const word = first.match(/^[A-Za-z0-9]+/)?.[0] ?? '';
  const key = word.replace(/-?(?:beta|v2)$/, '');
  const text = resolve(diagramLabels, options.labels?.diagram);
  const known = Object.hasOwn(text.names, key) ? text.names[key] : undefined;
  return { kind: /^[A-Za-z0-9]+$/.test(key) ? key : 'diagram', name: known ?? text.diagram };
}

/**
 * The opening and closing tags quire puts around a mermaid block it leaves to
 * the reader's browser. The block between them stays the highlighted code the
 * build writes, which is also what a reader without script sees.
 */
export function pendingTags(source: string, options: MermaidOptions = {}): [string, string] {
  const { kind, name } = mermaidKind(source, options);
  // The browser writes the English summary unless told otherwise.
  const label = resolve(diagramLabels, options.labels?.diagram).source;
  const shown =
    options.source === false ? ' data-quire-source-shown="false"' : label !== diagramLabels.source ? ` data-quire-source-label="${escape(label)}"` : '';
  return [`<div class="quire-diagram-pending" data-quire-mermaid="${kind}" data-quire-name="${escape(name)}"${shown}>`, '</div>'];
}

/** Whether `mermaid` can be imported from the site, looking up from its root. */
function installed(root: URL): boolean {
  for (let dir = new URL('./', root); ; dir = new URL('../', dir)) {
    if (existsSync(new URL('node_modules/mermaid/package.json', dir))) return true;
    if (dir.pathname === '/') return false;
  }
}

/**
 * Draw fenced `mermaid` blocks in Markdown and MDX as static SVG at build
 * time: flowcharts and state diagrams. Under Astro's unified (remark)
 * processor, Markdown only; MDX blocks stay code blocks. The page ships no script and fetches
 * nothing. With `browser: true`, every other mermaid block is drawn by
 * mermaid.js in the reader's browser, which the site installs itself; without
 * it such a block stays a code block, and the build warns about it.
 */
export default function mermaid(options: MermaidOptions = {}): AstroIntegration {
  return {
    name: '@d0ssant0s/quire/mermaid',
    hooks: {
      'astro:config:setup': ({ config, logger, injectScript }) => {
        const processor = config.markdown.processor as
          | { name?: string; options?: { mdastPlugins?: unknown[]; remarkPlugins?: unknown[] } }
          | undefined;
        const mdastPlugins = processor?.name === 'satteri' ? processor.options?.mdastPlugins : undefined;
        const remarkPlugins = processor?.name === 'unified' ? processor.options?.remarkPlugins : undefined;
        if (!Array.isArray(mdastPlugins) && !Array.isArray(remarkPlugins)) {
          logger.warn(`Mermaid diagrams need Astro's Sätteri or unified Markdown processor, not ${processor?.name ?? 'none'}; fenced mermaid blocks stay code blocks.`);
          return;
        }
        if (options.browser) {
          if (!installed(config.root)) {
            throw new Error('mermaid({ browser: true }) draws diagrams with mermaid.js, which the site installs itself: npm install mermaid@^12.4.1');
          }
          injectScript('page', "import '@d0ssant0s/quire/mermaid/browser';");
        }
        // What becomes of one block: a drawing, a placeholder the browser draws, or a code block and a warning.
        const place = (source: string, index: number, where: string): { figure: string } | { pending: [string, string] } | undefined => {
          const figure = renderMermaidFigure(source, index, options);
          if (figure) return { figure };
          if (options.browser) return { pending: pendingTags(source, options) };
          logger.warn(`${where}: quire draws only flowcharts and state diagrams that use no outside resources at build time; this mermaid block stays a code block. mermaid({ browser: true }) draws it in the reader's browser.`);
          return undefined;
        };

        mdastPlugins?.push(() => {
          let index = 0;
          return {
            name: 'quire-mermaid',
            options: { position: true },
            code(node: { lang?: string | null; value: string; position?: { start: { line: number } } }, ctx: { fileURL?: URL; replaceNode: (node: unknown, content: unknown[]) => void }) {
              if (node.lang !== 'mermaid') return undefined;
              const where = ctx.fileURL ? `${ctx.fileURL.pathname}:${node.position?.start.line ?? '?'}` : 'a Markdown file';
              const placed = place(node.value, index++, where);
              if (placed && 'figure' in placed) return { raw: placed.figure, mdxExpressions: false };
              if (placed) {
                const [open, close] = placed.pending;
                ctx.replaceNode(node, [{ raw: open, mdxExpressions: false }, node, { raw: close, mdxExpressions: false }]);
              }
              return undefined;
            },
          };
        });

        remarkPlugins?.push(() => (tree: MdastParent, file: { path?: string; extname?: string }) => {
          // MDX compiles no raw HTML, so its mermaid blocks stay code blocks under this processor.
          const mdx = file.extname === '.mdx' || file.path?.endsWith('.mdx');
          let index = 0;
          const walk = (parent: MdastParent) => {
            const children = parent.children;
            if (!children) return;
            for (let i = 0; i < children.length; i++) {
              const node = children[i];
              if (node.type !== 'code' || node.lang !== 'mermaid') {
                walk(node);
                continue;
              }
              const where = `${file.path ?? 'a Markdown file'}:${node.position?.start.line ?? '?'}`;
              if (mdx) {
                logger.warn(`${where}: under the unified processor quire draws no mermaid block in MDX; it stays a code block.`);
                continue;
              }
              const placed = place(node.value ?? '', index++, where);
              if (placed && 'figure' in placed) children[i] = { type: 'html', value: placed.figure };
              else if (placed) {
                const [open, close] = placed.pending;
                children.splice(i, 1, { type: 'html', value: open }, node, { type: 'html', value: close });
                i += 2;
              }
            }
          };
          walk(tree);
        });
      },
    },
  };
}
