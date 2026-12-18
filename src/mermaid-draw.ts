// Draws, in the reader's browser, the Mermaid blocks quire could not draw at
// build time. mermaid-browser.ts loads this module only on a page that holds
// such a block, and this module loads mermaid.js. Until then, and when
// anything fails, the block stays the highlighted code the build wrote.
import type { Mermaid } from 'mermaid';

const pending = '[data-quire-mermaid]';
let loading: Promise<Mermaid> | undefined;
let drawing: Promise<void> = Promise.resolve();
let count = 0;

/** A token's colour as the browser resolves it for the current scheme. */
function tokens(): Record<string, string> {
  const probe = document.createElement('span');
  probe.style.display = 'none';
  document.body.append(probe);
  const read = (name: string) => {
    probe.style.color = `var(--quire-${name})`;
    return getComputedStyle(probe).color;
  };
  const names = ['surface', 'subtle', 'fg', 'muted', 'border-strong', 'accent', 'ok', 'warn', 'danger', 'info', 'neutral', 'warn-soft'];
  const values = Object.fromEntries(names.map((name) => [name, read(name)]));
  probe.remove();
  return values;
}

function dark(): boolean {
  const theme = document.documentElement.dataset.theme;
  return theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Mermaid's base theme, painted from the tokens. */
function themeVariables() {
  const t = tokens();
  const tones = [t.accent, t.ok, t.warn, t.danger, t.info, t.neutral];
  const scale = Object.fromEntries(tones.flatMap((tone, index) => [[`cScale${index}`, tone], [`cScaleLabel${index}`, t.surface]]));
  const pie = Object.fromEntries(tones.map((tone, index) => [`pie${index + 1}`, tone]));
  return {
    darkMode: dark(),
    background: t.surface,
    fontFamily: getComputedStyle(document.body).fontFamily,
    fontSize: '14px',
    primaryColor: t.subtle,
    primaryTextColor: t.fg,
    primaryBorderColor: t['border-strong'],
    secondaryColor: t.subtle,
    tertiaryColor: t.surface,
    lineColor: t.muted,
    textColor: t.fg,
    titleColor: t.fg,
    mainBkg: t.subtle,
    nodeBorder: t['border-strong'],
    clusterBkg: t.surface,
    clusterBorder: t['border-strong'],
    edgeLabelBackground: t.surface,
    noteBkgColor: t['warn-soft'],
    noteTextColor: t.fg,
    noteBorderColor: t.warn,
    actorBkg: t.subtle,
    actorBorder: t['border-strong'],
    actorTextColor: t.fg,
    signalColor: t.muted,
    signalTextColor: t.fg,
    labelTextColor: t.fg,
    pieTitleTextColor: t.fg,
    pieSectionTextColor: t.surface,
    pieLegendTextColor: t.fg,
    pieStrokeColor: t.surface,
    pieOuterStrokeColor: t['border-strong'],
    // Opaque, so a slice's label keeps its contrast in both schemes.
    pieOpacity: '1',
    ...scale,
    ...pie,
  };
}

const remote = /url\(\s*(?!['"]?#)[^)]*\)/gi;
const removed = new Set(['script', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'form', 'input', 'button', 'textarea', 'select', 'a', 'animate', 'animateMotion', 'animateTransform', 'set', 'audio', 'video']);

/**
 * Mermaid's strict mode already sanitises labels. This pass keeps the drawing
 * to itself as well: no scripts, handlers, links or embedded documents, and
 * nothing that names a resource outside the page.
 */
function sanitise(svg: SVGSVGElement) {
  for (const element of [...svg.querySelectorAll('*')]) {
    if (removed.has(element.localName)) {
      element.remove();
      continue;
    }
    if (element.localName === 'style') {
      element.textContent = (element.textContent ?? '').replace(/@import[^;]*;?/gi, '').replace(remote, 'none');
      continue;
    }
    for (const { name, value } of [...element.attributes]) {
      const local = name.replace(/^xlink:/, '');
      if (/^on/i.test(name) || /javascript:/i.test(value)) element.removeAttribute(name);
      else if ((local === 'href' || local === 'src') && !value.startsWith('#')) element.removeAttribute(name);
      else if (remote.test(value)) element.setAttribute(name, value.replace(remote, 'none'));
      remote.lastIndex = 0;
    }
  }
}

async function draw(mermaid: Mermaid, block: HTMLElement) {
  const code = block.querySelector('pre');
  const source = block.dataset.quireSource ?? code?.textContent ?? '';
  if (!source.trim()) return;
  block.dataset.quireSource = source;
  const id = `quire-mermaid-browser-${count++}`;
  let markup: string;
  try {
    ({ svg: markup } = await mermaid.render(id, source));
  } finally {
    // Mermaid draws in a scratch element of its own, which a failure can leave behind.
    document.getElementById(`d${id}`)?.remove();
  }
  const svg = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
  if (!(svg instanceof SVGSVGElement)) throw new Error('mermaid returned no SVG');
  sanitise(svg);
  // Drawn at its own size and shrunk no further than prose.css allows, as at build time.
  const width = Number(svg.getAttribute('viewBox')?.split(/\s+/)[2]);
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.removeAttribute('style');
  if (Number.isFinite(width) && width > 0) svg.style.setProperty('--diagram-width', `${width}px`);
  // An image for assistive technology, named by accTitle or the diagram's kind.
  svg.setAttribute('role', 'img');
  svg.removeAttribute('aria-roledescription');
  if (!svg.getAttribute('aria-labelledby')) {
    svg.setAttribute('aria-label', block.dataset.quireName ?? 'Diagram');
  }
  let figure = block.querySelector<HTMLElement>(':scope > figure.quire-diagram');
  if (!figure) {
    figure = document.createElement('figure');
    figure.className = 'quire-diagram';
    figure.dataset.quireDiagram = block.dataset.quireMermaid;
    figure.dataset.quireDrawn = 'browser';
    block.prepend(figure);
    // The code moves under the drawing, in the same disclosure the build writes.
    if (code && block.dataset.quireSourceShown === 'false') code.hidden = true;
    else if (code) {
      const details = document.createElement('details');
      details.className = 'quire-diagram-source';
      const summary = document.createElement('summary');
      summary.textContent = block.dataset.quireSourceLabel || 'Mermaid source';
      details.append(summary, code);
      figure.append(details);
    }
  }
  const drawn = document.importNode(svg, true);
  const previous = figure.querySelector(':scope > svg');
  if (previous) previous.replaceWith(drawn);
  else figure.prepend(drawn);
}

export function drawAll() {
  const blocks = [...document.querySelectorAll<HTMLElement>(pending)];
  if (!blocks.length) return;
  loading ??= import('mermaid').then((module) => module.default);
  drawing = drawing.then(async () => {
    const mermaid = await loading!;
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base', themeVariables: themeVariables() });
    for (const block of blocks) {
      try {
        await draw(mermaid, block);
      } catch (error) {
        console.warn('quire: this Mermaid block stays code:', error);
      }
    }
  });
}

// Mermaid writes its colours into the SVG, so a new scheme means drawing again.
new MutationObserver(drawAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', drawAll);
