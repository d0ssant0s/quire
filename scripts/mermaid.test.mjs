// The Mermaid figure quire draws at build time: what it draws, what it leaves
// as code, the text a screen reader gets, and the SVG it lets through.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderMermaidFigure } from '../src/mermaid.ts';

const flowchart = `flowchart LR
  accTitle: Publishing
  accDescr: A change is reviewed, then published.
  write[Write] --> review{Review?}
  review -- yes --> publish[Publish]`;

const tags = (html) => html.match(/<[^>]+>/g);
const svgOf = (html) => html.match(/<svg[\s\S]*<\/svg>/)[0];

const state = `stateDiagram-v2
  [*] --> Draft
  Draft --> Review: submit
  Review --> [*]`;

test('a flowchart becomes a figure of static SVG with its title and description', () => {
  const html = renderMermaidFigure(flowchart);
  assert.match(html, /^<figure class="quire-diagram" data-quire-diagram="flowchart"><svg /);
  assert.match(html, /<svg [^>]*role="img" aria-labelledby="(quire-mermaid-[\w-]+)-title" aria-describedby="\1-desc"/);
  assert.match(html, /<title id="quire-mermaid-[\w-]+-title">Publishing<\/title>/);
  assert.match(html, /<desc id="quire-mermaid-[\w-]+-desc">A change is reviewed, then published.<\/desc>/);
  assert.match(html, /style="--diagram-width:[\d.]+px"/);
  // The accessibility statements are read, not drawn as nodes.
  assert.doesNotMatch(html, /data-id="accTitle"|data-id="accDescr"/);
  // One line, so Markdown keeps it as one HTML block.
  assert.doesNotMatch(html, /\n/);
});

test('a state diagram without accDescr is described by its transitions', () => {
  const html = renderMermaidFigure(state);
  assert.match(html, /data-quire-diagram="state"/);
  assert.match(html, /<title [^>]*>State diagram<\/title>/);
  assert.match(html, /<desc [^>]*>start → Draft; Draft → Review \(submit\); Review → end<\/desc>/);
});

test('the Mermaid source follows as text unless turned off', () => {
  const html = renderMermaidFigure(state);
  assert.match(html, /<details class="quire-diagram-source" data-pagefind-ignore><summary>Mermaid source<\/summary><pre><code>stateDiagram-v2&#10;  \[\*\] --&gt; Draft/);
  assert.doesNotMatch(renderMermaidFigure(state, 0, { source: false }), /<details/);
});

test('other Mermaid kinds and broken input are left as code', () => {
  assert.equal(renderMermaidFigure('pie title Pets\n  "Dogs" : 3'), undefined);
  assert.equal(renderMermaidFigure('sequenceDiagram\n  A->>B: hi'), undefined);
  assert.equal(renderMermaidFigure(''), undefined);
});

test('labels are text, never markup', () => {
  const html = renderMermaidFigure(`flowchart LR
  A["<script>alert(1)</script>"] --> B["<img src=x onerror=alert(1)>"]
  B --> C["x&quot; onload=&quot;alert(1)"]`);
  assert.ok(html);
  for (const tag of tags(html)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, `""`), /^<\/?(?:script|img|foreignObject|a|iframe|style)\b|\son[a-z]+=/i, tag);
  }
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('a diagram that reaches outside the page is not drawn', () => {
  for (const line of [
    'style A fill:url(https://example.com/x.svg#p)',
    'style A fill:&#117;rl(https://example.com/x)',
    'linkStyle 0 stroke:url(https://example.com/l)',
    'classDef bad color:url(https://example.com/c)\n  class B bad',
  ]) {
    assert.equal(renderMermaidFigure(`flowchart LR\n  A --> B\n  ${line}`), undefined, line);
  }
  // A colour of its own is kept, as written.
  assert.match(renderMermaidFigure('flowchart LR\n  A --> B\n  style A fill:#fde68a'), /fill="#fde68a"/);
});

test('click lines are dropped, and the SVG loads nothing', () => {
  const html = renderMermaidFigure('flowchart LR\n  A --> B\n  click A "javascript:alert(1)"');
  assert.doesNotMatch(svgOf(html), /javascript:|data-id="click"|href/);
  assert.doesNotMatch(svgOf(html), /<style|@import|https?:\/\/(?!www\.w3\.org\/2000\/svg")/);
});

test('ids differ between diagrams, and between two copies of one diagram', () => {
  const ids = (html) => [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  const first = ids(renderMermaidFigure(state, 0));
  const copy = ids(renderMermaidFigure(state, 1));
  const other = ids(renderMermaidFigure(flowchart, 0));
  assert.ok(first.length > 2);
  for (const id of first) {
    assert.ok(!copy.includes(id) && !other.includes(id), id);
  }
  // Every reference names a marker of the same diagram.
  const html = renderMermaidFigure(state, 0);
  for (const [, ref] of html.matchAll(/url\(#([^)]+)\)/g)) assert.ok(first.includes(ref), ref);
});

test('a block left to the browser is named by its kind and keeps its code', async () => {
  const { mermaidKind, pendingTags } = await import('../src/mermaid.ts');
  assert.deepEqual(mermaidKind('sequenceDiagram\n  A->>B: hi'), { kind: 'sequenceDiagram', name: 'Sequence diagram' });
  assert.deepEqual(mermaidKind('---\ntitle: X\n---\nxychart-beta\n  bar [1]'), { kind: 'xychart', name: 'XY chart' });
  assert.deepEqual(mermaidKind('%% note\npie\n "a": 1'), { kind: 'pie', name: 'Pie chart' });
  assert.deepEqual(mermaidKind('"><script>\n'), { kind: 'diagram', name: 'Diagram' });
  assert.deepEqual(pendingTags('gantt\n  title T'), ['<div class="quire-diagram-pending" data-quire-mermaid="gantt" data-quire-name="Gantt chart">', '</div>']);
  assert.match(pendingTags('pie', { source: false })[0], / data-quire-source-shown="false">$/);
});
