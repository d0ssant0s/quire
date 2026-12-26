// Check quire the way a site gets it: packed, installed into a throwaway site's
// node_modules, and built by Astro. quire exports TypeScript source, and Node
// does not strip types inside node_modules, so Astro loads quire through a Vite
// module runner that is closed once the config has loaded. The workspace
// example resolves quire outside node_modules and never meets that runner, so
// only this check can catch a hook that imports lazily.
//
// The sites: with `quire({ vue: true })` and a hydrated Search.vue, both with
// an endpoint and wrapped by a site component that passes a `pagefindSource`,
// site components that wrap Dialog, Popover and Tooltip, and Lightbox around an
// image and a diagram drawn at build time. These must build and ship the islands.
// With `quire()` and no components, whose
// pages must ship no script at all; with `quire()` and `mermaid()`, whose
// Markdown page must have its diagram drawn as SVG and ship no script; with
// `mermaid({ browser: true })`; and a documentation site with the whole page
// shell, the reading components and translated labels, and an MDX page, whose
// diagram Sätteri draws and the unified processor leaves as code with a warning. The mermaid sites also build on unified.
// One more site, with vue and the page shell, takes the lowest Astro that
// quire's astro peer range admits, and must build and pass `astro check`.
//
// The install takes packages from the local npm cache and reaches the registry
// only for those the cache lacks.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const { dependencies } = JSON.parse(readFileSync(join(root, 'examples/basic/package.json'), 'utf8'));
const astro = dependencies.astro;
const tailwindcss = dependencies.tailwindcss;
const mermaidVersion = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).devDependencies.mermaid;
// The unified processor a site may choose over Sätteri, and the MDX
// integration, at releases inside the astro version's peer ranges. Neither
// moves in step with astro's own version, so each is pinned here.
const markdownRemark = '7.4.0';
const mdxVersion = '8.2.0';

// The lowest version a peer range admits, for the forms quire declares: ^x.y.z,
// ~x.y.z, >=x.y.z or x.y.z. Anything else stops the check rather than guess.
function lowest(range) {
  const match = /^\s*(?:\^|~|>=)?\s*(\d+\.\d+\.\d+)\s*$/.exec(range);
  if (!match) throw new Error(`check-install: cannot read the lowest version of the peer range "${range}"`);
  return match[1];
}
const rootPackage = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const astroFloor = lowest(rootPackage.peerDependencies.astro);

const npm = process.env.npm_execpath ? [process.execPath, process.env.npm_execpath] : ['npm'];
function run(cwd, command, args, what) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', env: { ...process.env, CI: '1', ASTRO_TELEMETRY_DISABLED: '1' } });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  return { ok: result.status === 0, output, what };
}
const runNpm = (cwd, args, what) => run(cwd, npm[0], [...npm.slice(1), ...args], what);

const work = mkdtempSync(join(tmpdir(), 'quire-install-'));
const problems = [];
const fail = (message, output = '') => problems.push(output ? `${message}\n${output.trim().split('\n').slice(-25).join('\n')}` : message);

try {
  const packed = runNpm(root, ['pack', '--silent', '--pack-destination', work], 'npm pack');
  if (!packed.ok) throw new Error(`npm pack failed\n${packed.output}`);
  const tarball = join(work, packed.output.trim().split('\n').pop());

  const site = (name, { config, imports = '', page, files = {}, extra = {}, astroVersion = astro }) => {
    const dir = join(work, name);
    mkdirSync(join(dir, 'src/pages'), { recursive: true });
    mkdirSync(join(dir, 'src/styles'), { recursive: true });
    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ name, private: true, type: 'module', dependencies: { '@d0ssant0s/quire': `file:${tarball}`, astro: astroVersion, tailwindcss, ...extra } }),
    );
    writeFileSync(join(dir, 'astro.config.mjs'), `import { defineConfig } from 'astro/config';\nimport quire from '@d0ssant0s/quire';\n${imports}export default defineConfig({ integrations: [${config}] });\n`);
    writeFileSync(join(dir, 'src/styles/site.css'), "@import 'tailwindcss';\n@import '@d0ssant0s/quire/theme.css';\n");
    writeFileSync(join(dir, 'src/pages/index.astro'), page);
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(join(dir, path, '..'), { recursive: true });
      writeFileSync(join(dir, path), content);
    }
    return dir;
  };

  const withVue = site('with-vue', {
    config: 'quire({ vue: true })',
    page: `---
import '../styles/site.css';
import Search from '@d0ssant0s/quire/vue/Search.vue';
import Indexed from '../components/Indexed.vue';
import Confirm from '../components/Confirm.vue';
import Related from '../components/Related.vue';
import Hint from '../components/Hint.vue';
import Lightbox from '@d0ssant0s/quire/components/Lightbox.astro';
import { renderMermaidFigure } from '@d0ssant0s/quire/mermaid';
const flow = renderMermaidFigure('flowchart LR\\n  accTitle: Flux\\n  a --> b');
---
<html lang="en"><head><title>vue</title></head><body><Search client:load endpoint="/api/search" /><Indexed client:load /><Confirm client:load /><Related client:load /><Hint client:load />
<Lightbox labels={{ lightbox: { enlargeImage: 'Agrandir' } }}><figure><img src="/plan.png" alt="Plan" /><figcaption>Le plan</figcaption></figure></Lightbox>
<Lightbox><Fragment set:html={flow} /></Lightbox></body></html>
`,
    // The wrapper a site writes to give Search a function, which an Astro page cannot pass.
    files: {
      'src/components/Indexed.vue': `<script setup lang="ts">
import Search from '@d0ssant0s/quire/vue/Search.vue';
import { pagefindSource } from '@d0ssant0s/quire/search';
const source = pagefindSource('/pagefind/', { filter: 'kind' });
</script>
<template><Search :source="source" /></template>
`,
      'src/components/Related.vue': `<script setup lang="ts">
import Popover from '@d0ssant0s/quire/vue/Popover.vue';
</script>
<template>
  <Popover label="More pages" :labels="{ popover: { close: 'Fermer' } }">
    <template #trigger><button type="button">Related pages</button></template>
    <a href="/">Home</a>
  </Popover>
</template>
`,
      // A site component with quire's Dialog, its trigger and its actions.
      'src/components/Confirm.vue': `<script setup lang="ts">
import Dialog from '@d0ssant0s/quire/vue/Dialog.vue';
</script>
<template>
  <Dialog title="Confirm" :labels="{ dialog: { close: 'Fermer' } }">
    <template #trigger><button type="button">Confirm</button></template>
    <p>Sure?</p>
    <template #actions="{ close }"><button type="button" @click="close">OK</button></template>
  </Dialog>
</template>
`,
      // A site component with quire's Tooltip around a button that already has a description.
      'src/components/Hint.vue': `<script setup lang="ts">
import Tooltip from '@d0ssant0s/quire/vue/Tooltip.vue';
</script>
<template>
  <Tooltip text="Copie la commande.">
    <button type="button" aria-describedby="hint-note">Copier</button>
  </Tooltip>
  <span id="hint-note">Note</span>
</template>
`,
    },
  });
  const withoutVue = site('without-vue', {
    config: 'quire()',
    page: `---
import '../styles/site.css';
---
<html lang="en"><head><title>plain</title></head><body><h1 class="text-xl">No components</h1></body></html>
`,
  });

  const withMermaid = site('with-mermaid', {
    config: 'quire(), mermaid()',
    imports: "import mermaid from '@d0ssant0s/quire/mermaid';\n",
    extra: { '@astrojs/markdown-remark': markdownRemark },
    page: `---
import '../styles/site.css';
---
<html lang="en"><head><title>home</title></head><body><a href="/diagram/">Diagram</a></body></html>
`,
    files: {
      'src/layouts/Doc.astro': `---
import '../styles/site.css';
---
<html lang="en"><head><title>diagram</title></head><body><article class="quire-prose"><slot /></article></body></html>
`,
      'src/pages/diagram.md': `---
layout: ../layouts/Doc.astro
---

\`\`\`mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> [*]
\`\`\`

\`\`\`js
const kept = true;
\`\`\`
`,
    },
  });

  const mermaidPage = `---
layout: ../layouts/Doc.astro
---

\`\`\`mermaid
sequenceDiagram
  A->>B: hello
\`\`\`
`;
  const layout = `---
import '../styles/site.css';
---
<html lang="en"><head><title>diagram</title></head><body><article class="quire-prose"><slot /></article></body></html>
`;
  const withBrowser = site('with-mermaid-browser', {
    config: 'quire(), mermaid({ browser: true })',
    imports: "import mermaid from '@d0ssant0s/quire/mermaid';\n",
    extra: { mermaid: mermaidVersion, '@astrojs/markdown-remark': markdownRemark },
    page: `<html lang="en"><head><title>home</title></head><body></body></html>\n`,
    files: { 'src/layouts/Doc.astro': layout, 'src/pages/diagram.md': mermaidPage },
  });
  // The same option where the site has not installed mermaid must stop the build with the fix.
  writeFileSync(
    join(withMermaid, 'astro.browser.config.mjs'),
    "import { defineConfig } from 'astro/config';\nimport quire from '@d0ssant0s/quire';\nimport mermaid from '@d0ssant0s/quire/mermaid';\nexport default defineConfig({ integrations: [quire(), mermaid({ browser: true })] });\n",
  );

  // The same sites on the unified processor: chosen outright, and folded in by Astro from legacy remark plugins.
  writeFileSync(
    join(withMermaid, 'astro.unified.config.mjs'),
    "import { defineConfig } from 'astro/config';\nimport { unified } from '@astrojs/markdown-remark';\nimport quire from '@d0ssant0s/quire';\nimport mermaid from '@d0ssant0s/quire/mermaid';\nexport default defineConfig({ integrations: [quire(), mermaid()], markdown: { processor: unified() } });\n",
  );
  writeFileSync(
    join(withBrowser, 'astro.unified.config.mjs'),
    "import { defineConfig } from 'astro/config';\nimport quire from '@d0ssant0s/quire';\nimport mermaid from '@d0ssant0s/quire/mermaid';\nexport default defineConfig({ integrations: [quire(), mermaid({ browser: true })], markdown: { remarkPlugins: [() => () => {}] } });\n",
  );

  // A documentation site as the README sets one up: the whole page shell in a
  // layout, with a labels object, navigation and contents from the page's
  // headings, copy controls, the reading components with navTrail and
  // navNeighbours imported by their .ts path, and an MDX page with a diagram,
  // which Sätteri draws and unified leaves as code; and a page with the section
  // bar and the section panel.
  const docsShell = site('docs-shell', {
    config: 'quire(), mermaid(), mdx()',
    imports: "import mdx from '@astrojs/mdx';\nimport mermaid from '@d0ssant0s/quire/mermaid';\n",
    extra: { '@astrojs/mdx': mdxVersion, '@astrojs/markdown-remark': markdownRemark },
    page: `---
import Docs from '../layouts/Docs.astro';
---
<Docs frontmatter={{ title: 'Home' }} headings={[]}><p>Start with the <a href="/guide/start/">guide</a>.</p></Docs>
`,
    files: {
      'src/layouts/Docs.astro': `---
import type { MarkdownHeading } from 'astro';
import type { NavItem, QuireLabels } from '@d0ssant0s/quire';
import ArticleControls from '@d0ssant0s/quire/components/ArticleControls.astro';
import Contents from '@d0ssant0s/quire/components/Contents.astro';
import Header from '@d0ssant0s/quire/components/Header.astro';
import NarrowContents from '@d0ssant0s/quire/components/NarrowContents.astro';
import Page from '@d0ssant0s/quire/components/Page.astro';
import Breadcrumbs from '@d0ssant0s/quire/components/Breadcrumbs.astro';
import Callout from '@d0ssant0s/quire/components/Callout.astro';
import PageNav from '@d0ssant0s/quire/components/PageNav.astro';
import Sidebar from '@d0ssant0s/quire/components/Sidebar.astro';
import TabItem from '@d0ssant0s/quire/components/TabItem.astro';
import Tabs from '@d0ssant0s/quire/components/Tabs.astro';
import ThemeScript from '@d0ssant0s/quire/components/ThemeScript.astro';
import { navNeighbours, navTrail } from '@d0ssant0s/quire/components/reading.ts';
import '../styles/site.css';

interface Props { frontmatter: { title: string }; headings: MarkdownHeading[] }
const { frontmatter, headings } = Astro.props;
const sections: NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Guide', items: [{ label: 'Start', href: '/guide/start/' }] },
];
const de: QuireLabels = { locale: 'de', shell: { skip: 'Zum Inhalt springen' } };
---
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>{frontmatter.title}</title>
    <ThemeScript />
  </head>
  <body class="bg-bg text-fg">
    <Page>
      <Header slot="header" menu labels={de}><a href="/" data-quire-brand>Shell docs</a></Header>
      <a slot="brand" href="/">Shell docs</a>
      <Sidebar slot="sidebar" items={sections} current={Astro.url.pathname} />
      <Breadcrumbs items={navTrail(sections, Astro.url.pathname)} />
      <h1>{frontmatter.title}</h1>
      <NarrowContents headings={headings} />
      <article class="quire-prose">
        <slot />
        <Callout type="tip" title="Kept">A callout from node_modules.</Callout>
        <Tabs label="Package manager">
          <TabItem label="npm">npm install</TabItem>
          <TabItem label="pnpm">pnpm add</TabItem>
        </Tabs>
      </article>
      <PageNav {...navNeighbours(sections, Astro.url.pathname)} previousText="Zurück" />
      {headings.length > 0 && <Contents slot="rail" headings={headings} tree />}
    </Page>
    <ArticleControls />
  </body>
</html>
`,
      // The section bar and the section panel, from the same kind of tree.
      'src/pages/sections.astro': `---
import type { NavItem } from '@d0ssant0s/quire';
import Header from '@d0ssant0s/quire/components/Header.astro';
import Page from '@d0ssant0s/quire/components/Page.astro';
import SectionBar from '@d0ssant0s/quire/components/SectionBar.astro';
import Sidebar from '@d0ssant0s/quire/components/Sidebar.astro';
import '../styles/site.css';

const sections: NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Guide', items: [{ label: 'Sections', href: '/sections/' }] },
];
const current = Astro.url.pathname;
---
<html lang="en">
  <body>
    <Page>
      <Header slot="header" menu><a href="/" data-quire-brand>Shell docs</a></Header>
      <a slot="brand" href="/">Shell docs</a>
      <SectionBar slot="section-bar" items={sections} current={current} />
      <Sidebar slot="sidebar" items={sections} current={current} section />
      <h1>Sections</h1>
    </Page>
  </body>
</html>
`,
      'src/pages/guide/start.mdx': `---
layout: ../../layouts/Docs.astro
title: Start
---

export const steps = 2;

## Install

Install it in {steps} steps.

## Flow

\`\`\`mermaid
flowchart LR
  Write --> Build
\`\`\`

### Code

\`\`\`js
const kept = true;
\`\`\`
`,
    },
  });
  writeFileSync(
    join(docsShell, 'astro.unified.config.mjs'),
    "import { defineConfig } from 'astro/config';\nimport mdx from '@astrojs/mdx';\nimport { unified } from '@astrojs/markdown-remark';\nimport quire from '@d0ssant0s/quire';\nimport mermaid from '@d0ssant0s/quire/mermaid';\nexport default defineConfig({ integrations: [quire(), mermaid(), mdx()], markdown: { processor: unified() } });\n",
  );

  // The lowest Astro of the peer range, with vue, the page shell, the reading
  // components and the public types, type-checked as well as built. MDX is left
  // out: @astrojs/mdx asks for a later Astro than the floor may be.
  const floor = site('astro-floor', {
    config: 'quire({ vue: true })',
    astroVersion: astroFloor,
    extra: { '@astrojs/check': rootPackage.devDependencies['@astrojs/check'], typescript: rootPackage.devDependencies.typescript },
    page: `---
import type { NavItem, QuireLabels } from '@d0ssant0s/quire';
import Callout from '@d0ssant0s/quire/components/Callout.astro';
import Header from '@d0ssant0s/quire/components/Header.astro';
import Page from '@d0ssant0s/quire/components/Page.astro';
import PageNav from '@d0ssant0s/quire/components/PageNav.astro';
import Sidebar from '@d0ssant0s/quire/components/Sidebar.astro';
import TabItem from '@d0ssant0s/quire/components/TabItem.astro';
import Tabs from '@d0ssant0s/quire/components/Tabs.astro';
import ThemeScript from '@d0ssant0s/quire/components/ThemeScript.astro';
import { navNeighbours } from '@d0ssant0s/quire/components/reading.ts';
import Search from '@d0ssant0s/quire/vue/Search.vue';
import '../styles/site.css';

const sections: NavItem[] = [{ label: 'Home', href: '/' }, { label: 'Next', href: '/next/' }];
const labels: QuireLabels = { locale: 'en' };
---
<html lang="en">
  <head><meta charset="utf-8" /><title>floor</title><ThemeScript /></head>
  <body>
    <Page>
      <Header slot="header" menu labels={labels}><a href="/" data-quire-brand>Floor</a></Header>
      <Sidebar slot="sidebar" items={sections} current={Astro.url.pathname} />
      <article class="quire-prose">
        <Callout type="note" title="Floor">Built on the lowest Astro.</Callout>
        <Tabs label="Package manager"><TabItem label="npm">npm install</TabItem><TabItem label="pnpm">pnpm add</TabItem></Tabs>
      </article>
      <Search client:load endpoint="/api/search" />
      <PageNav {...navNeighbours(sections, Astro.url.pathname)} />
    </Page>
  </body>
</html>
`,
    files: { 'tsconfig.json': JSON.stringify({ extends: 'astro/tsconfigs/strict', include: ['.astro/types.d.ts', '**/*'], exclude: ['dist'] }) },
  });

  for (const dir of [withVue, withoutVue, withMermaid, withBrowser, docsShell, floor]) {
    const installed = runNpm(dir, ['install', '--prefer-offline', '--no-audit', '--no-fund'], 'npm install');
    if (!installed.ok) throw new Error(`npm install failed in ${dir}\n${installed.output}`);
    if (!existsSync(join(dir, 'node_modules/@d0ssant0s/quire/src/index.ts'))) throw new Error(`quire is not under node_modules in ${dir}`);
  }

  const build = (dir, ...args) => run(dir, process.execPath, [join(dir, 'node_modules/astro/bin/astro.mjs'), 'build', ...args], 'astro build');
  const files = (dir, suffix) => {
    const found = [];
    const walk = (path) => {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        if (entry.isDirectory()) walk(join(path, entry.name));
        else if (entry.name.endsWith(suffix)) found.push(join(path, entry.name));
      }
    };
    if (existsSync(join(dir, 'dist'))) walk(join(dir, 'dist'));
    return found;
  };

  const vue = build(withVue);
  if (!vue.ok) fail('quire({ vue: true }) installed from node_modules: astro build failed', vue.output);
  else {
    const html = readFileSync(join(withVue, 'dist/index.html'), 'utf8');
    if (!html.includes('<astro-island')) fail('quire({ vue: true }): the page has no hydrated Search island');
    if (!html.includes('component-url="/_astro/Indexed.')) fail('quire({ vue: true }): the page has no island for the site component that passes a pagefindSource');
    if (!html.includes('component-url="/_astro/Confirm.')) fail('quire({ vue: true }): the page has no island for the site component that wraps Dialog');
    if (!/<button type="button" aria-haspopup="dialog"[^>]*>Confirm<\/button>/.test(html)) fail('quire({ vue: true }): Dialog did not render its trigger', html.slice(html.indexOf('<body')));
    if (!html.includes('component-url="/_astro/Related.')) fail('quire({ vue: true }): the page has no island for the site component that wraps Popover');
    if (!/<button [^>]*aria-expanded="false"[^>]*>Related pages<\/button>/.test(html)) fail('quire({ vue: true }): Popover did not render its collapsed trigger');
    if (!html.includes('component-url="/_astro/Hint.')) fail('quire({ vue: true }): the page has no island for the site component that wraps Tooltip');
    const hint = /<button aria-describedby="hint-note (quire-tooltip-[^"]+)"[^>]*>Copier<\/button><span id="([^"]+)" hidden>Copie la commande\.<\/span>/.exec(html);
    if (!hint || hint[1] !== hint[2]) fail('quire({ vue: true }): Tooltip did not add its hint to the control\'s own description', html.slice(html.indexOf('<body')));
    if ((html.match(/component-url="\/_astro\/LightboxView\./g) ?? []).length !== 2) fail('quire({ vue: true }): the page has no island for each Lightbox');
    if (!/<div data-quire-lightbox><figure><img src="\/plan\.png" alt="Plan"><figcaption>Le plan<\/figcaption><\/figure>/.test(html)) fail('quire({ vue: true }): Lightbox did not keep the image figure as static markup', html.slice(html.indexOf('<body')));
    if (!/<div data-quire-lightbox><figure class="quire-diagram"[^>]*><svg[^>]*role="img"/.test(html)) fail('quire({ vue: true }): Lightbox did not keep the diagram drawn at build time');
    if (files(withVue, '.js').length === 0) fail('quire({ vue: true }): the build emitted no script for the island');
  }

  const plain = build(withoutVue);
  if (!plain.ok) fail('quire() installed from node_modules: astro build failed', plain.output);
  else {
    const html = readFileSync(join(withoutVue, 'dist/index.html'), 'utf8');
    if (html.includes('<astro-island') || /<script/.test(html)) fail('quire() without vue: the page ships a script');
    const scripts = files(withoutVue, '.js');
    if (scripts.length > 0) fail(`quire() without vue: the build emitted script files: ${scripts.join(', ')}`);
  }

  const diagrams = build(withMermaid);
  if (!diagrams.ok) fail('quire() with mermaid() installed from node_modules: astro build failed', diagrams.output);
  else {
    const html = readFileSync(join(withMermaid, 'dist/diagram/index.html'), 'utf8');
    if (!/<figure class="quire-diagram" data-quire-diagram="state"><svg /.test(html)) fail('mermaid(): the mermaid block was not drawn as SVG');
    if (!html.includes('data-language="js"')) fail('mermaid(): the js block is no longer highlighted code');
    if (/<script/.test(html) || files(withMermaid, '.js').length > 0) fail('mermaid(): the diagram page ships a script');
  }

  const missing = build(withMermaid, '--config', 'astro.browser.config.mjs');
  if (missing.ok) fail('mermaid({ browser: true }) without mermaid installed: the build did not stop');
  else if (!missing.output.includes('npm install mermaid@')) fail('mermaid({ browser: true }) without mermaid installed: the build stopped without saying what to install', missing.output);

  const browserBuild = build(withBrowser);
  if (!browserBuild.ok) fail('mermaid({ browser: true }) installed from node_modules: astro build failed', browserBuild.output);
  else {
    const html = readFileSync(join(withBrowser, 'dist/diagram/index.html'), 'utf8');
    if (!html.includes('<div class="quire-diagram-pending" data-quire-mermaid="sequenceDiagram"')) fail('mermaid({ browser: true }): the sequence diagram is not marked for the browser');
    if (!/<script type="module" src="\/_astro\/page\./.test(html)) fail('mermaid({ browser: true }): the page has no script to draw it');
    if (!files(withBrowser, '.js').some((file) => /mermaid\.core\./.test(file))) fail('mermaid({ browser: true }): the build emitted no mermaid.js chunk');
  }

  const unifiedBuild = build(withMermaid, '--config', 'astro.unified.config.mjs');
  if (!unifiedBuild.ok) fail('mermaid() on the unified processor: astro build failed', unifiedBuild.output);
  else {
    const html = readFileSync(join(withMermaid, 'dist/diagram/index.html'), 'utf8');
    if (!/<figure class="quire-diagram" data-quire-diagram="state"><svg /.test(html)) fail('mermaid() on the unified processor: the mermaid block was not drawn as SVG');
    if (!html.includes('data-language="js"')) fail('mermaid() on the unified processor: the js block is no longer highlighted code');
  }

  const unifiedBrowser = build(withBrowser, '--config', 'astro.unified.config.mjs');
  if (!unifiedBrowser.ok) fail('mermaid({ browser: true }) with legacy remark plugins: astro build failed', unifiedBrowser.output);
  else {
    const html = readFileSync(join(withBrowser, 'dist/diagram/index.html'), 'utf8');
    if (!/<div class="quire-diagram-pending" data-quire-mermaid="sequenceDiagram"[^>]*>\s*<pre[^>]*data-language="mermaid"/.test(html)) fail('mermaid({ browser: true }) with legacy remark plugins: the sequence diagram is not a code block marked for the browser', html.slice(html.indexOf('<article'), html.indexOf('</article>')));
  }

  const article = (html) => html.slice(html.indexOf('<article'), html.indexOf('</article>'));
  const shellBuild = build(docsShell);
  if (!shellBuild.ok) fail('the page shell with MDX and mermaid() installed from node_modules: astro build failed', shellBuild.output);
  else {
    const html = readFileSync(join(docsShell, 'dist/guide/start/index.html'), 'utf8');
    const head = html.slice(0, html.indexOf('</head>'));
    const shell = [
      ['ThemeScript restores the theme in <head>', head.includes('<script>') && head.includes('localStorage')],
      ['the header starts with a skip link to <main>', html.includes('href="#quire-main"') && html.includes('id="quire-main"')],
      ['Page lays out the grid', html.includes('data-quire-shell')],
      ['the brand slot heads the sidebar', html.includes('data-quire-sidebar-brand')],
      ['the sidebar marks the current page', /<a href="\/guide\/start\/"[^>]*aria-current="page"/.test(html)],
      ['the rail lists the headings', html.includes('data-quire-rail') && html.includes('href="#flow"') && html.includes('href="#code"')],
      ['the narrow contents are present', html.includes('data-quire-narrow-contents')],
      ['ArticleControls adds its status region', html.includes('data-quire-copy-status')],
      ['the MDX expression renders', html.includes('Install it in 2 steps.')],
      ['the labels object translates the skip link', html.includes('Zum Inhalt springen')],
      ['Breadcrumbs follows navTrail to the current page', html.includes('quire-breadcrumbs') && /<span aria-current="page">Start<\/span>/.test(html)],
      ['Callout renders its kind and title', html.includes('data-type="tip"') && html.includes('quire-callout-title') && html.includes('Kept')],
      ['Tabs builds a named tab row with both tabs', html.includes('role="tablist" aria-label="Package manager"') && (html.match(/role="tab"/g) ?? []).length === 2],
      ['PageNav links to the previous page with its own text', /<a href="\/"[^>]*rel="prev"/.test(html) && html.includes('Zurück')],
    ];
    for (const [what, ok] of shell) if (!ok) fail(`the page shell installed from node_modules: ${what} is missing`);
    const sections = readFileSync(join(docsShell, 'dist/sections/index.html'), 'utf8');
    const sectionNavigation = [
      ['Page frames the section bar, the panel and the brand', sections.includes('data-quire-frame="section-bar sidebar brand"')],
      ['SectionBar is a landmark named Sections', /<nav data-quire-section-nav aria-label="Sections"/.test(sections)],
      ['SectionBar marks the current section', /<a href="\/sections\/" title="Guide" aria-current="true"/.test(sections)],
      ['Sidebar with section shows the current section under its name', /<nav data-quire-nav[^>]*aria-label="Guide"/.test(sections)],
    ];
    for (const [what, ok] of sectionNavigation) if (!ok) fail(`section navigation installed from node_modules: ${what} is missing`, sections.slice(sections.indexOf('<body'), sections.indexOf('<h1')));
    if (!/<figure class="quire-diagram" data-quire-diagram="flowchart"><svg /.test(html)) fail('mermaid() under Sätteri: the MDX mermaid block was not drawn as SVG', article(html));
    if (!html.includes('data-language="js"')) fail('mermaid() under Sätteri: the MDX js block is no longer highlighted code');
  }

  const shellUnified = build(docsShell, '--config', 'astro.unified.config.mjs');
  if (!shellUnified.ok) fail('the page shell with MDX on the unified processor: astro build failed', shellUnified.output);
  else {
    const html = readFileSync(join(docsShell, 'dist/guide/start/index.html'), 'utf8');
    if (html.includes('class="quire-diagram"') || !html.includes('data-language="mermaid"')) fail('mermaid() on the unified processor: the MDX mermaid block is not left a code block', article(html));
    if (!shellUnified.output.includes('under the unified processor quire draws no mermaid block in MDX')) fail('mermaid() on the unified processor: the build did not warn about the MDX mermaid block', shellUnified.output);
  }

  const floorInstalled = JSON.parse(readFileSync(join(floor, 'node_modules/astro/package.json'), 'utf8')).version;
  if (floorInstalled !== astroFloor) fail(`the lowest Astro of the peer range: the site installed astro ${floorInstalled}, not ${astroFloor}`);
  // Vite 8.3.0 to 8.3.6 lets a request to an exposed development server run code
  // (GHSA-p4f5-76q4-ffq7), so the lowest Astro must need a later one for its server.
  const floorVite = JSON.parse(readFileSync(join(floor, 'node_modules/astro/package.json'), 'utf8')).dependencies.vite;
  if (lowest(floorVite).localeCompare('8.3.7', 'en', { numeric: true }) < 0) fail(`astro ${astroFloor}, the lowest of the peer range, accepts vite ${floorVite}, which admits versions before 8.3.7 (GHSA-p4f5-76q4-ffq7)`);
  const floorBuild = build(floor);
  if (!floorBuild.ok) fail(`quire on astro ${astroFloor}, the lowest of the peer range: astro build failed`, floorBuild.output);
  else {
    const html = readFileSync(join(floor, 'dist/index.html'), 'utf8');
    if (!html.includes('data-quire-shell') || !html.includes('<astro-island')) fail(`quire on astro ${astroFloor}: the page has no shell or no Search island`);
  }
  const floorCheck = run(floor, process.execPath, [join(floor, 'node_modules/astro/bin/astro.mjs'), 'check', '--minimumFailingSeverity', 'warning'], 'astro check');
  if (!floorCheck.ok) fail(`quire on astro ${astroFloor}, the lowest of the peer range: astro check failed`, floorCheck.output);
} catch (error) {
  fail(error.message);
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length > 0) {
  console.error(`check-install: ${problems.length} problem(s)\n\n${problems.join('\n\n')}`);
  process.exit(1);
}
console.log(`check-install: quire installed from node_modules builds with and without vue, with mermaid at build time and in the browser on both Markdown processors, and as a documentation site with the page shell and MDX; a site without vue ships no script; a site on astro ${astroFloor}, the lowest of the peer range, builds and type-checks`);
